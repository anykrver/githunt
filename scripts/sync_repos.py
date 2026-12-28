"""Batch-fetch GitHub stats via GraphQL, maintain 14-day star history, and rank repos by daily momentum."""

from __future__ import annotations

import argparse
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
import json
import math
import os
from pathlib import Path
import random
import re
import sys
import tempfile
import time
import requests

SOURCE_URL = "https://raw.githubusercontent.com/boffti/starwire/main/data/repos.json"
MENTIONS_SOURCE_URL = "https://raw.githubusercontent.com/boffti/starwire/main/docs/data/mentions.json"
COLLECTIONS_SOURCE_URL = "https://starwire.foo/collections.json"
GRAPHQL_URL = "https://api.github.com/graphql"
ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT_DIR / "public" / "data" / "repos.json"
MENTIONS_OUTPUT_PATH = ROOT_DIR / "public" / "data" / "mentions.json"
COLLECTIONS_OUTPUT_PATH = ROOT_DIR / "data" / "collections.json"
HISTORY_PATH = ROOT_DIR / "data" / "star_history.json"
LOCK_PATH = ROOT_DIR / "data" / ".sync_repos.lock"
BATCH_SIZE = 50
RETENTION_DAYS = 14
RETRYABLE_STATUSES = {408, 429, 500, 502, 503, 504}
MAX_RETRIES = 3
BASE_BACKOFF_SECONDS = 1.0
MAX_BACKOFF_SECONDS = 15.0
MIN_CATALOG_FOR_DROP_GUARD = 20
MAX_CATASTROPHIC_DROP_RATIO = 0.5
INVALID_TLDR_PLACEHOLDERS = {"no summary available.", "n/a", "none", "tbd", "todo", "placeholder"}
INVALID_TLDR_PREFIX_RE = re.compile(
    r"^(?:error\s*:|failed to |unable to |(?:todo|tbd|n/a|none|placeholder)(?:\s*[:\-—]|\.(?:\s|$)|$))",
    re.IGNORECASE,
)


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


def is_valid_tldr(value: object) -> bool:
    """Return True only when a TL;DR string is non-empty, meaningful, and not a placeholder."""
    if not isinstance(value, str):
        return False
    clean = " ".join(value.split()).strip()
    if len(clean) < 20:
        return False
    if clean.lower() in INVALID_TLDR_PLACEHOLDERS:
        return False
    if INVALID_TLDR_PREFIX_RE.match(clean):
        return False
    if re.match(r"^<[a-z!/]", clean, re.IGNORECASE):
        return False
    return True


def breakdown_priority(value: object) -> int:
    """Rank breakdown quality so curated/README TL;DRs never downgrade to metadata fallbacks."""
    if not is_valid_breakdown(value):
        return 0
    src = str(value.get("tldr_source") or "").strip().lower()
    if not src or src == "curated":
        return 3
    if src == "readme":
        return 2
    return 1


def is_valid_breakdown(value: object) -> bool:
    """Validate that a breakdown object contains a non-empty valid TL;DR."""
    if not isinstance(value, dict):
        return False
    return is_valid_tldr(value.get("tldr"))


def is_valid_repo_slug(slug: str) -> bool:
    """Require owner/repo shape with non-empty segments."""
    parts = str(slug or "").strip().split("/")
    return len(parts) == 2 and bool(parts[0].strip()) and bool(parts[1].strip())


def record_richness(record: dict) -> int:
    """Score record completeness so deduplication keeps the richest entry."""
    score = 0
    if is_valid_breakdown(record.get("breakdown")):
        score += 100
    if record.get("lastVerified"):
        score += 20
    if str(record.get("description") or "").strip():
        score += 5
    if str(record.get("line") or "").strip():
        score += 3
    if record.get("language"):
        score += 2
    if record.get("license"):
        score += 2
    if record.get("alternativeTo"):
        score += 2
    if record.get("topics"):
        score += 1
    return score


