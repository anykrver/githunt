"""Batch-fetch GitHub stats via GraphQL, maintain 14-day star history, and rank repos by daily momentum."""

from __future__ import annotations

import argparse
from datetime import date, datetime, timedelta, timezone
import json
import math
import os
from pathlib import Path
import sys
import requests

SOURCE_URL = "https://raw.githubusercontent.com/boffti/starwire/main/data/repos.json"
MENTIONS_SOURCE_URL = "https://raw.githubusercontent.com/boffti/starwire/main/docs/data/mentions.json"
GRAPHQL_URL = "https://api.github.com/graphql"
ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT_DIR / "public" / "data" / "repos.json"
MENTIONS_OUTPUT_PATH = ROOT_DIR / "public" / "data" / "mentions.json"
HISTORY_PATH = ROOT_DIR / "data" / "star_history.json"
BATCH_SIZE = 50
RETENTION_DAYS = 14


def to_int(value: object, default: int = 0) -> int:
    """Coerce a numeric value to int, falling back to default on None/invalid."""
    if value is None or value == "":
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def to_opt_int(value: object) -> int | None:
    """Coerce an optional numeric value to int or None."""
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def to_str_list(value: object) -> list[str]:
    """Normalize a list value to trimmed non-empty strings."""
    if not isinstance(value, list):
        return []
    return [str(item).strip() for item in value if item is not None and str(item).strip()]


def extract_license(raw: dict) -> str | None:
    """Resolve license SPDX id, name, or key."""
    lic = raw.get("license")
    if isinstance(lic, dict):
        return lic.get("spdx_id") or lic.get("name") or lic.get("key") or None
    if isinstance(lic, str) and lic.strip():
        return lic.strip()
    return None


def extract_items(payload: object) -> list[dict]:
    """Extract the repository list from a root array or wrapped object."""
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        if isinstance(payload.get("repos"), list):
            return payload["repos"]
        for value in payload.values():
            if isinstance(value, list):
                return value
    raise ValueError(f"Unexpected JSON payload type: {type(payload).__name__}")


def parse_iso_datetime(value: object) -> datetime | None:
    """Parse an ISO-8601 timestamp into an aware UTC datetime."""
    if not value or not isinstance(value, str):
        return None
    raw = value.strip()
    if not raw:
        return None
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(raw)
    except ValueError:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def load_json_file(path: Path, default: object) -> object:
    """Read a JSON file if it exists, otherwise return default."""
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"Warning: could not parse {path}: {exc}", file=sys.stderr)
        return default


def fetch_upstream_repos(url: str = SOURCE_URL) -> list[dict]:
    """Download the upstream Starwire repository catalog using requests."""
    response = requests.get(
        url,
        timeout=30,
        headers={"User-Agent": "githunt-sync/2.0"},
    )
    response.raise_for_status()
    return extract_items(response.json())


