# Githunt Design System (`design.md`)

Githunt is a fast, high-signal directory of trending open-source GitHub repositories and SaaS alternatives. The visual language favors a quiet, hairline-bordered neutral canvas with disciplined **emerald/forest green** accents, dense tabular metadata, crisp geometric typography, and first-class light and dark modes.

---

## 1. Design Principles

- **Signal over decoration:** Neutral surfaces and crisp `1px` borders carry hierarchy instead of heavy drop shadows or saturated gradients.
- **Green means momentum & action:** Forest green (`#15803d` light / `emerald-400`–`500` dark) is reserved for primary actions, active navigation/filter states, `#1` hero framing, positive rank movement, and star growth.
- **Scannable data density:** Stars, rank deltas, counts, dates, and code use `Geist Mono` with `tabular-nums` so numbers align cleanly across rows and tables.
- **Keyboard-first & accessible:** Global search shortcuts (`⌘K` / `Ctrl K`, `/`), `Escape`-to-close overlays, roving tab focus, `aria-live` status updates, and visible emerald focus rings are built into shared primitives.
- **Dual-theme parity:** Every surface, border, text color, alert, and radial tint has a tuned light and dark counterpart using `html.dark`.

---

## 2. Color System

Theme switching uses Tailwind CSS v4's class-based dark variant:

```css
@custom-variant dark (&:where(.dark, .dark *));
```

Core CSS variables are defined in [`app/globals.css`](app/globals.css), while most components apply explicit Tailwind arbitrary hex classes for consistent contrast.

### 2.1 Neutrals & Surfaces

| Role | Light | Dark (`html.dark`) | Usage |
| --- | --- | --- | --- |
| App canvas (`--background`) | `#f4f5f6` | `#0f1112` | Page background, recessed inputs, chip fills, code blocks |
| Elevated surface / card | `#ffffff` | `#17191b` | Cards, sticky header (`95%` opacity + blur), modals, drawer |
| Subtle hover / row highlight | `#f9fafb` | `#1c1f23` / `#1f2226` | Card hover (`.surface-card`), table headers, row hover |
| Soft surface hover | `#eaeced` | `#1f2226` | Discovery alternative tiles hover |
| Default border | `#e5e7eb` | `#26292e` | Cards, dividers, header, drawer, inputs, pills |
| Strong hover border | `#d1d5db` | `#374151` | Interactive card/input hover state |
| Primary text (`--foreground`) | `#111827` | `#f3f4f6` | Headings, repo names, primary metrics, active labels |
| Secondary body text | `#374151` / `#4b5563` | `#d1d5db` / `#9ca3af` | Summaries, prose, ghost buttons, subtitles |
| Muted text / metadata | `#6b7280` | `#9ca3af` | Owners, timestamps, counts, placeholders, `kbd` hints |
| Subtle / unchanged glyph | `#9ca3af` | `#6b7280` | Unchanged rank dash (`—`), bullet separators |
| Footer wordmark tint | `#dcdfe4` | `#1f2328` | Giant bottom decorative wordmark (masked fade) |
| Overlay scrim | `bg-black/40`–`45` + `backdrop-blur-[1px]` | Same | Drawer and modal backdrops |

### 2.2 Brand & Interactive Accent (Green)

| Token | Light | Dark | Usage |
| --- | --- | --- | --- |
| Primary fill | `#15803d` | `emerald-500` (`#10b981`) with `#09120c` text | Primary CTA buttons, `#1` rank badge, active filter count badge |
| Primary hover | `#166534` | `emerald-400` (`#34d399`) | Hover state on primary CTA |
| Accent text / links | `#15803d` | `emerald-400` (`#34d399`) | Active tab/nav icons, `+stars` momentum, links, section eyebrow labels |
| Active soft background | `#eef7f1` | `#18281f` | Active secondary/ghost buttons, positive rank delta badge, icon wells |
| Active soft hover | `#e2f2e7` | `#1f3327` | Hover on active tinted buttons |
| Active soft border | `#15803d/40` | `emerald-700` | Active button/chip border, input focus border (`#15803d/50`–`60`) |
| Hero #1 card surface | `#f4fbf6` | `#141a17` | Highlighted `#1` repository card (`HeroRepoCard`) |
| Hero #1 card border | `#ccebd6` (hover `#a7dfc0`) | `#233329` (hover `#2f4738`) | Hero card outline and internal footer divider |
| Logo mark accent | `#16A34A` | `#22C55E` | `GithuntMark` 45° NE discovery arrow, commit node, and `"hunt"` wordmark |
| Text selection | `rgba(21, 128, 61, 0.2)` | Same | Global `::selection` highlight |
| Focus ring | `#15803d/30` (buttons), `#15803d/40` (cards/code), `#15803d/20` (inputs) | Same | `focus-visible` outlines |