def atomic_write_json(path: Path, payload: object) -> None:
    """Write JSON atomically via temp file + os.replace so crashes never corrupt files."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(
        prefix=f".{path.name}.",
        suffix=".tmp",
        dir=str(path.parent),
    )
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_path, path)
    except Exception:
        try:
            tmp_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise


@contextmanager
def sync_lock(lock_path: Path = LOCK_PATH, stale_seconds: int = 1800):
    """Exclusive lockfile guard preventing concurrent sync processes from colliding."""
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    fd: int | None = None
    try:
        for _ in range(2):
            try:
                fd = os.open(str(lock_path), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
                os.write(fd, f"{os.getpid()}:{int(time.time())}".encode("ascii"))
                break
            except FileExistsError:
                try:
                    age = time.time() - lock_path.stat().st_mtime
                except OSError:
                    continue
                if age > stale_seconds:
                    try:
                        lock_path.unlink(missing_ok=True)
                    except OSError:
                        pass
                    continue
                raise RuntimeError(f"Another sync is already running (lock: {lock_path})")
        if fd is None:
            raise RuntimeError(f"Could not acquire sync lock at {lock_path}")
        yield
    finally:
        if fd is not None:
            try:
                os.close(fd)
            except OSError:
                pass
            try:
                lock_path.unlink(missing_ok=True)
            except OSError:
                pass


def parse_retry_after(header_value: str | None, max_delay: float = MAX_BACKOFF_SECONDS) -> float | None:
    """Parse HTTP Retry-After header (seconds) safely."""
    if not header_value:
        return None
    try:
        seconds = float(header_value)
        if seconds >= 0:
            return min(seconds, max_delay)
    except ValueError:
        pass
    return None


def request_with_retry(
    method: str,
    url: str,
    *,
    max_retries: int = MAX_RETRIES,
    timeout: int = 30,
    base_delay: float = BASE_BACKOFF_SECONDS,
    max_delay: float = MAX_BACKOFF_SECONDS,
    request_fn=None,
    sleep_fn=time.sleep,
    **kwargs,
) -> requests.Response:
    """Perform an HTTP request with retries, exponential backoff, jitter, and rate-limit handling."""
    caller = request_fn or requests.request
    last_exc: Exception | None = None

    for attempt in range(max_retries + 1):
        try:
            response = caller(method, url, timeout=timeout, **kwargs)
            status = getattr(response, "status_code", 200)
            headers = getattr(response, "headers", {}) or {}
            rate_limited = status == 429 or (
                status == 403 and str(headers.get("X-RateLimit-Remaining", "")).strip() == "0"
            )
            if rate_limited or status in RETRYABLE_STATUSES:
                if attempt >= max_retries:
                    response.raise_for_status()
                retry_after = parse_retry_after(headers.get("Retry-After"), max_delay)
                if retry_after is None and rate_limited and headers.get("X-RateLimit-Reset"):
                    try:
                        reset_ts = float(headers["X-RateLimit-Reset"])
                        delta = reset_ts - time.time()
                        if delta > 0:
                            retry_after = min(delta, max_delay)
                    except ValueError:
                        pass
                jitter = random.uniform(0, min(0.5, base_delay / 2))
                delay = retry_after if retry_after is not None else min(base_delay * (2 ** attempt) + jitter, max_delay)
                sleep_fn(delay)
                continue
            response.raise_for_status()
            return response
        except requests.RequestException as exc:
            last_exc = exc
            resp = getattr(exc, "response", None)
            status = getattr(resp, "status_code", None)
            if status is not None and status not in RETRYABLE_STATUSES and status != 403:
                raise
            if attempt >= max_retries:
                raise
            jitter = random.uniform(0, min(0.5, base_delay / 2))
            delay = min(base_delay * (2 ** attempt) + jitter, max_delay)
            sleep_fn(delay)

    if last_exc:
        raise last_exc
    raise RuntimeError(f"Request failed for {url}")


def load_json_file(path: Path, default: object, *, strict: bool = False) -> object:
    """Read a JSON file if it exists; raise when strict=True and file is corrupted."""
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        if strict:
            raise ValueError(f"Could not parse existing {path}: {exc}") from exc
        print(f"Warning: could not parse {path}: {exc}", file=sys.stderr)
        return default


def fetch_upstream_repos(url: str = SOURCE_URL, request_fn=None, sleep_fn=time.sleep) -> list[dict]:
    """Download the upstream Starwire repository catalog with retries and backoff."""
    response = request_with_retry(
        "GET",
        url,
        timeout=30,
        headers={"User-Agent": "githunt-sync/2.0"},
        request_fn=request_fn,
        sleep_fn=sleep_fn,
    )
    return extract_items(response.json())


def sync_upstream_mentions(
    url: str = MENTIONS_SOURCE_URL,
    output_path: Path = MENTIONS_OUTPUT_PATH,
    request_fn=None,
    sleep_fn=time.sleep,
) -> None:
    """Best-effort atomic sync of real HN and Reddit discussion mentions from Starwire."""
    try:
        response = request_with_retry(
            "GET",
            url,
            timeout=30,
            headers={"User-Agent": "githunt-sync/2.0"},
            request_fn=request_fn,
            sleep_fn=sleep_fn,
        )
        payload = response.json()
        if not isinstance(payload, dict) or not isinstance(payload.get("repos"), dict):
            raise ValueError("Unexpected mentions.json payload shape")
        atomic_write_json(output_path, payload)
        print(f"Saved {len(payload['repos'])} repo mention entries to {output_path}")
    except (requests.RequestException, ValueError, OSError) as exc:
        print(
            f"Warning: mentions sync failed ({exc}); keeping existing {output_path}",
            file=sys.stderr,
        )


def sync_upstream_collections(
    url: str = COLLECTIONS_SOURCE_URL,
    output_path: Path = COLLECTIONS_OUTPUT_PATH,
    request_fn=None,
    sleep_fn=time.sleep,
) -> None:
    """Best-effort atomic sync of curated collections from starwire.foo."""
    try:
        response = request_with_retry(
            "GET",
            url,
            timeout=30,
            headers={"User-Agent": "githunt-sync/2.0"},
            request_fn=request_fn,
            sleep_fn=sleep_fn,
        )
        payload = response.json()
        if not isinstance(payload, list) or len(payload) == 0:
            raise ValueError("Unexpected collections.json payload shape")
        valid_entries = [
            item
            for item in payload
            if isinstance(item, dict)
            and isinstance(item.get("id"), str)
            and item["id"].strip()
            and isinstance(item.get("title"), str)
            and isinstance(item.get("needs"), list)
        ]
        if len(valid_entries) == 0:
            raise ValueError("No valid collections found in upstream collections.json")
        atomic_write_json(output_path, valid_entries)
        print(f"Saved {len(valid_entries)} collections to {output_path}")
    except (requests.RequestException, ValueError, OSError) as exc:
        print(
            f"Warning: collections sync failed ({exc}); keeping existing {output_path}",
            file=sys.stderr,
        )


def merge_repo_record(raw: dict, existing: dict | None) -> dict:
    """Merge upstream fields over existing record without overwriting valid content with empty values."""
    base = dict(existing) if existing else {}
    merged = dict(base)
    merged.update(raw)

    repo_slug = str(raw.get("repo") or raw.get("full_name") or base.get("repo") or "").strip()

    raw_stars = raw.get("stars") if raw.get("stars") is not None else raw.get("stargazers_count")
    parsed_raw_stars = to_opt_int(raw_stars)
    if parsed_raw_stars is not None:
        stars = max(0, parsed_raw_stars)
    else:
        stars = max(0, to_int(base.get("stars"), 0))

    raw_week = (
        raw.get("stars_week")
        if raw.get("stars_week") is not None
        else (
            raw.get("starsThisWeek")
            if raw.get("starsThisWeek") is not None
            else raw.get("stars_7d")
        )
    )
    parsed_week = to_opt_int(raw_week)
    stars_week = max(0, parsed_week) if (parsed_week is not None and parsed_week > 0) else max(
        0,
        to_int(base.get("stars_week") if base.get("stars_week") is not None else base.get("starsThisWeek"), 0),
    )

    raw_forks = raw.get("forks") if raw.get("forks") is not None else raw.get("forks_count")
    parsed_forks = to_opt_int(raw_forks)
    forks = max(0, parsed_forks) if parsed_forks is not None else max(0, to_int(base.get("forks"), 0))

    raw_line = str(raw.get("line") or "").strip()
    old_line = str(base.get("line") or "").strip()
    line = raw_line or old_line

    raw_desc = str(raw.get("description") or "").strip()
    old_desc = str(base.get("description") or "").strip()
    description = raw_desc or old_desc

    created_at = raw.get("createdAt") or raw.get("created_at") or base.get("createdAt") or base.get("created_at") or None
    pushed_at = raw.get("pushedAt") or raw.get("pushed_at") or base.get("pushedAt") or None
    first_seen = raw.get("firstSeen") or raw.get("picked_at") or base.get("firstSeen") or None

    def pick_list(key: str) -> list[str]:
        incoming = to_str_list(raw.get(key))
        if incoming:
            return incoming
        return to_str_list(base.get(key))

    merged_license = extract_license(raw) or extract_license(base)

    # Preserve valid curated or README-backed breakdown (and TL;DR) when incoming is empty, malformed, placeholder, or lower-priority.
    incoming_priority = breakdown_priority(raw.get("breakdown"))
    existing_priority = breakdown_priority(base.get("breakdown"))
    if incoming_priority > 0 and incoming_priority >= existing_priority:
        breakdown = raw["breakdown"]
    elif existing_priority > 0:
        breakdown = base["breakdown"]
    else:
        breakdown = None

    merged.update(
        {
            "repo": repo_slug,
            "id": to_opt_int(raw.get("id")) if to_opt_int(raw.get("id")) is not None else to_opt_int(base.get("id")),
            "ownerId": to_opt_int(raw.get("ownerId")) if to_opt_int(raw.get("ownerId")) is not None else to_opt_int(base.get("ownerId")),
            "line": line or description,
            "description": description or line,
            "area": raw.get("area") or base.get("area") or None,
            "subarea": raw.get("subarea") or base.get("subarea") or None,
            "category": raw.get("category") or base.get("category") or None,
            "forms": pick_list("forms"),
            "platforms": pick_list("platforms"),
            "worksWith": pick_list("worksWith"),
            "tags": pick_list("tags"),
            "alternativeTo": pick_list("alternativeTo"),
            "topics": pick_list("topics"),
            "stars": stars,
            "forks": forks,
            "language": raw.get("language") or base.get("language") or None,
            "license": merged_license,
            "homepage": raw.get("homepage") or base.get("homepage") or None,
            "createdAt": created_at,
            "created_at": created_at,
            "pushedAt": pushed_at,
            "firstSeen": first_seen,
            "picks": max(to_int(raw.get("picks"), 0), to_int(base.get("picks"), 0), 1),
            "starsThisWeek": stars_week,
            "trending": bool(raw.get("trending", base.get("trending", False))),
            "starsWhenPicked": (
                to_opt_int(raw.get("starsWhenPicked"))
                if to_opt_int(raw.get("starsWhenPicked")) is not None
                else to_opt_int(base.get("starsWhenPicked"))
            ),
            "lastVerified": raw.get("lastVerified") or base.get("lastVerified") or None,
            "breakdown": breakdown,
        }
    )

    return merged


def fetch_github_stats_batch(
    slugs: list[str],
    token: str,
    *,
    request_fn=None,
    sleep_fn=time.sleep,
) -> dict[str, dict]:
    """Query stargazerCount, createdAt, pushedAt, and forkCount for up to 50 repos via GraphQL with retries."""
    aliases: dict[str, str] = {}
    fields: list[str] = []

    for idx, slug in enumerate(slugs):
        if not is_valid_repo_slug(slug):
            continue
        owner, name = slug.split("/", 1)
        alias = f"r{idx}"
        aliases[alias] = slug
        fields.append(
            f"{alias}: repository(owner: {json.dumps(owner)}, name: {json.dumps(name)}) "
            "{ nameWithOwner stargazerCount createdAt pushedAt forkCount }"
        )

    if not fields:
        return {}

    query = "query {\n  " + "\n  ".join(fields) + "\n}"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "User-Agent": "githunt-sync/2.0",
    }

    payload: dict = {}
    for attempt in range(MAX_RETRIES + 1):
        response = request_with_retry(
            "POST",
            GRAPHQL_URL,
            json={"query": query},
            headers=headers,
            timeout=30,
            request_fn=request_fn,
            sleep_fn=sleep_fn,
        )
        raw_payload = response.json()
        if not isinstance(raw_payload, dict):
            raise ValueError("Malformed GraphQL response payload")
        payload = raw_payload

        errors = payload.get("errors") or []
        is_rate_limited = any(
            isinstance(e, dict) and str(e.get("type", "")).upper() == "RATE_LIMITED"
            for e in errors
        )
        if is_rate_limited and attempt < MAX_RETRIES:
            jitter = random.uniform(0, 0.5)
            sleep_fn(min(BASE_BACKOFF_SECONDS * (2 ** attempt) + jitter, MAX_BACKOFF_SECONDS))
            continue
        if errors:
            print(
                f"GraphQL batch notice: {len(errors)} repo lookup warning(s)",
                file=sys.stderr,
            )
        break

    data = payload.get("data") or {}
    if not isinstance(data, dict):
        return {}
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


def merge_and_dedupe_repos(raw_items: list[dict], existing_by_slug: dict[str, dict]) -> tuple[list[dict], int]:
    """Deduplicate slugs case-insensitively and merge safely, keeping the richest entry."""
    merged_by_slug: dict[str, dict] = {}
    duplicates_skipped = 0

    for raw in raw_items:
        if not isinstance(raw, dict):
            continue
        slug = str(raw.get("repo") or raw.get("full_name") or "").strip()
        if not is_valid_repo_slug(slug):
            continue
        lower = slug.lower()
        existing = existing_by_slug.get(lower)
        candidate = merge_repo_record(raw, existing)
        if lower in merged_by_slug:
            duplicates_skipped += 1
            prior = merged_by_slug[lower]
            if (
                record_richness(candidate) > record_richness(prior)
                or (record_richness(candidate) == record_richness(prior) and candidate["stars"] > prior["stars"])
            ):
                merged_by_slug[lower] = merge_repo_record(raw, prior)
            continue
        merged_by_slug[lower] = candidate

    return list(merged_by_slug.values()), duplicates_skipped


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
    canonical_key_by_lower: dict[str, str] = {}
    for slug, entries in history.items():
        if not isinstance(entries, dict):
            continue
        lower = slug.lower()
        canonical_key = canonical_key_by_lower.setdefault(lower, slug)
        pruned = dict(updated_history.get(canonical_key, {}))
        for day_str, star_val in entries.items():
            try:
                day_dt = date.fromisoformat(day_str)
            except ValueError:
                continue
            if (today_date - day_dt).days <= RETENTION_DAYS:
                pruned[day_str] = max(pruned.get(day_str, 0), to_int(star_val, 0))
        if pruned:
            updated_history[canonical_key] = dict(sorted(pruned.items()))

    for record in repos:
        slug = record["repo"]
        slug_lower = slug.lower()
        stars = to_int(record.get("stars"), 0)
        created_at = record.get("created_at") or record.get("createdAt")
        should_snapshot = active_slugs is None or slug_lower in active_slugs

        canonical_key = canonical_key_by_lower.setdefault(slug_lower, slug)
        snapshots = dict(updated_history.get(canonical_key, {}))
        if should_snapshot:
            snapshots[today_str] = stars
            updated_history[canonical_key] = dict(sorted(snapshots.items()))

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

        if stars_week < stars_today:
            stars_week = stars_today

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
        record["trendingScore"] = trending_score
        record["prev_rank"] = prev_rank
        record["prevRank"] = prev_rank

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
        rank_delta = (prev_rank - new_rank) if prev_rank is not None else 0
        record["rank"] = new_rank
        record["rank_delta"] = rank_delta
        record["rankDelta"] = rank_delta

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

    with sync_lock(LOCK_PATH):
        existing_raw = load_json_file(OUTPUT_PATH, [], strict=OUTPUT_PATH.exists())
        existing_items = extract_items(existing_raw) if existing_raw else []
        existing_by_slug: dict[str, dict] = {}
        prev_rank_map: dict[str, int] = {}
        for item in existing_items:
            if not isinstance(item, dict):
                continue
            slug = str(item.get("repo") or item.get("full_name") or "").strip()
            if not is_valid_repo_slug(slug):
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
            except (requests.RequestException, ValueError) as exc:
                if not existing_items:
                    raise
                print(
                    f"Warning: upstream fetch failed ({exc}); using local {OUTPUT_PATH}",
                    file=sys.stderr,
                )
                raw_items = existing_items

        merged_repos, duplicates_skipped = merge_and_dedupe_repos(raw_items, existing_by_slug)
        if not merged_repos:
            raise RuntimeError("No valid repository records available; aborting sync to preserve existing catalog.")

        if (
            len(existing_by_slug) >= MIN_CATALOG_FOR_DROP_GUARD
            and len(merged_repos) < int(len(existing_by_slug) * MAX_CATASTROPHIC_DROP_RATIO)
        ):
            raise RuntimeError(
                f"Unexpected catalog drop ({len(existing_by_slug)} -> {len(merged_repos)}); "
                f"aborting sync to preserve {OUTPUT_PATH}."
            )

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

        atomic_write_json(OUTPUT_PATH, ranked_repos)
        atomic_write_json(HISTORY_PATH, updated_history)

        if not args.local_only:
            sync_upstream_mentions()
            sync_upstream_collections()

        synced_at = now_utc.replace(microsecond=0).isoformat().replace("+00:00", "Z")
        print(
            f"Saved {len(ranked_repos)} ranked repos (skipped {duplicates_skipped} duplicates) to {OUTPUT_PATH} "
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
