from datetime import datetime, timezone
from typing import Any, Dict


def new_user_document(
    name: str,
    email: str,
    password_hash: str,
    target_role: str = "",
) -> Dict[str, Any]:
    """Build a MongoDB user document."""
    now = datetime.now(timezone.utc)
    return {
        "name": name.strip(),
        "email": email.strip().lower(),
        "password_hash": password_hash,
        "target_role": target_role.strip(),
        "created_at": now,
        "updated_at": now,
    }