### 2.3 Semantic & Status Colors

| Meaning | Light | Dark | Usage |
| --- | --- | --- | --- |
| Star glyph | `#ca8a04` | `#ca8a04` | Filled `StarIcon` next to star counts |
| New badge / recent activity | `amber-50` bg, `amber-200` border, `amber-800` text; dot `amber-500` | `amber-950/60` bg, `amber-900/60` border, `amber-300` text | `"new"` repo badge, OAuth notice banner, pushes 30–365d old |
| Active push dot (< 30d) | `#15803d` | `emerald-500` | Repository freshness indicator |
| Stale / unknown dot (> 365d) | `gray-400` | `zinc-500` | Older or unknown `pushedAt` |
| Rank drop / error | `rose-50` bg, `rose-300` border, `rose-700` text | `rose-950/40`–`50` bg, `rose-900` border, `rose-300`–`400` text | Negative `RankDeltaBadge`, fetch error boxes, form validation |

### 2.4 GitHub-Style Markdown Alerts (`MarkdownRenderer.jsx`)

| Alert | Light Accent / BG / Text | Dark Accent / BG / Text |
| --- | --- | --- |
| `NOTE` | `#2563eb` / `#eff6ff/70` / `#1e3a8a` | `blue-400` / `blue-950/30` / `blue-100` |
| `TIP` | `#15803d` / `#eef7f1/80` / `#14532d` | `emerald-400` / `emerald-950/30` / `emerald-100` |
| `IMPORTANT` | `#7c3aed` / `#f5f3ff/80` / `#4c1d95` | `violet-400` / `violet-950/30` / `violet-100` |
| `WARNING` | `#d97706` / `#fffbeb` / `#78350f` | `amber-400` / `amber-950/30` / `amber-100` |
| `CAUTION` | `#dc2626` / `#fef2f2` / `#7f1d1d` | `red-400` / `red-950/30` / `red-100` |

### 2.5 Radial Surface Tints (Repo Detail Cards)

Defined in [`app/globals.css`](app/globals.css) via `.surface-tint.tint-cluster[data-tint="color"]` and `.surface-tint.tint-card[data-tint="color"]`. They blend `--tint` using `color-mix(in srgb, var(--tint) ..., transparent)` as a subtle top-left radial glow (`13%–14%` light, `16%–18%` dark) and border tint (`26%–28%` light, `30%–32%` dark; `42%`/`48%` on hover).

- **Similar tool card tints (`SIMILAR_CARD_TINTS`):** `#a086df`, `null` (neutral), `#729ad4`, `#6e96e8`, `#efb055`, `#47a8b9`.
- **Area tints (`AREA_TINT_COLORS`):**
  - `ai`: `#15803d` · `dev`: `#3178C6` · `media`: `#e1815b` · `system`: `#6366f1` · `productivity`: `#0ea5e9`
  - `security`: `#dc2626` · `infra`: `#10b981` · `web`: `#f59e0b` · `hardware`: `#d97706` · `data`: `#06b6d4`
  - `games`: `#8b5cf6` · `learning`: `#ec4899` · `science`: `#14b8a6` · `finance`: `#16a34a` · `communication`: `#3b82f6`
- **Language indicator dots:** Defined in `LANGUAGE_COLORS` inside [`lib/repos.js`](lib/repos.js) (e.g., Python `#3572A5`, TypeScript `#3178C6`, JavaScript `#eab308`, Rust `#dea584`, Go `#00ADD8`, C++ `#f34b7d`).

---

## 3. Typography

Fonts are loaded via `next/font/google` in [`app/layout.js`](app/layout.js) and mapped to Tailwind v4 theme variables in [`app/globals.css`](app/globals.css):

