import copy
import math
from typing import Any, Dict, List, Optional
from bson import ObjectId
import pytest

from app.config.database import set_database
from app.config.pinecone_config import PineconeConfig
from app.rag.vector_store import PineconeVectorStore
from app.services.embedding_service import DeterministicFallbackEmbeddings, EmbeddingService
from app.services.pinecone_service import PineconeService


class InMemoryCursor:
    def __init__(self, docs: List[Dict[str, Any]]) -> None:
        self._docs = docs

    def sort(self, field: str, direction: int):
        reverse = direction == -1
        self._docs.sort(key=lambda d: str(d.get(field, "")), reverse=reverse)
        return self

    def limit(self, n: int):
        self._docs = self._docs[:n]
        return self

    def __iter__(self):
        return iter(self._docs)


def _matches_filter(doc: Dict[str, Any], filt: Dict[str, Any]) -> bool:
    if not filt:
        return True
    for key, val in filt.items():
        if key == "$or":
            if not any(_matches_filter(doc, sub) for sub in val):
                return False
        else:
            if doc.get(key) != val:
                return False
    return True


class InMemoryCollection:
    def __init__(self) -> None:
        self._docs: List[Dict[str, Any]] = []

    def create_index(self, *args, **kwargs):
        return None

    def count_documents(self, filt: Dict[str, Any]) -> int:
        return sum(1 for d in self._docs if _matches_filter(d, filt))

    def insert_one(self, document: Dict[str, Any]):
        doc = copy.deepcopy(document)
        if "_id" not in doc:
            doc["_id"] = ObjectId()
        self._docs.append(doc)

        class Result:
            inserted_id = doc["_id"]

        return Result()

    def find_one(
        self, filt: Dict[str, Any], projection: Optional[Dict[str, int]] = None
    ) -> Optional[Dict[str, Any]]:
        for doc in self._docs:
            if _matches_filter(doc, filt):
                return copy.deepcopy(doc)
        return None

    def find(
        self, filt: Dict[str, Any] | None = None, projection: Optional[Dict[str, int]] = None
    ) -> InMemoryCursor:
        matched = []
        for doc in self._docs:
            if _matches_filter(doc, filt or {}):
                item = copy.deepcopy(doc)
                if projection:
                    for k, v in projection.items():
                        if v == 0:
                            item.pop(k, None)
                matched.append(item)
        return InMemoryCursor(matched)

    def update_one(self, filt: Dict[str, Any], update: Dict[str, Any]):
        for doc in self._docs:
            if _matches_filter(doc, filt):
                if "$set" in update:
                    for k, v in update["$set"].items():
                        doc[k] = copy.deepcopy(v)
                if "$push" in update:
                    for k, v in update["$push"].items():
                        doc.setdefault(k, []).append(copy.deepcopy(v))
                if "$addToSet" in update:
                    for k, v in update["$addToSet"].items():
                        arr = doc.setdefault(k, [])
                        if v not in arr:
                            arr.append(copy.deepcopy(v))
                break

    def delete_one(self, filt: Dict[str, Any]):
        for idx, doc in enumerate(self._docs):
            if _matches_filter(doc, filt):
                self._docs.pop(idx)

                class Result:
                    deleted_count = 1

                return Result()

        class EmptyResult:
            deleted_count = 0

        return EmptyResult()


class InMemoryDatabase:
    def __init__(self) -> None:
        self._collections: Dict[str, InMemoryCollection] = {}

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = InMemoryCollection()
        return self._collections[name]


def _cosine_sim(a: List[float], b: List[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a)) or 1.0
    nb = math.sqrt(sum(y * y for y in b)) or 1.0
    return dot / (na * nb)


def _matches_pinecone_filter(metadata: Dict[str, Any], filt: Optional[Dict[str, Any]]) -> bool:
    if not filt:
        return True
    for key, cond in filt.items():
        if isinstance(cond, dict) and "$eq" in cond:
            if metadata.get(key) != cond["$eq"]:
                return False
        elif metadata.get(key) != cond:
            return False
    return True


class InMemoryPineconeIndex:
    """In-memory stand-in for Pinecone Index supporting namespaces, filters, prefix listing, and cosine query."""

    def __init__(self) -> None:
        self._namespaces: Dict[str, Dict[str, Dict[str, Any]]] = {}

    def upsert(self, *, vectors: List[Dict[str, Any]], namespace: str = "") -> None:
        ns = self._namespaces.setdefault(namespace, {})
        for vec in vectors:
            ns[vec["id"]] = copy.deepcopy(vec)

    def list(self, *, prefix: Optional[str] = None, namespace: str = ""):
        ns = self._namespaces.get(namespace, {})
        matched = [
            vid for vid in ns.keys() if not prefix or vid.startswith(prefix)
        ]
        if matched:
            yield matched

    def delete(
        self,
        *,
        ids: Optional[List[str]] = None,
        filter: Optional[Dict[str, Any]] = None,
        namespace: str = "",
    ) -> None:
        ns = self._namespaces.get(namespace, {})
        if ids is not None:
            for vid in ids:
                ns.pop(vid, None)
            return
        if filter is not None:
            to_delete = [
                vid
                for vid, rec in ns.items()
                if _matches_pinecone_filter(rec.get("metadata", {}), filter)
            ]
            for vid in to_delete:
                ns.pop(vid, None)

    def query(
        self,
        *,
        top_k: int,
        vector: List[float],
        namespace: str = "",
        filter: Optional[Dict[str, Any]] = None,
        include_metadata: bool = True,
    ) -> Dict[str, Any]:
        ns = self._namespaces.get(namespace, {})
        scored = []
        for rec in ns.values():
            meta = rec.get("metadata", {})
            if not _matches_pinecone_filter(meta, filter):
                continue
            score = _cosine_sim(vector, rec["values"])
            scored.append(
                {
                    "id": rec["id"],
                    "score": score,
                    "metadata": copy.deepcopy(meta) if include_metadata else {},
                }
            )
        scored.sort(key=lambda item: item["score"], reverse=True)
        return {"matches": scored[:top_k]}


@pytest.fixture()
def fake_db():
    db = InMemoryDatabase()
    set_database(db)
    return db


@pytest.fixture()
def memory_pinecone_service():
    cfg = PineconeConfig(
        api_key="test-key",
        index_name="resume-embeddings",
        dimension=384,
    )
    store = PineconeVectorStore(index=InMemoryPineconeIndex(), config=cfg)
    emb_service = EmbeddingService(
        embeddings_backend=DeterministicFallbackEmbeddings(dimension=384)
    )
    return PineconeService(vector_store=store, embedding_service=emb_service)
