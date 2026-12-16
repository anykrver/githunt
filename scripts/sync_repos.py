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


def first_present(raw: dict, keys: tuple[str, ...]) -> object:
    """Return the first non-None, non-empty-string value among keys."""
    for key in keys:
        value = raw.get(key)
        if value is not None and value != "":
            return value
    return None


def to_int(value: object, default: int = 0) -> int:
    """Coerce a numeric field to int, falling back to default on None/invalid."""
    if value is None:
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def extract_repo_slug(raw: dict) -> str:
    """Resolve owner/repo slug across possible key variants."""
    for key in ("repo", "full_name"):
        val = raw.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()

    name = raw.get("name")
    owner = raw.get("owner")
    owner_login = ""
    if isinstance(owner, dict):
        owner_login = str(owner.get("login") or owner.get("name") or "").strip()
    elif isinstance(owner, str):
        owner_login = owner.strip()

    if isinstance(name, str) and name.strip():
        clean_name = name.strip()
        if "/" in clean_name:
            return clean_name
        if owner_login:
            return f"{owner_login}/{clean_name}"
        return clean_name

    return ""


def extract_license(raw: dict) -> str | None:
    """Resolve license string from either a string or GitHub license object."""
    lic = raw.get("license")
    if isinstance(lic, dict):
        return lic.get("spdx_id") or lic.get("name") or lic.get("key") or None
    if isinstance(lic, str) and lic.strip():
        return lic.strip()
    return None


def extract_area_value(raw: dict, keys: tuple[str, ...]) -> str | None:
    """Resolve area/subarea from string or list variants."""
    val = first_present(raw, keys)
    if isinstance(val, list):
        return str(val[0]).strip() if val and val[0] else None
    if isinstance(val, str) and val.strip():
        return val.strip()
    return None


def calculate_heat(stars_week: int, stars: int) -> float:
    """Compute repository heat score: stars_week / sqrt(stars + 100)."""
    return round(stars_week / math.sqrt(max(stars, 0) + 100), 6)


def normalize_repo(raw: dict) -> dict:
    """Normalize a raw Starwire repo record to the GitHunt schema."""
    stars = to_int(first_present(raw, ("stars", "stargazers_count")), 0)
    stars_week = to_int(
        first_present(
            raw,
            (
                "stars_week",
                "starsThisWeek",
                "stars_7d",
                "stars_gained",
                "weekly_stars",
                "delta_7d",
            ),
        ),
        0,
    )
    forks = to_int(first_present(raw, ("forks", "forks_count")), 0)

    topics_raw = raw.get("topics")
    topics = (
        [str(topic) for topic in topics_raw if topic]
        if isinstance(topics_raw, list)
        else []
    )

    alt_raw = raw.get("alternative_to") or raw.get("alternativeTo") or []
    alternative_to = (
        [str(item) for item in alt_raw if item]
        if isinstance(alt_raw, list)
        else []
    )

    description = str(
        first_present(raw, ("description", "line", "about", "summary")) or ""
    ).strip()

    picked_at = first_present(raw, ("picked_at", "pickedAt", "picked", "firstSeen"))
    pushed_at = first_present(raw, ("pushed_at", "pushedAt", "updated_at"))

    return {
        "repo": extract_repo_slug(raw),
        "description": description,
        "stars": stars,
        "stars_week": stars_week,
        "forks": forks,
        "language": raw.get("language") or None,
        "license": extract_license(raw),
        "area": extract_area_value(raw, ("area", "areas", "category")),
        "subarea": extract_area_value(raw, ("subarea", "subcategory")),
        "topics": topics,
        "picked_at": picked_at,
        "pushed_at": pushed_at,
        "picks": to_int(raw.get("picks"), 1),
        "alternative_to": alternative_to,
        "heat": calculate_heat(stars_week, stars),
    }


def extract_items(payload: object) -> tuple[str, list[dict]]:
    """Inspect top-level JSON structure and return (description, items_list)."""
    if isinstance(payload, list):
        return f"list (len={len(payload)})", payload

    if isinstance(payload, dict):
        for key, value in payload.items():
            if isinstance(value, list):
                return f"dict (keys={list(payload.keys())}, list_key='{key}', len={len(value)})", value
        raise ValueError(f"JSON object contains no list key: {list(payload.keys())}")

    raise ValueError(f"Unexpected JSON root type: {type(payload).__name__}")


def fetch_repos(url: str = SOURCE_URL) -> object:
    """Download and parse the source JSON payload."""
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "githunt-sync/1.0"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def main() -> None:
    payload = fetch_repos()
    structure_desc, raw_repos = extract_items(payload)
    print(f"Top-level structure: {structure_desc}")

    first_dict = next((item for item in raw_repos if isinstance(item, dict)), None)
    if first_dict is not None:
        print(f"First item keys: {list(first_dict.keys())}")

    normalized = []
    for item in raw_repos:
        if not isinstance(item, dict):
            continue
        record = normalize_repo(item)
        if record["repo"]:
            normalized.append(record)

    normalized.sort(
        key=lambda item: (item["heat"], item["stars_week"], item["stars"]),
        reverse=True,
    )

    synced_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    output_payload = {
        "synced_at": synced_at,
        "total": len(normalized),
        "repos": normalized,
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(output_payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    top_info = f"{normalized[0]['repo']} (heat={normalized[0]['heat']})" if normalized else "none"
    print(
        f"Synced {output_payload['total']} repos at {synced_at} to {OUTPUT_PATH}. Top repo: {top_info}"
    )


if __name__ == "__main__":
    main()