- **Sans (`--font-sans`):** `Geist` (`subsets: ["latin"]`), fallback `system-ui, -apple-system, sans-serif`
- **Mono (`--font-mono`):** `Geist_Mono` (`subsets: ["latin"]`)
- **Antialiasing:** Global `antialiased` class on `<html>`.

### Type Scale

| Role | Classes | Notes |
| --- | --- | --- |
| Footer decorative wordmark | `clamp(4.25rem, 21vw, 17rem)`, `font-bold`, `leading-[0.9]`, `tracking-[-0.05em]` | Bottom vertical fade via CSS `mask-image` |
| Search band headline | `text-2xl sm:text-4xl font-semibold leading-tight tracking-tight text-balance` | `AlternativesSearchBand` |
| Page / hero title | `text-xl sm:text-2xl font-semibold tracking-tight text-balance` | Homepage hero, `/trending`, `/alternatives`, `/how` |
| Hero repo name | `text-lg font-semibold tracking-tight` | `#1` `HeroRepoCard`, modal headings (`AuthModal`, `SubmitRepoModal`) |
| Card / section heading | `text-base font-semibold leading-snug tracking-[-0.01em]` | Breakdown headings, `NewsletterCard`, `SettingsModal` |
| Repo row title | `text-[15px] font-semibold tracking-tight` | Shifts to green on row hover |
| Summary / body prose | `text-sm leading-relaxed` (cards/prose) or `text-[13px] leading-snug` (rows) | Summaries clamped with `line-clamp-2` |
| UI controls / buttons / nav | `text-xs font-medium` | Standard button & input text size (`12px`) |
| Micro metadata / badges / `kbd` | `text-[11px]` or `text-[10px]` | Counts, `"new"` badge, rank deltas, keyboard hints, eyebrow labels (`uppercase tracking-[0.06em]` for `Ask AI`) |
| Code snippets | `font-mono text-xs leading-6` | Horizontal scroll container with `tabIndex={0}` |

**Numeric rule:** Always apply `tabular-nums` to star counts, deltas, tab counts, dates, table columns, and catalog totals.

### Universal Typography Classes (`app/globals.css`)

Defined inside `@layer components` so Tailwind utilities (such as hover/active text color or size overrides) continue to take precedence. Modeled on **Collections by role** ([`components/HomeCollectionsSection.jsx`](components/HomeCollectionsSection.jsx)):

| Class | Styling | Usage |
| --- | --- | --- |
| `.type-eyebrow` | `Geist Mono`, `11px`, `500`, `leading-none`, `tracking-[0.14em]`, `uppercase` | Section & card kickers (`curated stacks`, `Alternatives`, `Being discussed`, hero headline) |
| `.type-section-title` | `Geist`, `24px` / `sm:25px`, `600`, `leading-tight` | Section and subpage headings (`Collections by role`, `/trending`, `/area/[slug]`) |
| `.type-card-title` | `Geist`, `16px`, `600`, `leading-tight`, `tracking-[-0.015em]` | Card titles, repo names (`RepoRow`, `HeroRepoCard`), sidebar card headings |
| `.type-card-body` | `Geist`, `14px`, `leading-normal`, `#4b5563` / dark `#9ca3af` | Card descriptions and repo summaries |
| `.type-meta` | `Geist Mono`, `12px`, `leading-none`, `tabular-nums`, `#6b7280` / dark `#9ca3af` | Metadata rows, stars, owners, fact lists, catalog counts |
| `.type-meta-sm` | `Geist Mono`, `11px`, `leading-none`, `tabular-nums`, `#6b7280` / dark `#9ca3af` | Secondary owners, topic chips, compact badges and discussion source lines |

---

## 4. Layout, Containers & Breakpoints

- **Header:** Sticky top bar (`sticky top-0 z-30 h-14`), `1px` bottom border, `bg-[#ffffff]/95` / `dark:bg-[#17191b]/95` with `backdrop-blur-sm`.
- **Container widths:**
  - Primary shell (`Navbar`, `DirectoryView`, `AlternativesDirectory`, `AlternativeDetailView`, `AlternativesSearchBand`): `max-w-[1160px] mx-auto px-4` (`px-3 sm:px-4` in header).
  - Footer wordmark: `max-w-[1264px] mx-auto px-8 max-sm:px-4`.
  - Areas overview (`/areas`): `max-w-[920px]`.
  - Methodology page (`/how`): `max-w-[880px]`.
  - Search band inner block: `max-w-[680px] mx-auto`.
