"""Seed curated OpenClaw breakdown and migrate/enrich repository entries in public/data/repos.json."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
REPOS_PATH = ROOT_DIR / "public" / "data" / "repos.json"

OPENCLAW_ALTERNATIVES = ["Muse", "Lindy AI", "Grok Bot"]

OPENCLAW_BREAKDOWN: dict = {
    "tldr": (
        "OpenClaw is a self-hosted personal AI assistant that runs on your machine and connects to "
        "WhatsApp, Telegram, Slack, Discord, and 20+ other messaging services through a local Gateway. "
        "MIT licensed under non-profit governance, it works with any model provider, including OpenAI, "
        "Anthropic, and Google APIs, or a fully local model for offline use. Install it in one command "
        "on macOS, Linux, or Windows. Best for developers and individuals who want an AI assistant "
        "they fully own, can extend through plugins, and run without cloud dependency."
    ),
    "who_its_for": [
        {
            "title": "Developers running a self-hosted AI assistant on their own infrastructure",
            "description": (
                "OpenClaw installs on any macOS, Linux, or Windows machine and connects to AI model "
                "providers you already subscribe to. Extend it with plugins, run it on a home server "
                "or Raspberry Pi, and wire it into Obsidian notes, GitHub webhooks, or IoT devices."
            ),
            "skip_if": (
                "You want a zero-configuration cloud product with no setup. OpenClaw's onboarding "
                "wizard is straightforward, but it requires Node.js and a model provider key to start."
            ),
        },
        {
            "title": "Individuals who want an AI assistant with full data ownership",
            "description": (
                "If your conversations and memory should stay on your own machine rather than a vendor's "
                "servers, OpenClaw puts your assistant directly inside WhatsApp, Telegram, or Slack "
                "while keeping persistent context locally across model providers."
            ),
            "skip_if": (
                "Convenience is your only priority and you prefer a managed mobile suite. Hosted "
                "cloud assistants win on one-tap sign-up and zero maintenance."
            ),
        },
        {
            "title": "Small teams sharing a personal AI agent through Slack or Discord",
            "description": (
                "Multi-channel routing and session management in the local Gateway let small trusted "
                "teams share one assistant inside Slack or Discord without provisioning separate "
                "deployments for every member."
            ),
            "skip_if": (
                "You require multi-tenant enterprise RBAC, SOC2 vendor contracts, or centralized IT "
                "compliance controls out of the box."
            ),
        },
        {
            "title": "Tinkerers connecting AI to physical or digital systems",
            "description": (
                "The plugin system and CLI make it straightforward to connect OpenClaw to home "
                "automation, Twilio voice/SMS, local scripts, or desktop utilities through a single "
                "programmable Gateway control plane."
            ),
            "skip_if": (
                "You only want a narrow single-purpose SaaS automation (such as email sorting alone) "
                "without customizing workflows or plugins."
            ),
        },
    ],
    "problem": [
        (
            "Commercial AI assistant platforms lock your conversation history, persistent memory, and "
            "custom workflows behind vendor APIs and monthly per-seat subscriptions. Once your prompts "
            "and context live on a hosted server, switching model providers or integrating private local "
            "tools becomes difficult."
        ),
        (
            "Building a private assistant yourself normally takes months of plumbing: maintaining webhooks "
            "for WhatsApp, Telegram, Slack, and Discord, wiring tool-calling loops, securing local access, "
            "and managing long-term memory across sessions."
        ),
    ],
    "how_it_solves": [
        {
            "title": "Multi-platform messaging integration",
            "description": (
                "Connects seamlessly to WhatsApp, Telegram, Slack, Discord, Google Chat, Signal, and "
                "iMessage through a single unified local Gateway."
            ),
        },
        {
            "title": "Local Gateway control plane",
            "description": (
                "Runs a persistent local server managing sessions, tool calls, events, and channel state; "
                "Control UI, CLI, and TUI all talk to the same Gateway."
            ),
        },
        {
            "title": "Any AI model provider",
            "description": (
                "Switch freely between hosted APIs (OpenAI, Anthropic, Google) and local runtimes such "
                "as Ollama for private or offline execution."
            ),
        },
        {
            "title": "Persistent memory and skills",
            "description": (
                "Builds durable context over time and extends cleanly with ClawHub skills, community "
                "plugins, and built-in background cron scheduling."
            ),
        },
        {
            "title": "Companion apps for native device actions",
            "description": (
                "Optional macOS and Windows companion apps add tray controls, local notifications, and "
                "native device actions tied back to your Gateway."
            ),
        },
        {
            "title": "One-command install across major OSes",
            "description": (
                "A single install script provisions Node.js and OpenClaw and launches the guided "
                "onboarding wizard on macOS, Linux, or Windows."
            ),
        },
    ],
    "strengths_and_tradeoffs": {
        "strengths": [
            {
                "title": "Full data ownership with no vendor servers",
                "description": (
                    "Prompts, chat history, credentials, and agent memory remain on hardware you control."
                ),
            },
            {
                "title": "MIT license under non-profit governance",
                "description": (
                    "Permissive open-source licensing protects long-term self-hosting and commercial extension."
                ),
            },
            {
                "title": "Massive active community",
                "description": (
                    "Hundreds of thousands of GitHub stars and thousands of contributors drive rapid "
                    "channel, model, and plugin support."
                ),
            },
            {
                "title": "Hackable plugin architecture",
                "description": (
                    "Clean TypeScript/CLI extension points let you add custom integrations in minutes."
                ),
            },
        ],
        "trade_offs": [
            {
                "title": "High open issue backlog at scale",
                "description": (
                    "Fast ecosystem growth means thousands of open issues and frequent upstream releases."
                ),
            },
            {
                "title": "Requires careful security setup on shared hosts",
                "description": (
                    "Loopback binding, Gateway tokens, and pairing codes must be configured thoughtfully "
                    "when exposing channels."
                ),
            },
            {
                "title": "Companion apps remain in beta",
                "description": (
                    "Desktop tray and native device helpers continue evolving rapidly compared to the CLI/Gateway."
                ),
            },
            {
                "title": "Node.js 22+ and pnpm required for source builds",
                "description": (
                    "Self-compiling or developing plugins locally expects a modern Node.js runtime and pnpm."
                ),
            },
        ],
    },
    "vs_alternatives": {
        "heading": "Self-Hosted vs Hosted Cloud Assistants",
        "dimensions": [
            {
                "title": "Data Ownership and Residency",
                "hosted_approach": "Prompts, memory, and channel tokens sit on third-party SaaS servers.",
                "self_hosted_approach": "All history, memory, and plugin state stay locally on your own machine.",
            },
            {
                "title": "Cost Model",
                "hosted_approach": "Recurring per-seat SaaS plans plus platform usage markups.",
                "self_hosted_approach": "MIT-licensed software; pay only raw upstream API or local compute costs.",
            },
            {
                "title": "Channel Reach and Integration",
                "hosted_approach": "Limited to the mobile/web apps or channels built by the vendor.",
                "self_hosted_approach": "Native Gateway support across 20+ messaging apps including WhatsApp and Discord.",
            },
            {
                "title": "Extensibility",
                "hosted_approach": "Restricted to vendor webhooks and pre-approved marketplace integrations.",
                "self_hosted_approach": "Full TypeScript plugin system, CLI hooks, and unrestricted local tool access.",
            },
        ],
    },
    "quick_start": {
        "intro": "Install the OpenClaw CLI on macOS, Linux, or WSL2 and launch the onboarding wizard:",
        "language": "bash",
        "command": "curl -fsSL https://openclaw.ai/install.sh | bash",
    },
    "self_host_guide": {
        "intro": "Deploy OpenClaw on your own Linux VPS or home server with persistent daemon management:",
        "prerequisites": [
            "A Debian or Ubuntu server with SSH access (6 GB RAM recommended for source builds; less for prebuilt binaries)",
            "An API key for your chosen AI provider (OpenAI, Anthropic, Google) or a local Ollama runtime",
            "A messaging channel token ready to configure (e.g., Telegram bot token or Discord app credentials)",
        ],
        "steps": [
            {
                "step_number": "01",
                "title": "Install the CLI",
                "description": (
                    "Run the installer script over SSH; it provisions a compatible Node.js runtime if needed."
                ),
                "code_snippet": "curl -fsSL https://openclaw.ai/install.sh | bash",
            },
            {
                "step_number": "02",
                "title": "Run onboarding and install the daemon",
                "description": (
                    "Walk through the interactive wizard, store your model key, and register the systemd daemon."
                ),
                "code_snippet": "openclaw onboard --install-daemon",
            },
            {
                "step_number": "03",
                "title": "Reach the dashboard over an SSH tunnel",
                "description": (
                    "The Gateway binds safely to loopback port 18789; open an encrypted tunnel from your laptop."
                ),
                "code_snippet": "ssh -N -L 18789:127.0.0.1:18789 user@your-server",
            },
            {
                "step_number": "04",
                "title": "Connect a messaging channel",
                "description": (
                    "Telegram ships built-in; install optional channel plugins such as Discord, Slack, or WhatsApp."
                ),
                "code_snippet": "openclaw plugins install @openclaw/discord",
            },
        ],
    },
    "tech_stack": {
        "languages": ["JavaScript", "Kotlin", "Swift", "TypeScript"],
        "frameworks": ["Express"],
        "databases": ["PostgreSQL"],
        "tooling": ["esbuild"],
    },
    "faq": [
        {
            "question": "Is OpenClaw free to use?",
            "answer": (
                "Yes. OpenClaw is MIT-licensed open-source software. You only pay for the upstream AI "
                "model APIs you connect or zero software fees when running local models."
            ),
        },
        {
            "question": "Which messaging apps does OpenClaw support?",
            "answer": (
                "OpenClaw connects to WhatsApp, Telegram, Slack, Discord, Google Chat, Signal, iMessage, "
                "and over 20 messaging ecosystems through built-in channels and community plugins."
            ),
        },
        {
            "question": "Can OpenClaw run with a local AI model instead of a cloud provider?",
            "answer": (
                "Yes. Alongside OpenAI, Anthropic, and Google APIs, OpenClaw connects to local OpenAI-compatible "
                "endpoints such as Ollama so conversations stay completely offline."
            ),
        },
        {
            "question": "Can OpenClaw run background tasks and proactive reminders automatically?",
            "answer": (
                "Yes. The local Gateway includes daemon support and scheduled cron triggers so your assistant "
                "can monitor webhooks, run recurring jobs, and send proactive summaries."
            ),
        },
        {
            "question": "What does the minimum setup require to get started?",
            "answer": (
                "You need Node.js 22+ (installed automatically by the setup script on macOS, Linux, or Windows), "
                "at least one model API key or local runtime, and a messaging token such as Telegram or Discord."
            ),
        },
    ],
}


def build_install_command(repo_slug: str, language: str | None) -> str:
    lang = str(language or "").lower()
    if lang in {"javascript", "typescript"}:
        return f"npx github:{repo_slug}"
    if lang == "python":
        return f"pip install git+https://github.com/{repo_slug}.git"
    if lang == "rust":
        return f"cargo install --git https://github.com/{repo_slug}"
    return f"git clone https://github.com/{repo_slug}.git"


def generate_template_breakdown(repo: dict) -> dict:
    """Build a schema-valid breakdown from existing repository metadata."""
    slug = str(repo.get("repo") or "owner/repo").strip()
    name = slug.split("/")[-1]
    line = str(repo.get("line") or repo.get("description") or "").strip()
    desc = str(repo.get("description") or line).strip()
    license_name = repo.get("license") or "open-source"
    language = repo.get("language") or "Software"
    forms = [str(f).replace("-", " ") for f in (repo.get("forms") or []) if f]
    platforms = [str(p).replace("-", " ") for p in (repo.get("platforms") or []) if p]
    alts = [str(a) for a in (repo.get("alternativeTo") or []) if a]
    subarea = str(repo.get("subarea") or repo.get("area") or "software").replace("-", " ")
    install_cmd = build_install_command(slug, repo.get("language"))

    alt_phrase = f" Open-source alternative to {', '.join(alts[:3])}." if alts else ""
    tldr = (
        f"{name} is a {license_name}-licensed {subarea} project"
        f"{' built in ' + language if repo.get('language') else ''}. "
        f"{line or desc}{alt_phrase}"
    ).strip()

    return {
        "tldr": tldr,
        "who_its_for": [
            {
                "title": f"Developers adopting {subarea} tools without vendor lock-in",
                "description": line or f"Teams looking for an inspectable {language} codebase they can audit and extend.",
                "skip_if": "You prefer a fully managed SaaS offering with zero self-maintenance.",
            },
            {
                "title": f"Teams evaluating open-source {name} workflows",
                "description": desc or f"Organizes {subarea} tasks directly from GitHub source with transparent releases.",
                "skip_if": f"Your stack strictly prohibits {license_name} dependencies or local tooling.",
            },
        ],
        "problem": [
            f"Proprietary {subarea} products often lock core workflows behind opaque pricing, closed telemetry, and rigid APIs.",
            f"{name} addresses this by publishing the complete implementation openly on GitHub under {license_name}.",
        ],
        "how_it_solves": [
            {
                "title": "Open source codebase",
                "description": desc or f"Full source code hosted at github.com/{slug}.",
            },
            {
                "title": f"{language} implementation",
                "description": f"Built primarily in {language}" + (f" for {', '.join(platforms)}." if platforms else "."),
            },
        ],
        "strengths_and_tradeoffs": {
            "strengths": [
                {
                    "title": f"{license_name} transparency",
                    "description": f"Source-available repository ({repo.get('stars', 0):,} stars) with direct GitHub issue tracking.",
                },
                {
                    "title": "Self-hosted & extensible",
                    "description": "Fork, inspect, or embed into existing engineering pipelines.",
                },
            ],
            "trade_offs": [
                {
                    "title": "Self-managed operations",
                    "description": "Updates, hosting, and configuration are managed directly by your team.",
                },
                {
                    "title": "Community support cadence",
                    "description": "Support relies on GitHub issues and community contributors rather than paid SLAs.",
                },
            ],
        },
        "vs_alternatives": {
            "heading": f"{name} vs Commercial {subarea.title()} Tools",
            "dimensions": [
                {
                    "title": "Data Ownership",
                    "hosted_approach": "Workflow state and logs reside on external vendor infrastructure.",
                    "self_hosted_approach": f"Run {name} locally or on your own cloud environment.",
                },
                {
                    "title": "Extensibility",
                    "hosted_approach": "Limited to documented UI toggles and public APIs.",
                    "self_hosted_approach": "Full source access to customize behavior and integrate internal tools.",
                },
            ],
        },
        "quick_start": {
            "intro": f"Clone or run {name} directly from GitHub:",
            "language": "bash",
            "command": install_cmd,
        },
        "self_host_guide": {
            "intro": f"Follow the steps below to run {name} locally:",
            "prerequisites": [
                "Git installed locally",
                f"Compatible {language} runtime environment",
            ],
            "steps": [
                {
                    "step_number": "01",
                    "title": f"Fetch {name}",
                    "description": f"Download or install {slug} using the quick-start command.",
                    "code_snippet": install_cmd,
                },
                {
                    "step_number": "02",
                    "title": "Verify repository configuration",
                    "description": f"Review the upstream README and release notes at https://github.com/{slug}.",
                },
            ],
        },
        "tech_stack": {
            "languages": [repo["language"]] if repo.get("language") else [],
            "frameworks": [],
            "databases": ["Docker"] if "docker" in (repo.get("platforms") or []) else [],
            "tooling": forms[:3],
        },
        "faq": [
            {
                "question": f"Is {name} free and open source?",
                "answer": f"{name} is published on GitHub under the {license_name} license.",
            },
            {
                "question": f"Where can I report bugs or follow updates for {name}?",
                "answer": f"Issues, releases, and changelog history are maintained at https://github.com/{slug}.",
            },
        ],
    }


def validate_breakdown(breakdown: dict) -> list[str]:
    required = [
        "tldr",
        "who_its_for",
        "problem",
        "how_it_solves",
        "strengths_and_tradeoffs",
        "vs_alternatives",
        "quick_start",
        "self_host_guide",
        "tech_stack",
        "faq",
    ]
    missing = [key for key in required if not breakdown.get(key)]
    for idx, persona in enumerate(breakdown.get("who_its_for") or []):
        if not persona.get("skip_if"):
            missing.append(f"who_its_for[{idx}].skip_if")
    return missing


def build_llm_enrichment_prompt(repo: dict) -> str:
    return (
        "Generate a concise, factual JSON breakdown matching Githunt's RepoDescription schema for:\n"
        f"Repository: {repo.get('repo')}\n"
        f"Description: {repo.get('description')}\n"
        f"Language: {repo.get('language')} | License: {repo.get('license')}\n"
        f"Topics: {', '.join(repo.get('topics') or [])}\n"
        "Include: tldr, who_its_for (with skip_if), problem, how_it_solves, "
        "strengths_and_tradeoffs, vs_alternatives, quick_start, self_host_guide (01-04), "
        "tech_stack, and faq (4-6 Q&A items). Avoid hype and cite only verified details."
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Seed curated OpenClaw breakdown and enrich/validate public/data/repos.json."
    )
    parser.add_argument("--seed-openclaw", action="store_true", help="Seed canonical OpenClaw entry into repos.json.")
    parser.add_argument("--slug", type=str, default=None, help="Enrich a single repository (owner/repo).")
    parser.add_argument("--all", action="store_true", help="Backfill template breakdowns for all repos lacking one.")
    parser.add_argument("--validate", action="store_true", help="Validate existing curated breakdowns.")
    parser.add_argument("--prompt", type=str, default=None, help="Print AI enrichment prompt for owner/repo.")
    args = parser.parse_args()

    if not REPOS_PATH.exists():
        print(f"Error: {REPOS_PATH} not found", file=sys.stderr)
        sys.exit(1)

    repos = json.loads(REPOS_PATH.read_text(encoding="utf-8"))
    if not isinstance(repos, list):
        print("Error: repos.json must contain a list", file=sys.stderr)
        sys.exit(1)

    if args.prompt:
        target = next((r for r in repos if r.get("repo", "").lower() == args.prompt.lower()), None)
        if not target:
            print(f"Repository {args.prompt} not found", file=sys.stderr)
            sys.exit(1)
        print(build_llm_enrichment_prompt(target))
        return

    if args.validate:
        errors_found = 0
        for r in repos:
            if r.get("breakdown"):
                errs = validate_breakdown(r["breakdown"])
                if errs:
                    errors_found += 1
                    print(f"Invalid breakdown on {r.get('repo')}: {errs}")
        print(f"Validated breakdowns across {len(repos)} repos ({errors_found} invalid).")
        if errors_found:
            sys.exit(1)
        return

    changed = False
    today_iso = datetime.now(timezone.utc).date().isoformat()

    if args.seed_openclaw or (not args.slug and not args.all):
        idx = next(
            (i for i, r in enumerate(repos) if r.get("repo", "").lower() == "openclaw/openclaw"),
            None,
        )
        if idx is not None:
            entry = repos[idx]
            entry["alternativeTo"] = OPENCLAW_ALTERNATIVES
            entry["lastVerified"] = entry.get("lastVerified") or today_iso
            entry["breakdown"] = OPENCLAW_BREAKDOWN
            changed = True
            print("Seeded curated breakdown for existing openclaw/openclaw record.")

    if args.slug:
        target_lower = args.slug.lower()
        target = next((r for r in repos if r.get("repo", "").lower() == target_lower), None)
        if not target:
            print(f"Repository {args.slug} not found", file=sys.stderr)
            sys.exit(1)
        target["breakdown"] = (
            OPENCLAW_BREAKDOWN
            if target_lower == "openclaw/openclaw"
            else generate_template_breakdown(target)
        )
        target["lastVerified"] = target.get("lastVerified") or today_iso
        changed = True
        print(f"Enriched {target['repo']}.")

    if args.all:
        count = 0
        for r in repos:
            if not r.get("breakdown"):
                r["breakdown"] = generate_template_breakdown(r)
                r["lastVerified"] = r.get("lastVerified") or today_iso
                count += 1
        changed = count > 0
        print(f"Backfilled {count} repositories with template breakdowns.")

    if changed:
        REPOS_PATH.write_text(
            json.dumps(repos, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        print(f"Wrote updated catalog to {REPOS_PATH}")


if __name__ == "__main__":
    main()
