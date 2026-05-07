"""
Persistent conversation storage — one JSON file per dog session.

Session key is derived from dog name + breed + owner name so the same dog
is recognized across browser sessions, server restarts, and years later.
"""
import json
import re
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

STORE_DIR = Path("./data/conversations")


def make_session_key(dog_name: str, breed: str = "", owner_name: str = "") -> str:
    """
    Build a stable, filesystem-safe key from dog name + breed + owner.
    Example: "max_golden-retriever_sarah"
    """
    parts = [p.strip() for p in [dog_name, breed, owner_name] if p.strip()]
    raw = "_".join(parts).lower()
    raw = re.sub(r"[^a-z0-9_]", "-", raw)
    raw = re.sub(r"-+", "-", raw).strip("-")
    return raw[:80]


def load_session(session_key: str) -> Optional[Dict[str, Any]]:
    """
    Load a saved session from disk.
    Returns the full session dict, or None if no prior session exists.
    """
    STORE_DIR.mkdir(parents=True, exist_ok=True)
    path = STORE_DIR / f"{session_key}.json"
    if not path.exists():
        return None
    try:
        with open(path) as f:
            data = json.load(f)
        turns = len(data.get("conversation_history", []))
        first = data.get("first_seen", "unknown")[:10]
        logger.info(f"Loaded session '{session_key}': {turns} messages (first seen {first})")
        return data
    except Exception as e:
        logger.error(f"Failed to load session '{session_key}': {e}")
        return None


def save_session(
    session_key: str,
    conversation_history: List[Dict],
    dog_profile: Dict[str, Any],
) -> None:
    """
    Persist the full conversation history and dog profile to disk.
    Preserves the original first_seen timestamp across saves.
    """
    STORE_DIR.mkdir(parents=True, exist_ok=True)
    path = STORE_DIR / f"{session_key}.json"

    # Preserve first_seen from existing file if it exists
    first_seen = datetime.now(timezone.utc).isoformat()
    if path.exists():
        try:
            with open(path) as f:
                existing = json.load(f)
            first_seen = existing.get("first_seen", first_seen)
        except Exception:
            pass

    data = {
        "session_key": session_key,
        "first_seen": first_seen,
        "last_seen": datetime.now(timezone.utc).isoformat(),
        "dog_profile": dog_profile,
        "conversation_history": conversation_history,
    }

    with open(path, "w") as f:
        json.dump(data, f, indent=2)

    logger.info(
        f"Saved session '{session_key}': {len(conversation_history)} total messages"
    )


def parse_intake_form(text: str) -> Optional[Dict[str, str]]:
    """
    Parse an [INTAKE_FORM] message and return a dict of fields.
    Returns None if the text is not an intake form.
    """
    if "[INTAKE_FORM]" not in text:
        return None

    fields: Dict[str, str] = {}
    for line in text.split("\n"):
        if ":" in line:
            key, _, value = line.partition(":")
            fields[key.strip()] = value.strip()

    dog_name = fields.get("Dog Name", "")
    if not dog_name:
        return None

    return {
        "dog_name":   dog_name,
        "breed":      fields.get("Breed", ""),
        "owner_name": fields.get("Owner", ""),
        "age":        fields.get("Age", ""),
        "size":       fields.get("Size", ""),
        "health":     fields.get("Health Concerns", ""),
        "current_food": fields.get("Current Food", ""),
        "allergies":  fields.get("Allergies/Sensitivities", ""),
    }