- **Directory split (`DirectoryView`):**
  - Below `xl`: Single-column feed. Discovery cards (`AlternativesDiscoveryCard`, `BeingDiscussedCard`, `CollectionDiscoveryCard`) are injected inline after chunks 0, 1, and 2 (`xl:hidden`).
  - `xl` (`1280px+`): Two-column flex layout (`gap-6 xl:flex-row xl:items-start`) with `flex-1 min-w-0` main feed and `w-[320px] shrink-0` right rail (`space-y-4`).
- **Feed rhythm:**
  - `#1` repository renders as a standalone green-tinted `HeroRepoCard`.
  - `#2+` repositories are grouped into `divide-y` bordered cards of **6 rows per chunk** (`PAGE_SIZE = 50` per load).
- **Responsive header & drawer (`sm` = `640px`):**
  - `< sm`: Newsletter, How, and Settings buttons move out of the `Navbar` into the `LeftDrawer` "More" section to keep the mobile search bar uncluttered. Shortcut `<kbd>` badge is hidden on `< sm`.
  - `sm+`: Utility icon buttons appear inline on the right of the header.
- **Horizontal scroll strips:** Quick view tabs, subarea pills, and area filter strips use `overflow-x-auto pb-1` with hidden scrollbars (`[scrollbar-width:none] [&::-webkit-scrollbar]:hidden`).
- **Homepage hero copy inset:** `pl-5 pr-5 sm:pl-[81px] sm:pr-6` visually aligns hero copy with the repo name column below (rank + avatar width).

---

## 5. Borders, Radii & Elevation

Githunt is intentionally **flat**. Structure is established through `1px` hairline borders and subtle surface stepping rather than shadows.

| Element | Radius | Border / Shadow |
| --- | --- | --- |
| Keyboard hint (`<kbd>`), tiny rank delta badge, inline pills | `rounded` (`4px`) | `border` (`<kbd>`) or tinted fill (delta badge) |
| Status/topic/new/picked chips, `#1` rank square | `rounded-md` (`6px`) | `1px` border on `#f4f5f6` / `#0f1112` (or semantic tint) |
| Buttons, inputs, selects, avatars, code cards, icon wells | `rounded-lg` (`8px`) | `1px` border (controls/code/avatars), no shadow |
| Cards, hero card, grouped row lists, search band box, dropdown menus, primary modals | `rounded-xl` (`12px`) | `1px` border; `shadow-lg` on dropdown/share menus, `shadow-xl` on modals |
| Filter drawer panel & `SettingsModal` | `rounded-2xl` (`16px`) | `1px` border (`shadow-xl` on `SettingsModal`) |
| Activity dots, language dots, stacked alternative avatars | `rounded-full` | `ring-1 ring-white dark:ring-[#17191b]` when overlapping |

*(Note: `SettingsModal` and `FiltersPanel` use `rounded-2xl`, while `AuthModal`, `NewsletterModal`, and `SubmitRepoModal` use `rounded-xl`. Prefer `rounded-xl` for new cards and modals to keep consistency.)*

**Z-index layers:**
- `z-10`: Marquee scroll arrows
- `z-30`: Sticky `Navbar`, sort popover, `ShareMenu` dropdown
- `z-50`: `LeftDrawer`, all modals (`SettingsModal`, `NewsletterModal`, `AuthModal`, `SubmitRepoModal`)

---

## 6. Iconography & Identity

- **UI icons ([`components/Icons.jsx`](components/Icons.jsx)):** Custom inline SVG set wrapped by `IconSvg`:
  - `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `strokeWidth="1.5"`, `strokeLinecap="round"`, `strokeLinejoin="round"`, `aria-hidden="true"`, `shrink-0`.
  - Typical sizes: `10px` (rank arrows), `12px`–`14px` (inline metadata/chips/modal close), `15px`–`16px` (controls/nav/drawer), `18px` (large search band icon / modal icon well).
- **Brand mark ([`components/GithuntLogo.jsx`](components/GithuntLogo.jsx) & [`app/icon.svg`](app/icon.svg)):**
  - **Beacon-G mark** on a `64 × 64` geometric grid: bold 270° `G` ring (`#0B0F0E` / `#FFFFFF`), centered commit node, and 45° NE discovery arrow (`#16A34A` / `#22C55E`).
  - Wordmark reads **Git** (primary ink `#0B0F0E` / `#FFFFFF`) **hunt** (`#16A34A` / `#22C55E`), `16px font-semibold tracking-tight`. Optional drawer tagline: `Discover · Explore · Build` (`10px`, `#4B5563` / `#9CA3AF` with green dot separators).