def sync_upstream_mentions(url: str = MENTIONS_SOURCE_URL, output_path: Path = MENTIONS_OUTPUT_PATH) -> None:
    """Best-effort sync of real HN and Reddit discussion mentions from Starwire."""
    try:
        response = requests.get(
            url,
            timeout=30,
            headers={"User-Agent": "githunt-sync/2.0"},
        )
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict) or not isinstance(payload.get("repos"), dict):
            raise ValueError("Unexpected mentions.json payload shape")
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(
            json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        print(f"Saved {len(payload['repos'])} repo mention entries to {output_path}")
    except (requests.RequestException, ValueError, OSError) as exc:
        print(
            f"Warning: mentions sync failed ({exc}); keeping existing {output_path}",
            file=sys.stderr,
        )


def merge_repo_record(raw: dict, existing: dict | None) -> dict:
    """Merge upstream fields over existing record while preserving all schema fields."""
    merged = dict(existing) if existing else {}
    merged.update(raw)

    repo_slug = str(merged.get("repo") or merged.get("full_name") or "").strip()
    stars = to_int(merged.get("stars") if merged.get("stars") is not None else merged.get("stargazers_count"), 0)
    stars_week = to_int(
        merged.get("stars_week")
        if merged.get("stars_week") is not None
        else (
            merged.get("starsThisWeek")
            if merged.get("starsThisWeek") is not None
            else merged.get("stars_7d")
        ),
        0,
    )
    forks = to_int(merged.get("forks") if merged.get("forks") is not None else merged.get("forks_count"), 0)
    line = str(merged.get("line") or "").strip()
    description = str(merged.get("description") or "").strip()
    created_at = merged.get("createdAt") or merged.get("created_at") or None

    merged.update(
        {
            "repo": repo_slug,
            "id": to_opt_int(merged.get("id")),
            "ownerId": to_opt_int(merged.get("ownerId")),
            "line": line or description,
            "description": description or line,
            "area": merged.get("area") or None,
            "subarea": merged.get("subarea") or None,
            "category": merged.get("category") or None,
            "forms": to_str_list(merged.get("forms")),
            "platforms": to_str_list(merged.get("platforms")),
            "worksWith": to_str_list(merged.get("worksWith")),
            "tags": to_str_list(merged.get("tags")),
            "alternativeTo": to_str_list(merged.get("alternativeTo")),
            "topics": to_str_list(merged.get("topics")),
            "stars": stars,
            "forks": forks,
            "language": merged.get("language") or None,
            "license": extract_license(merged),
            "homepage": merged.get("homepage") or None,
            "createdAt": created_at,
            "created_at": created_at,
            "pushedAt": merged.get("pushedAt") or merged.get("pushed_at") or None,
            "firstSeen": merged.get("firstSeen") or merged.get("picked_at") or None,
            "picks": to_int(merged.get("picks"), 1),
            "starsThisWeek": stars_week,
            "trending": bool(merged.get("trending", False)),
            "starsWhenPicked": to_opt_int(merged.get("starsWhenPicked")),
            "lastVerified": existing.get("lastVerified") if existing and not merged.get("lastVerified") else merged.get("lastVerified"),
        }
    )

    if existing:
        # Preserve local curated breakdown and curated alternative mappings if upstream lacks them
        if existing.get("breakdown") and not raw.get("breakdown"):
            merged["breakdown"] = existing["breakdown"]
        if existing.get("alternativeTo") and not raw.get("alternativeTo"):
            merged["alternativeTo"] = to_str_list(existing["alternativeTo"])

    return merged


def fetch_github_stats_batch(slugs: list[str], token: str) -> dict[str, dict]:
    """Query stargazerCount, createdAt, pushedAt, and forkCount for up to 50 repos via GraphQL."""
    aliases: dict[str, str] = {}
    fields: list[str] = []

    for idx, slug in enumerate(slugs):
        if "/" not in slug:
            continue
        owner, name = slug.split("/", 1)
        if not owner or not name:
            continue
        alias = f"r{idx}"
        aliases[alias] = slug
        fields.append(
            f"{alias}: repository(owner: {json.dumps(owner)}, name: {json.dumps(name)}) "
            "{ nameWithOwner stargazerCount createdAt pushedAt forkCount }"
        )

    if not fields:
        return {}

    query = "query {\n  " + "\n  ".join(fields) + "\n}"
    response = requests.post(
        GRAPHQL_URL,
        json={"query": query},
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": "githunt-sync/2.0",
        },
        timeout=30,
    )
    response.raise_for_status()
    payload = response.json()

    if payload.get("errors"):
        print(
            f"GraphQL batch notice: {len(payload['errors'])} repo lookup warning(s)",
            file=sys.stderr,
        )

    data = payload.get("data") or {}
    stats_by_slug: dict[str, dict] = {}
    for alias, slug in aliases.items():
        node = data.get(alias)
        if isinstance(node, dict):
            stats_by_slug[slug.lower()] = {
                "stars": to_int(node.get("stargazerCount"), 0),
                "created_at": node.get("createdAt"),
                "pushed_at": node.get("pushedAt"),
                "forks": to_opt_int(node.get("forkCount")),
            }
    return stats_by_slug


