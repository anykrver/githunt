# Githunt

Githunt is a directory of open-source GitHub repositories ranked by daily star momentum, with filtering by category, platform, license, and SaaS alternatives.

Live site: [githunt.tech](https://www.githunt.tech)

## Stack

- **Web app:** Next.js 16 (App Router, `cacheComponents`, `partialPrefetching`), React 19, Tailwind CSS 4
- **Data pipeline:** Python 3.11 + `requests`, scheduled daily via GitHub Actions
- **Content rendering:** `react-markdown`, `remark-gfm`, `rehype-raw`
- **Tests:** Node.js built-in test runner (`tests/*.test.mjs`)

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Main repository directory with search, tabs, sorting, and facet filters |
| `/trending` | Momentum-ranked listing |
| `/areas` | Overview of all repository areas |
| `/area/[slug]` | Repositories filtered to a single area |
| `/alternatives` | Directory of proprietary products with open-source replacements |
| `/alternatives/[product]` | Open-source alternatives for a specific product |
| `/repo/[owner]/[name]` | Repository detail view with README summary, structured breakdown, and peers |
| `/how` | In-app methodology overview |
| `/api/sync` | On-demand upstream sync endpoint (writes `public/data/repos.json` when the filesystem is writable; otherwise returns the ranked payload with `persisted: false`) |
| `/rss.xml` | RSS 2.0 feed of the top 50 repositories |

## Data Pipeline & Ranking

Repository metadata starts from the [boffti/starwire](https://github.com/boffti/starwire) catalog (`data/repos.json`). Every day at `02:00 UTC`, [`.github/workflows/daily-sync.yml`](.github/workflows/daily-sync.yml) runs `scripts/sync_repos.py`, which:

1. Downloads the upstream Starwire catalog and merges it with existing records in `public/data/repos.json` (preserving curated fields such as `breakdown`, `alternativeTo`, and `lastVerified`).
2. Batch-queries GitHub's GraphQL API (50 repos per request) for current `stars`, `forks`, `createdAt`, and `pushedAt` when `GITHUB_TOKEN` or `GH_TOKEN` is set.
3. Updates a 14-day rolling snapshot table in `data/star_history.json`.
4. Computes `stars_today`, `stars_week`, and the momentum score, then assigns `rank`, `prev_rank`, and `rank_delta`.
5. Commits updated `public/data/repos.json` and `data/star_history.json` back to `main` if anything changed.

### Momentum score

```text
trending_score = (stars_today * 3 + stars_week) / sqrt(stars + 100)
```

For repositories under 30 days old with `stars_week == 0`, the sync script estimates `stars_today` and `stars_week` from average daily stars (`stars / max(age_days, 1)`). `lib/repos.js` also exposes the weekly heat metric `starsThisWeek / sqrt(stars + 100)`.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

```bash
npm run build                    # Production build
npm run start                    # Run built app
npm run lint                     # ESLint (eslint-config-next/core-web-vitals)
node --test tests/*.test.mjs     # Unit tests
```

## Data Scripts

Both scripts live in `scripts/` and require Python 3.11+ (`pip install requests` for `sync_repos.py`).

### `scripts/sync_repos.py`

Refreshes GitHub stats, updates `data/star_history.json`, and re-ranks `public/data/repos.json`.

```bash
# Full sync with live GitHub GraphQL stats
GITHUB_TOKEN=your_token python scripts/sync_repos.py

# Limit live GraphQL lookups to the first N repos
GITHUB_TOKEN=your_token python scripts/sync_repos.py --limit 200

# Skip upstream download and recompute scores from local repos.json
python scripts/sync_repos.py --local-only
```

### `scripts/enrich_repos.py`

Manages structured repository breakdowns stored inside `public/data/repos.json`.

```bash
python scripts/enrich_repos.py --validate              # Validate existing breakdowns
python scripts/enrich_repos.py --seed-openclaw         # Seed the curated openclaw/openclaw entry
python scripts/enrich_repos.py --slug owner/repo       # Generate a template breakdown for one repo
python scripts/enrich_repos.py --all                   # Backfill repos missing a breakdown
python scripts/enrich_repos.py --prompt owner/repo     # Print an enrichment prompt for one repo
```

## Project Structure

```text
app/              App Router pages, API routes, RSS feed, global styles
components/       UI components, modals, directory views, repo detail sections
data/             Rolling 14-day star snapshot history (star_history.json)
lib/              Catalog engine, ranking helpers, URL state, breakdown schema, README TL;DR parser
public/data/      Ranked catalog served statically to the app (repos.json)
scripts/          Python sync and enrichment utilities
tests/            Node unit tests for catalog engine, README TL;DR, and breakdown schema
.github/          Daily GitHub Actions sync workflow
```