- **Owner avatars ([`components/OwnerAvatar.jsx`](components/OwnerAvatar.jsx)):**
  - Rounded square (`rounded-lg`, border `#e5e7eb`/`#26292e`) with automatic fallback chain: GitHub numeric `ownerId` → `github.com/<owner>.png?size=96` → 2-letter uppercase monospace initials.
  - Discrete size steps: `20px` (marquee/stacked), `28px` (Being discussed), `32px` (collection stack), `36px` (comparison table), `40px` (`RepoRow`), `48px` (`HeroRepoCard`), `56px`, `72px+` (detail header).
  - Uses `loading="lazy"`, `decoding="async"`, `referrerPolicy="no-referrer"`, and handles pre-hydration image failures.

---

## 7. Core Components

### 7.1 `Button` / `buttonClass` ([`components/Button.jsx`](components/Button.jsx))
All interactive buttons and button-styled links share `h-9`, `rounded-lg`, `text-xs font-medium`, `whitespace-nowrap`, `shrink-0`, and `focus-visible:ring-2 focus-visible:ring-[#15803d]/30`.

- **Sizes:** Standard (`gap-1.5 px-3.5`) or `icon` (`w-9`).
- **Alignment:** `center` (default), `between` (drawer/sort rows), `start` (menus).
- **Variants:**
  - `primary` — solid green CTA (`#15803d` / `emerald-500`)
  - `secondary` — bordered white/charcoal button
  - `secondary-active` (`active={true}`) — green-tinted bordered state (tabs, active chips, saved bookmark)
  - `ghost` — transparent hover button (drawer items, menu rows, Reset)
  - `ghost-active` (`active={true}`) — soft green fill (selected radio option, active nav item, copied state)

### 7.2 Navigation Shell
- **`Navbar`:** Menu button + `GithuntLogo` (left), fluid search input with `⌘K` / `Ctrl K` hint (center, `sm:max-w-lg`), utility icon buttons + theme toggle (right).
- **`LeftDrawer`:** Slide-over left drawer (`max-w-[280px]`, `overflow-y-auto`, locks `body` scroll). Contains Browse modes (with monospace counts), dynamic section (`Areas` with nested subareas, `Forms`, or `Works with` per Settings), and mobile-only `More` utilities.

### 7.3 Discovery & Feed Cards
- **`HeroRepoCard`:** `#1` ranked card on `#f4fbf6` / `#141a17` tint with `#1` square badge, `RankDeltaBadge`, dynamic headline, optional `"picked N×"` / `"new"` pills, bookmark & GitHub icon actions, `48px` avatar, 2-line summary, form/platform + topic chips (max 5), metrics row, and `"Read more"` primary button separated by a top hairline divider.
- **`RepoRow`:** Dense horizontal row inside a 6-row chunk card. Left column holds right-aligned rank (`w-11`) + `RankDeltaBadge` + `40px` avatar. Right holds title + owner + `"new"` badge, `"picked N×"` + bookmark + GitHub actions, 2-line summary, metadata row (stars, language dot, growth, push status dot + relative time), and topic chips (max 4, click to search).
- **`RankDeltaBadge`:** Monospace `10px` pill — green up arrow for positive, rose down arrow for negative, muted `—` for zero.
- **`DiscoveryCards`:**
  - `AlternativesDiscoveryCard`: 2-column grid of 8 featured commercial products with up to 3 overlapping `20px` rounded-full repo avatars.
  - `BeingDiscussedCard`: Up to 4 repos with recent HN/Reddit mention links (`HackerNewsIcon` / `RedditIcon`).
  - `CollectionDiscoveryCard`: High-signal stack preview of `32px` avatars + `+N` overflow badge; optionally followed by the `boffti/starwire` attribution card.

