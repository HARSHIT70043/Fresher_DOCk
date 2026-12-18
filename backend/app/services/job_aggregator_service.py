import asyncio
import html
import re
import time
from collections import OrderedDict
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote_plus

import httpx

from app.config.logging import get_logger
from app.config.settings import Settings, get_settings

logger = get_logger(__name__)

_TAG_RE = re.compile(r"<[^>]+>")
_SPACE_RE = re.compile(r"\s+")

KNOWN_SKILLS = [
    "Python",
    "FastAPI",
    "Django",
    "Flask",
    "React",
    "JavaScript",
    "TypeScript",
    "Node.js",
    "Express",
    "MongoDB",
    "PostgreSQL",
    "MySQL",
    "Redis",
    "Docker",
    "Kubernetes",
    "AWS",
    "GCP",
    "Azure",
    "LangChain",
    "Pinecone",
    "RAG",
    "LLM",
    "GraphQL",
    "REST",
    "Git",
    "CI/CD",
    "Tailwind",
    "Redux",
    "Next.js",
    "Java",
    "Go",
    "Rust",
]


def _clean_html(raw: str, max_len: int = 1600) -> str:
    if not raw:
        return ""
    text = html.unescape(_TAG_RE.sub(" ", raw))
    text = _SPACE_RE.sub(" ", text).strip()
    return text[:max_len] if len(text) > max_len else text


def _extract_skills(text: str, explicit_tags: Optional[List[str]] = None) -> List[str]:
    skills: List[str] = []
    seen = set()
    for tag in explicit_tags or []:
        t = str(tag).strip()
        if t and len(t) <= 32 and t.lower() not in seen:
            seen.add(t.lower())
            skills.append(t)
    lowered = (text or "").lower()
    for skill in KNOWN_SKILLS:
        if skill.lower() in lowered and skill.lower() not in seen:
            seen.add(skill.lower())
            skills.append(skill)
        if len(skills) >= 8:
            break
    return skills[:8]


class TTLCache:
    """Bounded in-memory LRU+TTL cache for aggregated external job queries."""

    def __init__(self, max_items: int = 128, ttl_seconds: int = 600) -> None:
        self.max_items = max_items
        self.ttl_seconds = ttl_seconds
        self._store: OrderedDict[Tuple[Any, ...], Tuple[float, Any]] = OrderedDict()

    def get(self, key: Tuple[Any, ...]) -> Optional[Any]:
        entry = self._store.get(key)
        if not entry:
            return None
        expires_at, value = entry
        if time.monotonic() > expires_at:
            self._store.pop(key, None)
            return None
        self._store.move_to_end(key)
        return value

    def set(self, key: Tuple[Any, ...], value: Any) -> None:
        self._store[key] = (time.monotonic() + self.ttl_seconds, value)
        self._store.move_to_end(key)
        while len(self._store) > self.max_items:
            self._store.popitem(last=False)


