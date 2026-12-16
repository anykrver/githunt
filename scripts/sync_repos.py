"""Fetch and normalize Starwire repository data into public/data/repos.json."""

from __future__ import annotations

from datetime import datetime, timezone
import json
import math
from pathlib import Path
import urllib.request

SOURCE_URL = "https://raw.githubusercontent.com/boffti/starwire/main/data/repos.json"
ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT_DIR / "public" / "data" / "repos.json"


def to_int(value: object, default: int = 0) -> int:
    """Coerce a numeric field to int, falling back to default on None/invalid."""
    if value is None:
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def to_opt_int(value: object) -> int | None:
    """Coerce an optional numeric field to int or None."""
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def to_str_list(value: object) -> list[str]:
    """Normalize a list field to a list of non-empty strings."""
    if not isinstance(value, list):
        return []
    return [str(item).strip() for item in value if item is not None and str(item).strip()]


def extract_license(raw: dict) -> str | None:
    """Resolve license SPDX id, 'Other', or None."""
    lic = raw.get("license")
    if isinstance(lic, dict):
        return lic.get("spdx_id") or lic.get("name") or lic.get("key") or None
    if isinstance(lic, str) and lic.strip():
        return lic.strip()
    return None


def calculate_heat(stars_this_week: int, stars: int) -> float:
    """Compute heat score: starsThisWeek / sqrt(stars + 100)."""
    return round(stars_this_week / math.sqrt(max(stars, 0) + 100), 6)


def normalize_repo(raw: dict) -> dict:
    """Normalize a Starwire repository record preserving the exact camelCase schema."""
    stars = to_int(raw.get("stars") if raw.get("stars") is not None else raw.get("stargazers_count"), 0)
    stars_this_week = to_int(
        raw.get("starsThisWeek")
        if raw.get("starsThisWeek") is not None
        else raw.get("stars_week"),
        0,
    )
    forks = to_int(raw.get("forks") if raw.get("forks") is not None else raw.get("forks_count"), 0)

    repo_slug = str(raw.get("repo") or raw.get("full_name") or "").strip()
    line = str(raw.get("line") or "").strip()
    description = str(raw.get("description") or "").strip()

    return {
        "repo": repo_slug,
        "id": to_opt_int(raw.get("id")),
        "ownerId": to_opt_int(raw.get("ownerId")),
        "line": line or description,
        "description": description or line,
        "area": raw.get("area") or None,
        "subarea": raw.get("subarea") or None,
        "category": raw.get("category") or None,
        "forms": to_str_list(raw.get("forms")),
        "platforms": to_str_list(raw.get("platforms")),
        "worksWith": to_str_list(raw.get("worksWith")),
        "tags": to_str_list(raw.get("tags")),
        "alternativeTo": to_str_list(raw.get("alternativeTo")),
        "topics": to_str_list(raw.get("topics")),
        "stars": stars,
        "forks": forks,
        "language": raw.get("language") or None,
        "license": extract_license(raw),
        "homepage": raw.get("homepage") or None,
        "createdAt": raw.get("createdAt") or None,
        "pushedAt": raw.get("pushedAt") or None,
        "firstSeen": raw.get("firstSeen") or None,
        "picks": to_int(raw.get("picks"), 1),
        "starsThisWeek": stars_this_week,
        "trending": bool(raw.get("trending", False)),
        "starsWhenPicked": to_opt_int(raw.get("starsWhenPicked")),
    }


def extract_items(payload: object) -> list[dict]:
    """Extract the repository list from root array or wrapped object."""
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        if isinstance(payload.get("repos"), list):
            return payload["repos"]
        for value in payload.values():
            if isinstance(value, list):
                return value
    raise ValueError(f"Unexpected JSON payload type: {type(payload).__name__}")


def fetch_repos(url: str = SOURCE_URL) -> object:
    """Download and parse the upstream Starwire JSON payload."""
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "githunt-sync/1.0"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def main() -> None:
    payload = fetch_repos()
    raw_items = extract_items(payload)
    first_item = next((item for item in raw_items if isinstance(item, dict)), None)
    if first_item is not None:
        print(f"Source type: {type(payload).__name__}, count: {len(raw_items)}")
        print(f"First item keys: {list(first_item.keys())}")

    normalized = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        record = normalize_repo(item)
        if record["repo"]:
            normalized.append(record)

    normalized.sort(
        key=lambda item: (
            calculate_heat(item["starsThisWeek"], item["stars"]),
            item["starsThisWeek"],
            item["stars"],
        ),
        reverse=True,
    )

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(normalized, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    synced_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    print(f"Saved {len(normalized)} normalized repos to {OUTPUT_PATH} at {synced_at}")


if __name__ == "__main__":
    main()