### 7.4 Filters, Sorting & Search Band
- **`FiltersPanel`:** Collapsible 2-column (`sm:grid-cols-2`) grid of native `<select>` controls (`h-9`, recessed background) for Subarea (when area active), Form, Platform, Works with, Theme, License, Setup, and Language.
- **Sort Radio Sheet:** Popover (`w-56`) with `role="radiogroup"` options and custom circular green radio indicators.
- **`AlternativesSearchBand`:** Persistent pre-footer band (`border-t`, `pt-16 pb-10`) featuring a centered `h-14 sm:h-16` search bar (`/` shortcut) and an infinite horizontal marquee of `Product → Repo` swap buttons with edge fade masks and desktop left/right scroll buttons.
- **`FooterWordmark`:** Non-interactive (`pointer-events-none aria-hidden="true"`) oversized `"Githunt"` display mark beneath the search band.

### 7.5 Repository Detail & Editorial Components
- **`RepoBreakdownSection`:** Overview icon rows (`Audience`, `Problem`, `Solution`, `Differentiators`), keyboard-accessible `QuickStartTabs`, tech stack groups, and FAQ accordion. Headings carry hover/focus-revealed `#` anchor links (`scroll-mt-28`).
- **`CodeSnippetCard`:** Recessed code box with header bar (language label + live-region Copy button) and horizontally scrollable `pre > code`.
- **`MarkdownRenderer`:** Renders GitHub-flavored Markdown + safe allowlisted raw HTML, with `scroll-mt-24` headings, GitHub alerts, and `.readme.long` truncation (`max-height: 300px`) fading into the card surface (`#ffffff` / `#17191b`).
- **`AskAiBar`:** Horizontal `Ask AI` micro-bar (`uppercase tracking-[0.06em]`) linking to ChatGPT (`#10a37f`), Claude (`#d97757`), Perplexity (`#20808d`), and Grok with pre-filled canonical prompts.
- **`ShareMenu`:** Popover menu with copy link feedback, X, Reddit, Hacker News, LinkedIn (`#0A66C2`), email, and conditional Web Share API trigger.
- **`NewsletterForm` / `NewsletterCard`:** Supports `inline` (modal) and `stacked` (detail sidebar card) layouts with `role="status"` confirmation and `localStorage` persistence.

### 7.6 Modals
All modals share a centered `max-w-md` card over `bg-black/45 backdrop-blur-[1px]`, `Escape` dismissal, backdrop click-to-close, `role="dialog" aria-modal="true"`, `aria-labelledby`, and an optional `36×36` green-tinted icon well (`bg-[#eef7f1] text-[#15803d]`).
- `SettingsModal` — sidebar section selector, default sort, 3-way theme segmented control (`System`/`Light`/`Dark`), and visibility checkboxes.
- `NewsletterModal` — inline email subscription form + past issues & RSS links.
- `AuthModal` — GitHub sign-in CTA, amber OAuth status notice, email fallback.
- `SubmitRepoModal` — validated GitHub URL/slug form saving drafts to `localStorage` and offering a pre-filled `boffti/starwire` issue link.

---

## 8. Motion & Transitions