class JobAggregatorService:
    """Scalable async aggregator scanning free-tier public job listing APIs in parallel."""

    SUPPORTED_SOURCES = ("remotive", "arbeitnow", "jobicy", "remoteok", "himalayas")

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self._cache = TTLCache(
            max_items=128,
            ttl_seconds=self.settings.JOB_CACHE_TTL_SECONDS,
        )

    @staticmethod
    def build_portal_links(query: str, location: str = "") -> List[Dict[str, str]]:
        """Build direct pre-filtered search URLs for major job portals (LinkedIn, Naukri, Indeed, Wellfound)."""
        q = (query or "software engineer").strip()
        loc = (location or "").strip()
        q_enc = quote_plus(q)
        loc_enc = quote_plus(loc)
        naukri_slug = re.sub(r"[^a-z0-9]+", "-", q.lower()).strip("-") or "software-engineer"

        return [
            {
                "platform": "LinkedIn",
                "badge": "Global Network",
                "url": f"https://www.linkedin.com/jobs/search/?keywords={q_enc}"
                + (f"&location={loc_enc}" if loc_enc else ""),
            },
            {
                "platform": "Naukri",
                "badge": "India Top Portal",
                "url": f"https://www.naukri.com/{naukri_slug}-jobs"
                + (f"-in-{re.sub(r'[^a-z0-9]+', '-', loc.lower()).strip('-')}" if loc else ""),
            },
            {
                "platform": "Indeed",
                "badge": "High Volume",
                "url": f"https://www.indeed.com/jobs?q={q_enc}"
                + (f"&l={loc_enc}" if loc_enc else ""),
            },
            {
                "platform": "Wellfound",
                "badge": "Startups",
                "url": f"https://wellfound.com/jobs?q={q_enc}",
            },
        ]

    async def _fetch_remotive(
        self, client: httpx.AsyncClient, query: str
    ) -> List[Dict[str, Any]]:
        params: Dict[str, Any] = {"limit": 25}
        if query:
            params["search"] = query
        resp = await client.get("https://remotive.com/api/remote-jobs", params=params)
        resp.raise_for_status()
        data = resp.json().get("jobs", [])
        results: List[Dict[str, Any]] = []
        for item in data:
            desc = _clean_html(item.get("description", ""))
            results.append(
                {
                    "id": f"remotive-{item.get('id')}",
                    "title": item.get("title", "").strip(),
                    "company": item.get("company_name", "").strip(),
                    "location": item.get("candidate_required_location") or "Remote",
                    "job_type": (item.get("job_type") or "Full-time").replace("_", " ").title(),
                    "experience_level": "Mid-level",
                    "salary_range": item.get("salary") or "",
                    "description": desc,
                    "required_skills": _extract_skills(desc, item.get("tags") or []),
                    "apply_url": item.get("url") or "",
                    "source": "Remotive",
                    "is_remote": True,
                    "posted_at": item.get("publication_date") or "",
                }
            )
        return results

    async def _fetch_arbeitnow(
        self, client: httpx.AsyncClient, query: str
    ) -> List[Dict[str, Any]]:
        resp = await client.get("https://www.arbeitnow.com/api/job-board-api")
        resp.raise_for_status()
        data = resp.json().get("data", [])
        results: List[Dict[str, Any]] = []
        for item in data[:60]:
            desc = _clean_html(item.get("description", ""))
            tags = item.get("tags") or []
            title = (item.get("title") or "").strip()
            company = (item.get("company_name") or "").strip()
            if query:
                q_low = query.lower()
                if (
                    q_low not in title.lower()
                    and q_low not in desc.lower()
                    and not any(q_low in str(t).lower() for t in tags)
                ):
                    continue
            results.append(
                {
                    "id": f"arbeitnow-{item.get('slug')}",
                    "title": title,
                    "company": company,
                    "location": item.get("location") or ("Remote" if item.get("remote") else "Europe"),
                    "job_type": ", ".join(item.get("job_types") or []) or "Full-time",
                    "experience_level": "Mid-level",
                    "salary_range": "",
                    "description": desc,
                    "required_skills": _extract_skills(desc, tags),
                    "apply_url": item.get("url") or "",
                    "source": "Arbeitnow",
                    "is_remote": bool(item.get("remote", False)),
                    "posted_at": str(item.get("created_at") or ""),
                }
            )
        return results[:25]

    async def _fetch_jobicy(
        self, client: httpx.AsyncClient, query: str
    ) -> List[Dict[str, Any]]:
        params: Dict[str, Any] = {"count": 25}
        if query:
            params["tag"] = query.split()[0]
        resp = await client.get("https://jobicy.com/api/v2/remote-jobs", params=params)
        resp.raise_for_status()
        data = resp.json().get("jobs", [])
        results: List[Dict[str, Any]] = []
        for item in data:
            desc = _clean_html(item.get("jobDescription") or item.get("jobExcerpt") or "")
            salary_min = item.get("salaryMin")
            salary_max = item.get("salaryMax")
            currency = item.get("salaryCurrency") or "USD"
            salary = (
                f"{currency} {salary_min} - {salary_max}"
                if salary_min and salary_max
                else ""
            )
            results.append(
                {
                    "id": f"jobicy-{item.get('id')}",
                    "title": html.unescape(item.get("jobTitle", "")).strip(),
                    "company": html.unescape(item.get("companyName", "")).strip(),
                    "location": item.get("jobGeo") or "Remote",
                    "job_type": ", ".join(item.get("jobType") or []) or "Full-time",
                    "experience_level": item.get("jobLevel") or "Any",
                    "salary_range": salary,
                    "description": desc,
                    "required_skills": _extract_skills(desc, item.get("jobIndustry") or []),
                    "apply_url": item.get("url") or "",
                    "source": "Jobicy",
                    "is_remote": True,
                    "posted_at": item.get("pubDate") or "",
                }
            )
        return results

    async def _fetch_remoteok(
        self, client: httpx.AsyncClient, query: str
    ) -> List[Dict[str, Any]]:
        resp = await client.get(
            "https://remoteok.com/api",
            headers={"User-Agent": "JobDock/1.0"},
        )
        resp.raise_for_status()
        raw = resp.json()
        rows = [r for r in raw if isinstance(r, dict) and r.get("position")]
        results: List[Dict[str, Any]] = []
        for item in rows[:70]:
            title = (item.get("position") or "").strip()
            company = (item.get("company") or "").strip()
            tags = item.get("tags") or []
            desc = _clean_html(item.get("description") or "")
            if query:
                q_low = query.lower()
                if (
                    q_low not in title.lower()
                    and q_low not in desc.lower()
                    and not any(q_low in str(t).lower() for t in tags)
                ):
                    continue
            s_min, s_max = item.get("salary_min"), item.get("salary_max")
            salary = f"${s_min:,} - ${s_max:,}" if s_min and s_max else ""
            results.append(
                {
                    "id": f"remoteok-{item.get('id')}",
                    "title": title,
                    "company": company,
                    "location": item.get("location") or "Remote",
                    "job_type": "Full-time",
                    "experience_level": "Mid-level",
                    "salary_range": salary,
                    "description": desc,
                    "required_skills": _extract_skills(desc, tags),
                    "apply_url": item.get("apply_url") or item.get("url") or "",
                    "source": "RemoteOK",
                    "is_remote": True,
                    "posted_at": item.get("date") or "",
                }
            )
        return results[:25]

    async def _fetch_himalayas(
        self, client: httpx.AsyncClient, query: str
    ) -> List[Dict[str, Any]]:
        resp = await client.get(
            "https://himalayas.app/jobs/api",
            params={"limit": 30},
        )
        resp.raise_for_status()
        jobs = resp.json().get("jobs", [])
        results: List[Dict[str, Any]] = []
        for item in jobs:
            title = (item.get("title") or "").strip()
            company = (item.get("companyName") or "").strip()
            cats = item.get("categories") or []
            desc = _clean_html(item.get("description") or item.get("excerpt") or "")
            if query:
                q_low = query.lower()
                if (
                    q_low not in title.lower()
                    and q_low not in desc.lower()
                    and not any(q_low in str(c).lower() for c in cats)
                ):
                    continue
            min_s, max_s = item.get("minSalary"), item.get("maxSalary")
            curr = item.get("currency") or "USD"
            salary = f"{curr} {min_s:,} - {max_s:,}" if min_s and max_s else ""
            locs = item.get("locationRestrictions") or []
            results.append(
                {
                    "id": f"himalayas-{item.get('guid') or title[:24]}",
                    "title": title,
                    "company": company,
                    "location": ", ".join(locs[:2]) if locs else "Remote Worldwide",
                    "job_type": (item.get("employmentType") or "Full-time"),
                    "experience_level": ", ".join(item.get("seniority") or []) or "Mid-level",
                    "salary_range": salary,
                    "description": desc,
                    "required_skills": _extract_skills(desc, cats),
                    "apply_url": item.get("applicationLink") or item.get("guid") or "",
                    "source": "Himalayas",
                    "is_remote": True,
                    "posted_at": str(item.get("pubDate") or ""),
                }
            )
        return results[:25]

    @staticmethod
    def _score_relevance(job: Dict[str, Any], query: str, location: str) -> int:
        score = 0
        if query:
            terms = [t.lower() for t in query.split() if t.strip()]
            title_l = job.get("title", "").lower()
            skills_l = " ".join(job.get("required_skills", [])).lower()
            desc_l = job.get("description", "").lower()
            for term in terms:
                if term in title_l:
                    score += 5
                if term in skills_l:
                    score += 3
                if term in desc_l:
                    score += 1
        if location:
            if location.lower() in job.get("location", "").lower():
                score += 4
        if job.get("salary_range"):
            score += 1
        return score

    async def discover_jobs(
        self,
        query: str = "",
        location: str = "",
        source: str = "all",
        remote_only: bool = False,
        page: int = 1,
        limit: int = 12,
        force_refresh: bool = False,
    ) -> Dict[str, Any]:
        """Concurrently scan free-tier job boards, deduplicate, cache, and paginate."""
        q_norm = (query or "").strip()
        loc_norm = (location or "").strip()
        src_norm = (source or "all").strip().lower()
        cache_key = (q_norm.lower(), loc_norm.lower(), src_norm, remote_only)

        cached_payload = None if force_refresh else self._cache.get(cache_key)
        was_cached = cached_payload is not None

        if cached_payload is None:
            fetchers: List[Tuple[str, Any]] = []
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(7.0, connect=4.0),
                follow_redirects=True,
            ) as client:
                if src_norm in ("all", "remotive"):
                    fetchers.append(("Remotive", self._fetch_remotive(client, q_norm)))
                if src_norm in ("all", "arbeitnow"):
                    fetchers.append(("Arbeitnow", self._fetch_arbeitnow(client, q_norm)))
                if src_norm in ("all", "jobicy"):
                    fetchers.append(("Jobicy", self._fetch_jobicy(client, q_norm)))
                if src_norm in ("all", "remoteok"):
                    fetchers.append(("RemoteOK", self._fetch_remoteok(client, q_norm)))
                if src_norm in ("all", "himalayas"):
                    fetchers.append(("Himalayas", self._fetch_himalayas(client, q_norm)))

                raw_batches = await asyncio.gather(
                    *(coro for _, coro in fetchers),
                    return_exceptions=True,
                )

            merged: List[Dict[str, Any]] = []
            sources_scanned: List[str] = []
            seen_keys = set()

            for (src_name, _), batch in zip(fetchers, raw_batches):
                if isinstance(batch, Exception):
                    logger.warning("Job source '%s' failed: %s", src_name, batch)
                    continue
                sources_scanned.append(src_name)
                for job in batch:
                    if not job.get("title") or not job.get("company"):
                        continue
                    if remote_only and not job.get("is_remote"):
                        continue
                    if loc_norm and loc_norm.lower() not in job.get("location", "").lower():
                        # Allow Worldwide/Remote matches if user didn't exclude remote
                        if "worldwide" not in job.get("location", "").lower():
                            continue
                    dedup_key = (
                        job["title"].lower(),
                        job["company"].lower(),
                    )
                    if dedup_key in seen_keys:
                        continue
                    seen_keys.add(dedup_key)
                    merged.append(job)

            merged.sort(
                key=lambda item: self._score_relevance(item, q_norm, loc_norm),
                reverse=True,
            )
            cached_payload = {
                "items": merged,
                "sources_scanned": sources_scanned,
            }
            self._cache.set(cache_key, cached_payload)

        all_items: List[Dict[str, Any]] = cached_payload["items"]
        total = len(all_items)
        safe_limit = max(1, min(limit, 50))
        total_pages = max(1, (total + safe_limit - 1) // safe_limit)
        safe_page = max(1, min(page, total_pages))
        start = (safe_page - 1) * safe_limit
        page_items = all_items[start : start + safe_limit]

        return {
            "items": page_items,
            "total": total,
            "page": safe_page,
            "limit": safe_limit,
            "total_pages": total_pages,
            "sources_scanned": cached_payload["sources_scanned"],
            "cached": was_cached,
            "portal_links": self.build_portal_links(q_norm, loc_norm),
        }
