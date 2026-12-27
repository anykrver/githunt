from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
import sys
import tempfile
import unittest
import requests

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

import sync_repos  # noqa: E402


class FakeResponse:
    def __init__(self, status_code=200, payload=None, headers=None):
        self.status_code = status_code
        self._payload = payload
        self.headers = headers or {}

    def json(self):
        if isinstance(self._payload, Exception):
            raise self._payload
        return self._payload

    def raise_for_status(self):
        if self.status_code >= 400:
            err = requests.HTTPError(f"HTTP {self.status_code}")
            err.response = self
            raise err


class TestSyncReposReliability(unittest.TestCase):
    def test_merge_preserves_valid_tldr_and_metadata_against_empty_payload(self):
        existing = {
            "repo": "acme/alpha",
            "description": "Fast log aggregator",
            "line": "Fast log aggregator",
            "stars": 500,
            "forks": 40,
            "language": "Rust",
            "license": "MIT",
            "homepage": "https://alpha.dev",
            "lastVerified": "2026-12-01",
            "alternativeTo": ["Splunk"],
            "topics": ["logs"],
            "breakdown": {"tldr": "Alpha aggregates structured logs locally in Rust with zero external services."},
        }
        incoming = {
            "repo": "acme/alpha",
            "description": "",
            "stars": None,
            "language": None,
            "license": "",
            "topics": [],
            "alternativeTo": [],
            "breakdown": {"tldr": "No summary available."},
        }
        merged = sync_repos.merge_repo_record(incoming, existing)
        self.assertEqual(merged["stars"], 500)
        self.assertEqual(merged["description"], "Fast log aggregator")
        self.assertEqual(merged["language"], "Rust")
        self.assertEqual(merged["license"], "MIT")
        self.assertEqual(merged["homepage"], "https://alpha.dev")
        self.assertEqual(merged["alternativeTo"], ["Splunk"])
        self.assertEqual(merged["topics"], ["logs"])
        self.assertEqual(merged["lastVerified"], "2026-12-01")
        self.assertEqual(merged["breakdown"]["tldr"], existing["breakdown"]["tldr"])

    def test_dedupe_keeps_richest_and_is_idempotent(self):
        raw = [
            {"repo": "Acme/One", "stars": 100, "description": "Short"},
            {
                "repo": "acme/one",
                "stars": 120,
                "description": "Richer description",
                "breakdown": {"tldr": "Acme One handles high-throughput streaming events in Go."},
            },
            {"repo": "invalid_slug_without_slash", "stars": 999},
            {"repo": "beta/two", "stars": 50, "description": "Helper"},
        ]
        merged, skipped = sync_repos.merge_and_dedupe_repos(raw, {})
        self.assertEqual(len(merged), 2)
        self.assertEqual(skipped, 1)
        one = next(r for r in merged if r["repo"].lower() == "acme/one")
        self.assertEqual(one["breakdown"]["tldr"], "Acme One handles high-throughput streaming events in Go.")

    def test_request_with_retry_handles_rate_limit_and_503(self):
        calls = []
        sleeps = []

        def fake_request(method, url, timeout=30, **kwargs):
            calls.append((method, url))
            if len(calls) == 1:
                return FakeResponse(429, headers={"Retry-After": "0"})
            if len(calls) == 2:
                return FakeResponse(503)
            return FakeResponse(200, payload=[{"repo": "ok/repo"}])

        res = sync_repos.request_with_retry(
            "GET",
            "https://example.test/data.json",
            max_retries=3,
            base_delay=0.01,
            request_fn=fake_request,
            sleep_fn=sleeps.append,
        )
        self.assertEqual(len(calls), 3)
        self.assertEqual(len(sleeps), 2)
        self.assertEqual(res.json(), [{"repo": "ok/repo"}])

    def test_graphql_retries_on_rate_limited_error_type(self):
        calls = []
        sleeps = []

        def fake_request(method, url, timeout=30, **kwargs):
            calls.append(1)
            if len(calls) == 1:
                return FakeResponse(200, payload={"errors": [{"type": "RATE_LIMITED"}]})
            return FakeResponse(
                200,
                payload={
                    "data": {
                        "r0": {
                            "nameWithOwner": "acme/one",
                            "stargazerCount": 123,
                            "createdAt": "2026-01-01T00:00:00Z",
                            "pushedAt": "2026-12-26T00:00:00Z",
                            "forkCount": 9,
                        }
                    }
                },
            )

        stats = sync_repos.fetch_github_stats_batch(
            ["acme/one"],
            "token",
            request_fn=fake_request,
            sleep_fn=sleeps.append,
        )
        self.assertEqual(len(calls), 2)
        self.assertEqual(stats["acme/one"]["stars"], 123)

    def test_atomic_write_and_concurrent_sync_lock(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "repos.json"
            sync_repos.atomic_write_json(out, [{"repo": "acme/one"}])
            self.assertEqual(json.loads(out.read_text(encoding="utf-8")), [{"repo": "acme/one"}])
            self.assertEqual([p.name for p in Path(tmp).iterdir()], ["repos.json"])

            lock = Path(tmp) / ".sync.lock"
            with sync_repos.sync_lock(lock):
                with self.assertRaises(RuntimeError):
                    with sync_repos.sync_lock(lock):
                        pass
            self.assertFalse(lock.exists())

    def test_star_history_merges_case_insensitive_keys(self):
        now = datetime(2026, 12, 27, 12, 0, tzinfo=timezone.utc)
        repos = [{"repo": "acme/one", "stars": 150, "stars_week": 20, "stars_today": 10}]
        history = {
            "Acme/One": {"2026-12-26": 140},
            "acme/one": {"2026-12-25": 130},
        }
        _, updated = sync_repos.update_star_history_and_momentum(repos, history, {"acme/one": 1}, now)
        self.assertEqual(len([k for k in updated if k.lower() == "acme/one"]), 1)
        key = next(iter(updated))
        self.assertEqual(updated[key]["2026-12-27"], 150)
        self.assertEqual(repos[0]["stars_today"], 10)
        self.assertEqual(repos[0]["rank_delta"], 0)

    def test_sync_upstream_collections_preserves_existing_on_malformed_payload(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "collections.json"
            original = [{"id": "solopreneurs", "title": "For solopreneurs", "intro": "x", "needs": [["Site", "Webflow"]]}]
            out.write_text(json.dumps(original), encoding="utf-8")

            # Malformed upstream must not overwrite existing collections.json
            sync_repos.sync_upstream_collections(
                output_path=out,
                request_fn=lambda *a, **k: FakeResponse(200, payload={"bad": True}),
                sleep_fn=lambda _: None,
            )
            self.assertEqual(json.loads(out.read_text(encoding="utf-8")), original)

            # Valid upstream updates atomically
            updated = [
                {"id": "solopreneurs", "title": "For solopreneurs", "intro": "updated", "needs": [["Site", "Webflow"]]},
                {"id": "designers", "title": "For designers", "intro": "design", "needs": [["UI", "Figma"]]},
            ]
            sync_repos.sync_upstream_collections(
                output_path=out,
                request_fn=lambda *a, **k: FakeResponse(200, payload=updated),
                sleep_fn=lambda _: None,
            )
            self.assertEqual(json.loads(out.read_text(encoding="utf-8")), updated)

    def test_tldr_validation_and_priority_prevent_downgrade(self):
        # Names starting with "todo" like todo.txt must stay valid.
        self.assertTrue(
            sync_repos.is_valid_tldr(
                "todo.txt — A complete primer on the whys and hows of todo.txt."
            )
        )
        self.assertFalse(sync_repos.is_valid_tldr("TODO: write summary later"))
        self.assertFalse(sync_repos.is_valid_tldr("Error: timeout while calling LLM"))

        existing_readme = {
            "repo": "acme/beta",
            "stars": 100,
            "breakdown": {
                "tldr": "Beta is a fast CLI linter written in Rust for CI checks.",
                "tldr_source": "readme",
            },
        }
        incoming_metadata = {
            "repo": "acme/beta",
            "stars": 120,
            "breakdown": {
                "tldr": "Beta is a CLI linter. License: MIT.",
                "tldr_source": "metadata",
            },
        }
        merged = sync_repos.merge_repo_record(incoming_metadata, existing_readme)
        self.assertEqual(merged["stars"], 120)
        self.assertEqual(merged["breakdown"]["tldr_source"], "readme")
        self.assertEqual(merged["breakdown"]["tldr"], existing_readme["breakdown"]["tldr"])

        # Curated (no tldr_source) must never be downgraded by incoming readme/metadata.
        existing_curated = {
            "repo": "acme/gamma",
            "stars": 200,
            "breakdown": {"tldr": "Gamma is a curated summary that must remain untouched."},
        }
        merged_curated = sync_repos.merge_repo_record(
            {
                "repo": "acme/gamma",
                "stars": 210,
                "breakdown": {
                    "tldr": "Gamma automated README summary that should not override curated.",
                    "tldr_source": "readme",
                },
            },
            existing_curated,
        )
        self.assertEqual(merged_curated["breakdown"]["tldr"], existing_curated["breakdown"]["tldr"])


if __name__ == "__main__":
    unittest.main()