- **State transitions:** `transition-colors` (default `150ms`), and `.surface-card` transitions `border-color`, `background-color`, and `box-shadow` at `150ms ease`.
- **Marquee:** `.githunt-marquee-track` runs `githunt-marquee 65s linear infinite` (`translate3d(0,0,0)` → `translate3d(-50%,0,0)`). Pauses on `:hover` and `:focus-within`. Edge fade uses a `56px` linear gradient CSS `mask-image`.
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` disables the marquee animation (`animation: none`).
- **Loading skeletons:** Simple flat shape placeholders matching final heights (`h-48` hero, `6` rows), with `animate-pulse` on count shimmers.

---

## 9. Accessibility & Keyboard Patterns

- **Global shortcuts:** `⌘K` / `Ctrl K` (platform-aware via `useSyncExternalStore`) or `/` focuses header search (`/` also focuses the search band outside editable elements).
- **Dismissal:** `Escape` closes `LeftDrawer`, all modals, sort sheet, and `ShareMenu`.
- **ARIA semantics:**
  - `role="tablist"` / `role="tab"` / `role="tabpanel"` with `ArrowLeft`, `ArrowRight`, `Home`, `End` navigation in `QuickStartTabs`.
  - `role="radiogroup"` / `role="radio"` / `aria-checked` in sort dropdown.
  - `aria-pressed` on bookmark buttons; `aria-expanded` / `aria-haspopup` on disclosures and menus.
  - `role="status"` + `aria-live="polite"` for clipboard copy confirmation and newsletter subscription.
  - Scrollable code blocks carry `tabIndex={0}` and descriptive `aria-label`s.
- **Automated audit:** [`tests/a11y/auditBreakdown.mjs`](tests/a11y/auditBreakdown.mjs) runs `axe-core` in headless Chrome/Edge against the repo detail route.

---

## 10. Client Persistence & Theme Keys

Managed in [`components/RepoProvider.jsx`](components/RepoProvider.jsx) and modal components:

| Storage Key | Purpose |
| --- | --- |
| `githunt:theme:v1` | `"system"`, `"light"`, or `"dark"` (toggles `html.dark`) |
| `githunt:settings:v1` | `sidebarShows`, `hideAi`, `defaultSort`, `showTopics`, `showStarsGained`, `showPicksCount`, `showGithubListCard`, `showDiscoveryCards` |
| `githunt:saved:v1` | Bookmarked repositories map |
| `githunt:newsletter_email` | Subscribed digest email |
| `githunt:submitted_repos:v1` | Draft repo submissions |

---

## 11. Do's & Don'ts

- **Do** reuse `Button` / `buttonClass`, `OwnerAvatar`, `RankDeltaBadge`, and `IconSvg` instead of duplicating button/icon styles.
- **Do** pair every light hex class with its `dark:` counterpart and check contrast in both themes.
- **Do** use `font-mono tabular-nums` for counts, ranks, deltas, dates, and code.
- **Do** group dense lists with `divide-y` inside a single `rounded-xl` bordered card rather than giving every row its own outer box.
- **Do** respect `prefers-reduced-motion` for any continuous animation.
- **Don't** introduce heavy shadows, saturated background gradients, or extra brand hues outside the green accent and restrained semantic badges.
- **Don't** let interactive elements inside clickable cards (`HeroRepoCard`, `RepoRow`) bubble clicks/keys without `stopPropagation()`.
- **Don't** drop `focus-visible` outlines without replacing them with an accessible emerald focus ring.

---

## 12. Key Reference Files

- Tokens, dark mode, marquee, surface tints, README fade: [`app/globals.css`](app/globals.css)
- Fonts & root layout shell: [`app/layout.js`](app/layout.js)
- Button primitive: [`components/Button.jsx`](components/Button.jsx)
- Header & drawer: [`components/Navbar.jsx`](components/Navbar.jsx), [`components/LeftDrawer.jsx`](components/LeftDrawer.jsx)
- Feed cards: [`components/DirectoryView.jsx`](components/DirectoryView.jsx), [`components/HeroRepoCard.jsx`](components/HeroRepoCard.jsx), [`components/RepoRow.jsx`](components/RepoRow.jsx), [`components/DiscoveryCards.jsx`](components/DiscoveryCards.jsx)
- Identity & icons: [`components/GithuntLogo.jsx`](components/GithuntLogo.jsx), [`components/OwnerAvatar.jsx`](components/OwnerAvatar.jsx), [`components/Icons.jsx`](components/Icons.jsx), [`app/icon.svg`](app/icon.svg)
- Detail editorial & Markdown: [`components/repo/RepoDetailView.jsx`](components/repo/RepoDetailView.jsx), [`components/repo/RepoBreakdownSection.jsx`](components/repo/RepoBreakdownSection.jsx), [`components/repo/CodeSnippetCard.jsx`](components/repo/CodeSnippetCard.jsx), [`components/MarkdownRenderer.jsx`](components/MarkdownRenderer.jsx)
- Pre-footer & wordmark: [`components/AlternativesSearchBand.jsx`](components/AlternativesSearchBand.jsx), [`components/FooterWordmark.jsx`](components/FooterWordmark.jsx)
- Language colors, activity status & helpers: [`lib/repos.js`](lib/repos.js)