def fetch_all_github_stats(repos: list[dict], token: str, limit: int | None = None) -> dict[str, dict]:
    """Batch-fetch GitHub GraphQL stats in chunks of 50 repositories."""
    targets = repos[:limit] if limit is not None else repos
    all_stats: dict[str, dict] = {}
    total_batches = max(1, math.ceil(len(targets) / BATCH_SIZE)) if targets else 0

    for batch_idx in range(0, len(targets), BATCH_SIZE):
        chunk = targets[batch_idx : batch_idx + BATCH_SIZE]
        slugs = [item["repo"] for item in chunk if item.get("repo")]
        try:
            batch_stats = fetch_github_stats_batch(slugs, token)
            all_stats.update(batch_stats)
            current_batch = (batch_idx // BATCH_SIZE) + 1
            print(
                f"GraphQL batch {current_batch}/{total_batches}: updated {len(batch_stats)}/{len(slugs)} repos"
            )
        except requests.RequestException as exc:
            print(
                f"Warning: GraphQL batch {(batch_idx // BATCH_SIZE) + 1} failed: {exc}",
                file=sys.stderr,
            )

    return all_stats


def update_star_history_and_momentum(
    repos: list[dict],
    history: dict[str, dict[str, int]],
    prev_rank_map: dict[str, int],
    now_utc: datetime,
    active_slugs: set[str] | None = None,
) -> tuple[list[dict], dict[str, dict[str, int]]]:
    """Update 14-day rolling star history, calculate velocity & trending_score, and compute rank movement."""
    today_date = now_utc.date()
    today_str = today_date.isoformat()
    yesterday_str = (today_date - timedelta(days=1)).isoformat()
    week_ago_str = (today_date - timedelta(days=7)).isoformat()

    updated_history: dict[str, dict[str, int]] = {}
    for slug, entries in history.items():
        if not isinstance(entries, dict):
            continue
        pruned: dict[str, int] = {}
        for day_str, star_val in entries.items():
            try:
                day_dt = date.fromisoformat(day_str)
            except ValueError:
                continue
            if (today_date - day_dt).days <= RETENTION_DAYS:
                pruned[day_str] = to_int(star_val, 0)
        if pruned:
            updated_history[slug] = pruned

    for record in repos:
        slug = record["repo"]
        slug_lower = slug.lower()
        stars = to_int(record.get("stars"), 0)
        created_at = record.get("created_at") or record.get("createdAt")
        should_snapshot = active_slugs is None or slug_lower in active_slugs

        snapshots = dict(updated_history.get(slug, {}))
        if should_snapshot:
            snapshots[today_str] = stars
            updated_history[slug] = dict(sorted(snapshots.items()))

        prior_dates = sorted(day for day in snapshots if day < today_str)

        if yesterday_str in snapshots:
            stars_today = max(0, stars - to_int(snapshots[yesterday_str], stars))
        elif not prior_dates and record.get("stars_today") is not None:
            stars_today = max(0, to_int(record.get("stars_today"), 0))
        else:
            stars_today = 0

        if week_ago_str in snapshots:
            stars_week = max(0, stars - to_int(snapshots[week_ago_str], stars))
        elif prior_dates:
            oldest_prior = prior_dates[0]
            stars_week = max(0, stars - to_int(snapshots[oldest_prior], stars))
        else:
            # First-ever seed of star_history.json: preserve existing weekly velocity if present
            stars_week = max(0, to_int(record.get("stars_week") or record.get("starsThisWeek"), 0))

        created_dt = parse_iso_datetime(created_at)
        age_days = max(0, (now_utc - created_dt).days) if created_dt else None
        if age_days is not None and age_days < 30 and stars_week == 0 and stars > 0:
            daily_avg = stars / max(age_days, 1)
            stars_today = round(daily_avg)
            stars_week = round(daily_avg * min(age_days, 7))

        velocity = (stars_today * 3.0) + stars_week
        trending_score = round(velocity / math.sqrt(max(stars, 0) + 100), 4)

        prev_rank = prev_rank_map.get(slug_lower)
        record["stars"] = stars
        record["stars_today"] = stars_today
        record["starsToday"] = stars_today
        record["stars_week"] = stars_week
        record["starsThisWeek"] = stars_week
        record["created_at"] = created_at
        record["createdAt"] = created_at
        record["trending_score"] = trending_score
        record["prev_rank"] = prev_rank

    repos.sort(
        key=lambda item: (
            float(item.get("trending_score", 0.0)),
            to_int(item.get("stars_today"), 0),
            to_int(item.get("stars_week"), 0),
            to_int(item.get("stars"), 0),
        ),
        reverse=True,
    )

    for idx, record in enumerate(repos):
        new_rank = idx + 1
        prev_rank = record.get("prev_rank")
        record["rank"] = new_rank
        record["rank_delta"] = (prev_rank - new_rank) if prev_rank is not None else 0

    return repos, updated_history


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Sync Githunt repository catalog with GitHub GraphQL stats and momentum ranking."
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Limit live GitHub GraphQL lookups to the first N repositories.",
    )
    parser.add_argument(
        "--local-only",
        action="store_true",
        help="Skip upstream Starwire JSON download and recalculate from existing public/data/repos.json.",
    )
    args = parser.parse_args()

    existing_raw = load_json_file(OUTPUT_PATH, [])
    existing_items = extract_items(existing_raw) if existing_raw else []
    existing_by_slug: dict[str, dict] = {}
    prev_rank_map: dict[str, int] = {}
    for item in existing_items:
        if not isinstance(item, dict):
            continue
        slug = str(item.get("repo") or item.get("full_name") or "").strip()
        if not slug:
            continue
        lower = slug.lower()
        existing_by_slug[lower] = item
        old_rank = to_opt_int(item.get("rank"))
        if old_rank is not None:
            prev_rank_map[lower] = old_rank

    raw_items: list[dict]
    if args.local_only and existing_items:
        raw_items = existing_items
        print(f"Loaded {len(raw_items)} repos from local {OUTPUT_PATH}")
    else:
        try:
            raw_items = fetch_upstream_repos()
            print(f"Fetched {len(raw_items)} repos from Starwire upstream")
        except requests.RequestException as exc:
            if not existing_items:
                raise
            print(
                f"Warning: upstream fetch failed ({exc}); using local {OUTPUT_PATH}",
                file=sys.stderr,
            )
            raw_items = existing_items

    merged_repos: list[dict] = []
    seen_slugs: set[str] = set()
    for raw in raw_items:
        if not isinstance(raw, dict):
            continue
        slug = str(raw.get("repo") or raw.get("full_name") or "").strip()
        if not slug:
            continue
        lower = slug.lower()
        if lower in seen_slugs:
            continue
        seen_slugs.add(lower)
        merged_repos.append(merge_repo_record(raw, existing_by_slug.get(lower)))

    active_slugs: set[str] | None = None
    if args.limit is not None:
        if args.limit <= 0:
            raise ValueError("--limit must be a positive integer")
        active_slugs = {item["repo"].lower() for item in merged_repos[: args.limit]}

    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        stats_map = fetch_all_github_stats(merged_repos, token, limit=args.limit)
        for record in merged_repos:
            stat = stats_map.get(record["repo"].lower())
            if not stat:
                continue
            record["stars"] = stat["stars"]
            if stat.get("created_at"):
                record["createdAt"] = stat["created_at"]
                record["created_at"] = stat["created_at"]
            if stat.get("pushed_at"):
                record["pushedAt"] = stat["pushed_at"]
            if stat.get("forks") is not None:
                record["forks"] = stat["forks"]
    else:
        print(
            "GITHUB_TOKEN not set; skipping live GraphQL stats fetch and computing momentum from available snapshots.",
            file=sys.stderr,
        )

    raw_history = load_json_file(HISTORY_PATH, {})
    history = raw_history if isinstance(raw_history, dict) else {}

    now_utc = datetime.now(timezone.utc)
    ranked_repos, updated_history = update_star_history_and_momentum(
        merged_repos,
        history,
        prev_rank_map,
        now_utc,
        active_slugs=active_slugs,
    )

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(ranked_repos, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    HISTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
    HISTORY_PATH.write_text(
        json.dumps(updated_history, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    if not args.local_only:
        sync_upstream_mentions()

    synced_at = now_utc.replace(microsecond=0).isoformat().replace("+00:00", "Z")
    print(
        f"Saved {len(ranked_repos)} ranked repos to {OUTPUT_PATH} "
        f"and {len(updated_history)} history entries to {HISTORY_PATH} at {synced_at}"
    )
    for top in ranked_repos[:5]:
        print(
            f"  #{top['rank']} {top['repo']} | score={top['trending_score']} "
            f"| stars={top['stars']} (+{top['stars_today']} today, +{top['stars_week']} wk) "
            f"| delta={top['rank_delta']}"
        )


if __name__ == "__main__":
    main()
