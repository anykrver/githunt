import { fetchWithRetry } from "./httpRetry.js";

export const BANNED_TEMPLATE_PATTERNS = [
  /closed\s+saas\s+tools/i,
  /packaged\s+as\b/i,
  /combines\s+[\d,]+\s+(?:github\s+)?stars/i,
  /fragile\s+one-off\s+scripts/i,
  /without\s+source\s+visibility/i,
  /open[- ]source\s+implementation\s+written\s+in/i,
  /vendor\s+lock-in/i,
  /direct\s+replacement\s+for.*integrates\s+cleanly/i,
];

const MANIFEST_FILES = [
  "Makefile",
  "CMakeLists.txt",
  "package.json",
  "Cargo.toml",
  "pyproject.toml",
  "requirements.txt",
  "Dockerfile",
  "docker-compose.yml",
  "docker-compose.yaml",
  "compose.yml",
  "compose.yaml",
  "go.mod",
];

const WORKFLOW_FALLBACK_FILES = ["ci.yml", "ci.yaml", "build.yml", "test.yml"];
const SIGNALS_CACHE_MAX = 500;
const SIGNALS_CACHE_TTL_MS = 60 * 60 * 1000;
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 15 * 60 * 1000;
const MAX_RATE_LIMIT_COOLDOWN_MS = 60 * 60 * 1000;
const DEFAULT_USER_AGENT = "githunt-app/1.0";
const signalsCache = new Map();
const inFlightSignals = new Map();
let githubApiCooldownUntilMs = 0;

function recordGithubRateLimit(err, nowMs = Date.now()) {
  if (!err?.rateLimited) return;
  const fallbackUntil = nowMs + DEFAULT_RATE_LIMIT_COOLDOWN_MS;
  const rawUntil =
    typeof err.rateLimitResetMs === "number" && Number.isFinite(err.rateLimitResetMs)
      ? err.rateLimitResetMs
      : fallbackUntil;
  const boundedUntil = Math.min(
    Math.max(rawUntil, nowMs + 1000),
    nowMs + MAX_RATE_LIMIT_COOLDOWN_MS
  );
  githubApiCooldownUntilMs = Math.max(githubApiCooldownUntilMs, boundedUntil);
}

/**
 * Reset the in-memory GitHub REST API rate-limit cooldown (primarily for tests).
 */
export function resetGithubApiCooldown() {
  githubApiCooldownUntilMs = 0;
}

function getCachedSignals(key) {
  const entry = signalsCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > SIGNALS_CACHE_TTL_MS) {
    signalsCache.delete(key);
    return null;
  }
  // Refresh insertion order for simple LRU eviction.
  signalsCache.delete(key);
  signalsCache.set(key, entry);
  return entry.value;
}

function setCachedSignals(key, value) {
  if (signalsCache.size >= SIGNALS_CACHE_MAX) {
    const oldestKey = signalsCache.keys().next().value;
    if (oldestKey !== undefined) signalsCache.delete(oldestKey);
  }
  signalsCache.set(key, { value, cachedAt: Date.now() });
}

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for", "of",
  "with", "by", "from", "as", "is", "are", "was", "were", "be", "been", "it",
  "its", "that", "this", "these", "those", "your", "you", "can", "will", "not",
  "have", "has", "also", "into", "more", "than", "when", "what", "which", "all",
  "any", "our", "their", "they", "them", "its", "run", "use", "using",
]);

function normalizeText(value) {
  return String(value || "")
    .replace(/\r\n?/g, "\n")
    .replace(/\s+/g, " ")
    .trim();
}

function stripInlineMarkdown(text) {
  return String(text || "")
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function ensurePeriod(text) {
  const clean = normalizeText(text).replace(/[:;]+$/, "").trim();
  if (!clean) return "";
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

function formatDockerImage(rawImage) {
  return String(rawImage || "")
    .replace(/@sha256:[a-f0-9]+/gi, "")
    .trim();
}

function firstSentence(text, maxLen = 220) {
  const clean = normalizeText(text).replace(/^\d+[.)]\s+/, "");
  if (!clean) return "";
  const match = clean.match(/^(.{18,}?[.!?])(?:\s|$)/);
  const chosen = match ? match[1].trim() : clean;
  if (chosen.length <= maxLen) return ensurePeriod(chosen);
  const slice = chosen.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const trimmed = (lastSpace > 40 ? slice.slice(0, lastSpace) : slice).replace(
    /[\s,;:\-–—.]+$/,
    ""
  );
  return `${trimmed}…`;
}

function dedupeStrings(items, limit = 16) {
  const seen = new Set();
  const out = [];
  for (const raw of items || []) {
    const clean = String(raw || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= limit) break;
  }
  return out;
}

function tokenSet(text) {
  return new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
  );
}

export function isSimilarText(a, b, threshold = 0.65) {
  const setA = tokenSet(a);
  const setB = tokenSet(b);
  if (setA.size === 0 || setB.size === 0) return false;
  let overlap = 0;
  for (const t of setA) {
    if (setB.has(t)) overlap += 1;
  }
  return overlap / Math.min(setA.size, setB.size) >= threshold;
}

export function containsBannedTemplate(text) {
  const value = String(text || "");
  return BANNED_TEMPLATE_PATTERNS.some((pattern) => pattern.test(value));
}

function safeJsonParse(text) {
  if (!text || typeof text !== "string") return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isNonEnglishHeading(heading) {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(heading || "");
}

function isMostlyNonLatin(text) {
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return text.length > 16 && latin < 8;
}

/**
 * Parse a Markdown README into structured sections preserving headings,
 * paragraphs, bullets, tables, alerts, and fenced code blocks.
 */
export function parseReadmeSections(markdown) {
  const raw = String(markdown || "").replace(/\r\n?/g, "\n");
  if (!raw.trim()) {
    return {
      sections: [],
      alerts: [],
      tables: [],
      allParagraphs: [],
      allBullets: [],
      allCodeBlocks: [],
    };
  }

  const lines = raw.split("\n");
  const rootSection = {
    level: 0,
    title: "",
    slug: "intro",
    paragraphs: [],
    bullets: [],
    tables: [],
    codeBlocks: [],
    alerts: [],
  };

  const sections = [rootSection];
  const allAlerts = [];
  const allTables = [];
  const allCodeBlocks = [];

  let current = rootSection;
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  let fenceLang = "";
  let fenceLines = [];

  let paraLines = [];
  let alertLines = [];
  let alertType = null;
  let tableLines = [];

  const flushParagraph = () => {
    if (paraLines.length === 0) return;
    const joined = paraLines.join(" ").trim();
    paraLines = [];
    if (!joined) return;
    // Skip raw HTML blocks, standalone URLs, or badge-only lines
    if (/^https?:\/\/\S+$/i.test(joined)) return;
    const cleaned = stripInlineMarkdown(joined);
    if (!cleaned || cleaned.length < 24 || isMostlyNonLatin(cleaned)) return;
    // Skip nav link lines like "Website · Get started · Guide"
    const dotCount = (cleaned.match(/[·|]/g) || []).length;
    if (dotCount >= 2 && cleaned.split(/\s+/).length < 18) return;
    current.paragraphs.push(cleaned);
  };

  const flushAlert = () => {
    if (!alertType) return;
    const text = stripInlineMarkdown(alertLines.join(" "));
    if (text) {
      const entry = { type: alertType, section: current.title, text };
      current.alerts.push(entry);
      allAlerts.push(entry);
    }
    alertType = null;
    alertLines = [];
  };

  const flushTable = () => {
    if (tableLines.length < 2) {
      tableLines = [];
      return;
    }
    const parsedRows = tableLines
      .filter((l) => !/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(l))
      .map((l) =>
        l
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => stripInlineMarkdown(cell))
      )
      .filter((row) => row.some(Boolean));
    tableLines = [];
    if (parsedRows.length >= 2) {
      const table = {
        section: current.title,
        headers: parsedRows[0],
        rows: parsedRows.slice(1),
      };
      current.tables.push(table);
      allTables.push(table);
    }
  };

  for (const line of lines) {
    if (inFence) {
      const closeRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}[ \\t]*$`);
      if (closeRe.test(line)) {
        const code = fenceLines.join("\n").trim();
        if (code && fenceLang !== "mermaid") {
          const block = {
            section: current.title,
            language: fenceLang || "bash",
            code,
          };
          current.codeBlocks.push(block);
          allCodeBlocks.push(block);
        }
        inFence = false;
        fenceChar = "";
        fenceLen = 0;
        fenceLang = "";
        fenceLines = [];
      } else {
        fenceLines.push(line);
      }
      continue;
    }

    const fenceOpen = line.match(/^ {0,3}(`{3,}|~{3,})\s*([A-Za-z0-9_+-]*)/);
    if (fenceOpen) {
      flushParagraph();
      flushAlert();
      flushTable();
      inFence = true;
      fenceChar = fenceOpen[1][0];
      fenceLen = fenceOpen[1].length;
      fenceLang = (fenceOpen[2] || "").toLowerCase();
      fenceLines = [];
      continue;
    }

    const headingMatch = line.match(/^ {0,3}(#{1,4})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      flushParagraph();
      flushAlert();
      flushTable();
      const title = stripInlineMarkdown(headingMatch[2]);
      if (isNonEnglishHeading(title)) {
        current = {
          level: headingMatch[1].length,
          title,
          slug: "i18n-skip",
          paragraphs: [],
          bullets: [],
          tables: [],
          codeBlocks: [],
          alerts: [],
        };
        continue;
      }
      current = {
        level: headingMatch[1].length,
        title,
        slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        paragraphs: [],
        bullets: [],
        tables: [],
        codeBlocks: [],
        alerts: [],
      };
      sections.push(current);
      continue;
    }

    const alertStart = line.match(/^ {0,3}>\s*\[!(WARNING|CAUTION|IMPORTANT|NOTE|TIP)\]\s*(.*)$/i);
    if (alertStart) {
      flushParagraph();
      flushTable();
      flushAlert();
      alertType = alertStart[1].toUpperCase();
      if (alertStart[2]) alertLines.push(alertStart[2]);
      continue;
    }

    if (alertType) {
      const bqMatch = line.match(/^ {0,3}>\s?(.*)$/);
      if (bqMatch) {
        alertLines.push(bqMatch[1]);
        continue;
      }
      flushAlert();
    }

    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushTable();
      continue;
    }

    // HTML-only block tags (e.g., <div align="center">, <img ...>, </p>)
    if (/^<\/?(?:div|p|a|img|picture|source|br|hr|center|table|thead|tbody|tr|td|th|details|summary|h[1-6]|ul|ol|li)\b[^>]*>$/i.test(trimmed)) {
      flushParagraph();
      flushTable();
      continue;
    }

    // Markdown table line
    if ((trimmed.startsWith("|") && trimmed.endsWith("|")) || (trimmed.match(/\|/g) || []).length >= 2) {
      flushParagraph();
      tableLines.push(trimmed);
      continue;
    }
    flushTable();

    // Bullet item (top-level or nested)
    const bulletMatch = line.match(/^( *)([-*+])\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      const rawBullet = bulletMatch[3].trim();
      const boldLead = rawBullet.match(/^\*\*([^*]+?)\*\*\s*(?:[:—–-]\s*|\.\s+|\s+)?(.*)$/);
      const cleaned = stripInlineMarkdown(rawBullet);
      if (cleaned && !isMostlyNonLatin(cleaned)) {
        current.bullets.push({
          title: boldLead ? stripInlineMarkdown(boldLead[1]).replace(/[.:]+$/, "") : "",
          description: boldLead ? stripInlineMarkdown(boldLead[2]) : cleaned,
          raw: cleaned,
          indent: bulletMatch[1].length,
        });
      }
      continue;
    }

    // Ignore blockquote continuation without alert
    if (/^ {0,3}>\s?/.test(line)) {
      paraLines.push(line.replace(/^ {0,3}>\s?/, "").trim());
      continue;
    }

    // Ignore HTML attribute fragments inside multi-line tags
    if (/^(?:src|alt|width|height|style|media|srcset|href|target|rel)=/i.test(trimmed)) {
      continue;
    }

    paraLines.push(trimmed);
  }

  flushParagraph();
  flushAlert();
  flushTable();

  const englishSections = sections.filter((s) => s.slug !== "i18n-skip");
  return {
    sections: englishSections,
    alerts: allAlerts,
    tables: allTables,
    allParagraphs: englishSections.flatMap((s) => s.paragraphs),
    allBullets: englishSections.flatMap((s) => s.bullets),
    allCodeBlocks,
  };
}

/**
 * Parse build manifests, CI workflows, top-level directories, and language stats
 * into structured engineering signals.
 */
export function parseManifestSignals({
  manifests = {},
  workflows = {},
  topLevel = [],
  languages = {},
} = {}) {
  const manifestNames = Object.keys(manifests || {});
  const workflowNames = Object.keys(workflows || {});
  const topNames = (topLevel || []).map((entry) =>
    typeof entry === "string" ? { name: entry, type: entry.endsWith("/") ? "dir" : "file" } : entry
  );
  const topFiles = new Set(topNames.filter((t) => t.type !== "dir").map((t) => t.name));
  const topDirs = topNames
    .filter((t) => t.type === "dir")
    .map((t) => t.name.replace(/\/$/, ""));

  const buildTooling = [];
  const targetsRuntimes = [];
  const dependencies = [];
  const prerequisites = [];
  const inferredMethods = [];
  const ciCommands = [];

  // Languages ordered by byte share from GitHub stats
  const sortedLanguages = Object.entries(languages || {})
    .filter(([, bytes]) => Number(bytes) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .map(([lang]) => lang);

  // package.json
  const pkg = safeJsonParse(manifests["package.json"]);
  if (pkg) {
    const isPnpm = topFiles.has("pnpm-lock.yaml") || topFiles.has("pnpm-workspace.yaml") || /pnpm/i.test(pkg.packageManager || "");
    const isYarn = !isPnpm && (topFiles.has("yarn.lock") || /yarn/i.test(pkg.packageManager || ""));
    const isBun = !isPnpm && !isYarn && (topFiles.has("bun.lockb") || topFiles.has("bun.lock") || /bun/i.test(pkg.packageManager || ""));
    const pm = isPnpm ? "pnpm" : isYarn ? "yarn" : isBun ? "bun" : "npm";

    buildTooling.push(pm);
    if (topFiles.has("pnpm-workspace.yaml")) buildTooling.push("pnpm workspaces");
    if (topFiles.has("tsconfig.json")) buildTooling.push("TypeScript");
    if (topFiles.has("eslint.config.cjs") || topFiles.has("eslint.config.mjs") || pkg.devDependencies?.eslint) {
      buildTooling.push("ESLint");
    }
    if (pkg.engines?.node) {
      prerequisites.push(`Node.js ${pkg.engines.node}`);
      targetsRuntimes.push(`Node.js ${pkg.engines.node}`);
    } else if (pkg.scripts) {
      targetsRuntimes.push("Node.js");
    }

    const depNames = Object.keys(pkg.dependencies || {});
    const devDepNames = Object.keys(pkg.devDependencies || {});
    dependencies.push(...depNames.slice(0, 12));
    for (const dev of devDepNames) {
      if (/^(vitest|jest|playwright|vite|webpack|esbuild|tsup|turbo|prettier|changesets)$/i.test(dev)) {
        buildTooling.push(dev);
      }
    }

    const scripts = pkg.scripts || {};
    const steps = [
      {
        title: "Install dependencies",
        description: `Install packages declared in package.json using ${pm}.`,
        language: "bash",
        command: `${pm} install`,
      },
    ];
    if (scripts.build) {
      steps.push({
        title: "Build",
        description: `Runs the build script (${scripts.build}).`,
        language: "bash",
        command: `${pm} run build`,
      });
    }
    if (scripts.dev || scripts.start) {
      const scriptName = scripts.dev ? "dev" : "start";
      steps.push({
        title: scriptName === "dev" ? "Start dev server" : "Start",
        description: `Runs the ${scriptName} script (${scripts[scriptName]}).`,
        language: "bash",
        command: `${pm} run ${scriptName}`,
      });
    }
    if (scripts.test) {
      steps.push({
        title: "Run tests",
        description: `Runs the test script (${scripts.test}).`,
        language: "bash",
        command: `${pm} test`,
      });
    }
    inferredMethods.push({
      id: "manifest-node",
      label: `${pm} (source)`,
      source: "manifest",
      sourceLabel: "Inferred from package.json",
      intro: `Commands derived from package.json scripts using ${pm}.`,
      steps,
    });
  }

  // pyproject.toml
  const pyproject = manifests["pyproject.toml"];
  if (pyproject) {
    const usesUv = topFiles.has("uv.lock") || /\buv\b/i.test(pyproject);
    const usesPoetry = /poetry/i.test(pyproject);
    const usesHatch = /hatchling/i.test(pyproject);
    const usesSetuptools = /setuptools/i.test(pyproject);

    if (usesUv) buildTooling.push("uv");
    if (usesPoetry) buildTooling.push("Poetry");
    if (usesHatch) buildTooling.push("Hatchling");
    if (usesSetuptools) buildTooling.push("setuptools");
    if (/pytest/i.test(pyproject)) buildTooling.push("pytest");
    if (/ruff/i.test(pyproject)) buildTooling.push("Ruff");
    if (/mypy/i.test(pyproject)) buildTooling.push("mypy");

    const pyReq = pyproject.match(/requires-python\s*=\s*["']([^"']+)["']/i);
    if (pyReq) {
      prerequisites.push(`Python ${pyReq[1]}`);
      targetsRuntimes.push(`Python ${pyReq[1]}`);
    } else {
      targetsRuntimes.push("Python");
    }

    const depBlock = pyproject.match(/dependencies\s*=\s*\[([\s\S]*?)\]/);
    if (depBlock) {
      const pyDeps = [...depBlock[1].matchAll(/["']([A-Za-z0-9_.-]+)/g)].map((m) => m[1]);
      dependencies.push(...pyDeps.slice(0, 12));
    }

    const scriptsBlock = pyproject.match(/\[project\.scripts\]([\s\S]*?)(?:\n\[|$)/);
    const cliBins = scriptsBlock
      ? [...scriptsBlock[1].matchAll(/^([A-Za-z0-9_.-]+)\s*=/gm)].map((m) => m[1])
      : [];

    const steps = usesUv
      ? [
          {
            title: "Sync environment",
            description: "Install dependencies from pyproject.toml and uv.lock.",
            language: "bash",
            command: "uv sync",
          },
          {
            title: cliBins.length > 0 ? `Run ${cliBins[0]}` : "Run test suite",
            description:
              cliBins.length > 0
                ? `Execute the ${cliBins[0]} entry point declared in [project.scripts].`
                : "Execute repository tests inside the synced environment.",
            language: "bash",
            command: cliBins.length > 0 ? `uv run ${cliBins[0]} --help` : "uv run pytest",
          },
        ]
      : [
          {
            title: "Install editable package",
            description: "Install dependencies declared in pyproject.toml.",
            language: "bash",
            command: "python -m pip install -e .",
          },
          {
            title: cliBins.length > 0 ? `Run ${cliBins[0]}` : "Run test suite",
            description:
              cliBins.length > 0
                ? `Execute the ${cliBins[0]} entry point declared in [project.scripts].`
                : "Run pytest against the installed package.",
            language: "bash",
            command: cliBins.length > 0 ? `${cliBins[0]} --help` : "pytest",
          },
        ];

    inferredMethods.push({
      id: "manifest-python",
      label: usesUv ? "uv (source)" : "pip (source)",
      source: "manifest",
      sourceLabel: "Inferred from pyproject.toml",
      intro: "Commands derived from pyproject.toml.",
      steps,
    });
  }

  // Cargo.toml
  const cargo = manifests["Cargo.toml"];
  if (cargo) {
    buildTooling.push("Cargo");
    const msrv = cargo.match(/rust-version\s*=\s*["']([^"']+)["']/i);
    if (msrv) {
      prerequisites.push(`Rust ${msrv[1]}+`);
      targetsRuntimes.push(`Rust ${msrv[1]}+`);
    } else {
      targetsRuntimes.push("Rust");
    }
    const depsBlock = cargo.match(/\[dependencies\]([\s\S]*?)(?:\n\[|$)/);
    if (depsBlock) {
      const rustDeps = [...depsBlock[1].matchAll(/^([A-Za-z0-9_-]+)\s*=/gm)].map((m) => m[1]);
      dependencies.push(...rustDeps.slice(0, 12));
    }
    inferredMethods.push({
      id: "manifest-cargo",
      label: "Cargo",
      source: "manifest",
      sourceLabel: "Inferred from Cargo.toml",
      intro: "Commands derived from Cargo.toml.",
      steps: [
        {
          title: "Build release binary",
          description: "Compile the crate with Cargo optimizations.",
          language: "bash",
          command: "cargo build --release",
        },
        {
          title: "Run tests",
          description: "Verify unit and integration tests.",
          language: "bash",
          command: "cargo test",
        },
      ],
    });
  }

  // Makefile
  const makefile = manifests.Makefile;
  if (makefile) {
    buildTooling.push("Make");
    if (/\bclang\b/i.test(makefile)) buildTooling.push("Clang");
    else if (/\bgcc\b/i.test(makefile)) buildTooling.push("GCC");
    const cStd = makefile.match(/-std=(c\d+|c\+\+\d+|gnu\d+)/i);
    if (cStd) targetsRuntimes.push(cStd[1].toUpperCase());

    const targets = [...makefile.matchAll(/^([a-zA-Z0-9_-]+)\s*:/gm)]
      .map((m) => m[1])
      .filter((t) => !["clean", "distclean", "phony", ".phony"].includes(t.toLowerCase()));
    const hasAll = targets.includes("all");
    const hasBuild = targets.includes("build");
    const hasTest = targets.includes("test") || targets.includes("check");
    const hasInstall = targets.includes("install");
    const primaryTarget = hasAll ? "all" : hasBuild ? "build" : targets[0] || "";

    const steps = [];
    if (primaryTarget) {
      steps.push({
        title: `Build (${primaryTarget})`,
        description: `Invoke the ${primaryTarget} target defined in Makefile.`,
        language: "bash",
        command: `make ${primaryTarget}`,
      });
    }
    if (hasTest) {
      const tName = targets.includes("test") ? "test" : "check";
      steps.push({
        title: "Run tests",
        description: `Execute the ${tName} target defined in Makefile.`,
        language: "bash",
        command: `make ${tName}`,
      });
    }
    if (hasInstall) {
      steps.push({
        title: "Install",
        description: "Install the built artifact using Makefile's install target.",
        language: "bash",
        command: "make install",
      });
    }
    if (steps.length > 0) {
      prerequisites.push("make");
      if (/\bgcc\b/i.test(makefile)) prerequisites.push("GCC");
      if (/\bclang\b/i.test(makefile)) prerequisites.push("Clang");
      inferredMethods.push({
        id: "manifest-make",
        label: "Make",
        source: "manifest",
        sourceLabel: "Inferred from Makefile",
        intro: "Build and test commands derived from Makefile targets.",
        steps,
      });
    }
  }

  // CMakeLists.txt
  const cmake = manifests["CMakeLists.txt"];
  if (cmake) {
    buildTooling.push("CMake");
    const minVer = cmake.match(/cmake_minimum_required\s*\(\s*VERSION\s+([0-9.]+)/i);
    if (minVer) prerequisites.push(`CMake ${minVer[1]}+`);
    const foundPkgs = [...cmake.matchAll(/find_package\s*\(\s*([A-Za-z0-9_]+)/gi)].map((m) => m[1]);
    dependencies.push(...foundPkgs.slice(0, 10));
    inferredMethods.push({
      id: "manifest-cmake",
      label: "CMake",
      source: "manifest",
      sourceLabel: "Inferred from CMakeLists.txt",
      intro: "Configure and build commands derived from CMakeLists.txt.",
      steps: [
        {
          title: "Configure",
          description: "Generate build files in the build directory.",
          language: "bash",
          command: "cmake -B build -DCMAKE_BUILD_TYPE=Release",
        },
        {
          title: "Build",
          description: "Compile targets from CMakeLists.txt.",
          language: "bash",
          command: "cmake --build build",
        },
      ],
    });
  }

  // go.mod
  const goMod = manifests["go.mod"];
  if (goMod) {
    const goVer = goMod.match(/^go\s+([0-9.]+)/m);
    if (goVer) {
      prerequisites.push(`Go ${goVer[1]}+`);
      targetsRuntimes.push(`Go ${goVer[1]}+`);
    }
    const reqs = [...goMod.matchAll(/^\s*([a-z0-9.-]+\/[^\s]+)\s+v[0-9]/gm)].map((m) => m[1]);
    dependencies.push(...reqs.slice(0, 10));
    inferredMethods.push({
      id: "manifest-go",
      label: "Go",
      source: "manifest",
      sourceLabel: "Inferred from go.mod",
      intro: "Commands derived from go.mod.",
      steps: [
        {
          title: "Build",
          description: "Compile packages in the module.",
          language: "bash",
          command: "go build ./...",
        },
        {
          title: "Test",
          description: "Run module tests.",
          language: "bash",
          command: "go test ./...",
        },
      ],
    });
  }

  // Dockerfile / docker-compose
  const dockerfile = manifests.Dockerfile;
  const compose =
    manifests["docker-compose.yml"] ||
    manifests["docker-compose.yaml"] ||
    manifests["compose.yml"] ||
    manifests["compose.yaml"];
  const dockerMeta = { baseImages: [], exposedPorts: [], services: [] };

  if (dockerfile) {
    buildTooling.push("Docker");
    const froms = [...dockerfile.matchAll(/^FROM\s+(?:--[^\s]+\s+)?([^\s]+)/gim)]
      .map((m) => formatDockerImage(m[1]))
      .filter(Boolean);
    const ports = [...dockerfile.matchAll(/^EXPOSE\s+([0-9/tcpud\s]+)/gim)]
      .flatMap((m) => m[1].trim().split(/\s+/))
      .filter(Boolean);
    dockerMeta.baseImages = dedupeStrings(froms, 4);
    dockerMeta.exposedPorts = dedupeStrings(ports, 6);
    if (froms[0]) targetsRuntimes.push(`Docker (${froms[0]})`);
  }

  if (compose) {
    buildTooling.push("Docker Compose");
    const servicesSection = compose.match(/^services:\s*\n([\s\S]*?)(?:\n[a-z]+:|$)/m);
    if (servicesSection) {
      dockerMeta.services = dedupeStrings(
        [...servicesSection[1].matchAll(/^  ([a-zA-Z0-9_-]+):\s*$/gm)].map((m) => m[1]),
        8
      );
    }
    inferredMethods.push({
      id: "manifest-compose",
      label: "Docker Compose",
      source: "manifest",
      sourceLabel: "Inferred from docker-compose.yml",
      intro: "Start all services defined in docker-compose.yml.",
      steps: [
        {
          title: "Build and start services",
          description:
            dockerMeta.services.length > 0
              ? `Starts ${dockerMeta.services.slice(0, 4).join(", ")}${dockerMeta.services.length > 4 ? ", and more" : ""}.`
              : "Launches containers declared in docker-compose.yml.",
          language: "bash",
          command: "docker compose up --build -d",
        },
        {
          title: "Inspect logs",
          description: "Stream container startup output to confirm services are healthy.",
          language: "bash",
          command: "docker compose logs -f",
        },
      ],
    });
  } else if (dockerfile) {
    const portFlag = dockerMeta.exposedPorts[0]
      ? `-p ${dockerMeta.exposedPorts[0].replace(/\/.*/, "")}:${dockerMeta.exposedPorts[0].replace(/\/.*/, "")} `
      : "";
    inferredMethods.push({
      id: "manifest-docker",
      label: "Docker",
      source: "manifest",
      sourceLabel: "Inferred from Dockerfile",
      intro: `Build and run the container defined in Dockerfile${dockerMeta.baseImages[0] ? ` (${dockerMeta.baseImages[0]})` : ""}.`,
      steps: [
        {
          title: "Build image",
          description: "Build the container image from the repository Dockerfile.",
          language: "bash",
          command: "docker build -t app .",
        },
        {
          title: "Run container",
          description: dockerMeta.exposedPorts[0]
            ? `Start the container exposing port ${dockerMeta.exposedPorts[0]}.`
            : "Start the built container image.",
          language: "bash",
          command: `docker run --rm ${portFlag}app`,
        },
      ],
    });
  }

  // GitHub Actions workflows
  if (workflowNames.length > 0) {
    buildTooling.push("GitHub Actions");
    for (const [wfName, wfContent] of Object.entries(workflows || {})) {
      const osMatches = [...wfContent.matchAll(/runs-on:\s*([A-Za-z0-9_.-]+)/g)].map((m) => m[1]);
      for (const os of osMatches) {
        if (/ubuntu|linux/i.test(os)) targetsRuntimes.push("Linux");
        else if (/macos/i.test(os)) targetsRuntimes.push("macOS");
        else if (/windows/i.test(os)) targetsRuntimes.push("Windows");
      }
      const runMatches = [...wfContent.matchAll(/^\s*run:\s*(.+)$/gm)]
        .map((m) => m[1].trim())
        .filter((cmd) => cmd && cmd !== "|" && cmd !== ">" && cmd.length < 140);
      for (const cmd of runMatches) {
        if (/(make |cargo |pytest|pnpm |npm |yarn |uv |docker |go (?:build|test))/i.test(cmd)) {
          ciCommands.push({ workflow: wfName, command: cmd });
        }
      }
    }
  }

  // Top-level structural signals
  if (topFiles.has("workspace.blood") || topFiles.has("package.blood")) {
    buildTooling.push("blood workspace");
  }
  if (topFiles.has("blood-lint.json")) buildTooling.push("blood-lint");
  if (topFiles.has("Package.swift")) targetsRuntimes.push("Swift / Apple platforms");
  if (topFiles.has(".hadolint.yaml")) buildTooling.push("Hadolint");
  if (topFiles.has(".husky")) buildTooling.push("Husky");

  return {
    manifestNames,
    workflowNames,
    topDirs,
    topFiles: Array.from(topFiles),
    sortedLanguages,
    buildTooling: dedupeStrings(buildTooling, 12),
    targetsRuntimes: dedupeStrings(targetsRuntimes, 10),
    dependencies: dedupeStrings(dependencies, 12),
    prerequisites: dedupeStrings(prerequisites, 8),
    inferredMethods,
    ciCommands: ciCommands.slice(0, 8),
    dockerMeta,
  };
}

function classifyMethodLabel(code, sectionTitle, index) {
  const lower = `${sectionTitle} ${code}`.toLowerCase();
  if (/curl\s.*install|sh install\.sh|wget\s/.test(lower)) return "macOS / Linux";
  if (/brew\s+install/.test(lower)) return "Homebrew";
  if (/powershell|irm\s|choco|winget/.test(lower)) return "Windows";
  if (/docker\s+compose/.test(lower)) return "Docker Compose";
  if (/docker\s+(?:build|run|pull)/.test(lower)) return "Docker";
  if (/uv\s+(?:tool|pip|sync|run)/.test(lower)) return "uv / Python";
  if (/pip\s+install/.test(lower)) return "pip";
  if (/npx\s|pnpm\s|npm\s+install|yarn\s+/.test(lower)) return "Node.js";
  if (/cargo\s+install|cargo\s+build/.test(lower)) return "Cargo";
  if (/go\s+install|go\s+build/.test(lower)) return "Go";
  if (/set up .+ read its skill|coding agent|prompt/.test(lower)) return "Coding agent";
  if (/make\s/.test(lower)) return "Make";
  if (/git\s+clone/.test(lower)) return "From source";
  return index === 0 ? "Quick start" : `Option ${index + 1}`;
}

function extractReadmeQuickStart(parsedReadme, manifestSignals, fullSlug) {
  const installSections = parsedReadme.sections.filter((s) =>
    /^(?:get started|getting started|quick ?start|install|installation|setup|building|build|run locally|running|self[- ]?host)/i.test(
      s.title
    )
  );

  const methods = [];
  const seenCommands = new Set();

  for (const section of installSections) {
    for (const block of section.codeBlocks) {
      const lang = (block.language || "bash").toLowerCase();
      if (!["bash", "sh", "shell", "zsh", "console", "text", "powershell", "cmd"].includes(lang)) {
        continue;
      }
      const cmd = block.code.trim();
      if (!cmd || cmd.length < 6) continue;
      // Skip output-only text blocks that aren't commands or agent prompts
      if (lang === "text" && !/(set up|install|clone|prompt)/i.test(cmd)) continue;
      const dedupeKey = cmd.replace(/\s+/g, " ").toLowerCase();
      if (seenCommands.has(dedupeKey)) continue;
      seenCommands.add(dedupeKey);

      const label = classifyMethodLabel(cmd, section.title, methods.length);
      if (methods.some((m) => m.label === label)) continue;

      methods.push({
        id: `readme-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${methods.length}`,
        label,
        source: "readme",
        sourceLabel: "From README",
        intro: firstSentence(section.paragraphs[0] || `Commands from the "${section.title}" section of README.md.`, 180),
        steps: [
          {
            title: label === "Coding agent" ? "Paste setup prompt" : `Run ${label} setup`,
            description:
              label === "Coding agent"
                ? "Provide this instruction to your coding agent to configure the project."
                : `Commands documented in README.md under "${section.title}".`,
            language: lang === "text" ? "text" : "bash",
            command: cmd,
          },
        ],
      });
      if (methods.length >= 3) break;
    }
    if (methods.length >= 3) break;
  }

  // Append manifest-inferred methods (and ensure we never return git clone alone when manifests exist!)
  const onlyGitClone =
    methods.length > 0 &&
    methods.every((m) => m.steps.every((st) => /^git\s+clone\b/i.test(st.command.trim())));

  for (const inf of manifestSignals.inferredMethods) {
    if (methods.some((m) => m.label.toLowerCase() === inf.label.toLowerCase())) continue;
    if (methods.length < 4 || onlyGitClone) {
      methods.push(inf);
    }
  }

  // If no README or manifest method was found, check CI commands
  if (methods.length === 0 && manifestSignals.ciCommands.length > 0) {
    const ciSteps = dedupeStrings(
      manifestSignals.ciCommands.map((c) => c.command),
      3
    ).map((command, idx) => ({
      title: idx === 0 ? "Build / check command" : `CI step ${idx + 1}`,
      description: `Derived from .github/workflows/${manifestSignals.ciCommands[0].workflow}.`,
      language: "bash",
      command,
    }));
    methods.push({
      id: "ci-inferred",
      label: "CI workflow",
      source: "ci",
      sourceLabel: `Inferred from ${manifestSignals.ciCommands[0].workflow}`,
      intro: "Commands used in continuous integration.",
      steps: ciSteps,
    });
  }

  // Only fall back to git clone if truly zero README commands, manifests, and CI steps exist
  if (methods.length === 0) {
    methods.push({
      id: "fallback-clone",
      label: "From source",
      source: "fallback",
      sourceLabel: "No build manifest detected",
      intro: "No install script or build manifest was detected; clone the repository to inspect its setup files.",
      steps: [
        {
          title: "Clone repository",
          description: `Fetch ${fullSlug} locally and inspect its top-level files.`,
          language: "bash",
          command: `git clone https://github.com/${fullSlug}.git`,
        },
      ],
    });
  }

  // Prerequisites from README platform tables + manifest signals
  const prereqs = [...manifestSignals.prerequisites];
  for (const table of parsedReadme.tables) {
    const firstHeader = (table.headers[0] || "").trim().toLowerCase();
    const secondHeader = (table.headers[1] || "").trim().toLowerCase();
    const isPlatformTable =
      /^(?:platform|os|operating system|target)$/.test(firstHeader) &&
      /(?:need|requirement|prerequisite|depend|toolchain|install)/.test(secondHeader);
    if (isPlatformTable) {
      for (const row of table.rows.slice(0, 6)) {
        if (row.length >= 2 && row[0] && row[1]) {
          prereqs.push(`${row[0]}: ${row[1]}`);
        }
      }
    }
  }
  for (const para of parsedReadme.allParagraphs) {
    if (/\bwasm-ld\b/i.test(para)) prereqs.push("wasm-ld (required for WebAssembly builds)");
  }

  return {
    prerequisites: dedupeStrings(prereqs, 8),
    methods,
    primary: methods[0],
  };
}

function extractUseCases(parsedReadme, manifestSignals, repo) {
  const items = [];
  const seenTitles = new Set();
  const push = (title, description, source) => {
    const cleanTitle = stripInlineMarkdown(title).replace(/[:.]+$/, "").trim();
    const cleanDesc = firstSentence(stripInlineMarkdown(description), 160);
    if (!cleanTitle || !cleanDesc || cleanTitle.length < 3 || cleanTitle.length > 68) return;
    if (/^\d{1,2}$/.test(cleanTitle)) return;
    if (containsBannedTemplate(cleanTitle) || containsBannedTemplate(cleanDesc)) return;
    const key = cleanTitle.toLowerCase();
    if (seenTitles.has(key)) return;
    seenTitles.add(key);
    items.push({ title: cleanTitle, description: cleanDesc, source });
  };

  // 1. Concrete workflow/example subsections (### headings under Examples, Use cases, What's inside, Features)
  let inWorkflowParent = false;
  for (const section of parsedReadme.sections) {
    if (section.level <= 2) {
      inWorkflowParent = /^(?:examples?|use cases?|workflows?|what'?s inside|how it works|capabilities|features|batteries included)/i.test(
        section.title
      );
      continue;
    }
    if (inWorkflowParent && section.level === 3) {
      const desc = section.paragraphs[0] || section.bullets[0]?.raw || "";
      if (desc && !/^(?:use it from|coding agent)/i.test(section.title)) {
        push(section.title, desc, "examples");
      }
    }
    if (items.length >= 5) break;
  }

  // 2. Bold lead-in feature bullets from README
  if (items.length < 5) {
    for (const bullet of parsedReadme.allBullets) {
      if (items.length >= 5) break;
      if (bullet.indent > 0) continue;
      if (bullet.title && bullet.description && bullet.description.length >= 25) {
        push(bullet.title, bullet.description, "readme");
      }
    }
  }

  // 3. Meaningful directory/package tables from README
  if (items.length < 5) {
    for (const table of parsedReadme.tables) {
      const hdr = table.headers.join(" ").toLowerCase();
      if (/platform|os|needs/.test(hdr)) continue;
      for (const row of table.rows) {
        if (items.length >= 5) break;
        if (row.length >= 2 && row[0] && row[1] && row[1].length >= 15) {
          const dirName = row[0].replace(/\/$/, "");
          push(
            dirName.includes("/") || /^[a-z0-9_-]+$/.test(dirName) ? `Explore ${row[0]}` : row[0],
            row[1],
            "structure"
          );
        }
      }
    }
  }

  // 4. Fallback to concrete directory/manifest workflows (never raw GitHub topic tags!)
  const dirWorkflows = {
    examples: ["Run sample projects", "Explore the examples/ directory to verify usage patterns and API calls."],
    apps: ["Run bundled applications", "Inspect and build applications shipped inside the apps/ directory."],
    packages: ["Integrate modular packages", "Consume individual packages published from the packages/ workspace."],
    pkg: ["Reuse first-party libraries", "Import libraries bundled in the pkg/ directory."],
    bench: ["Benchmark performance", "Execute benchmark suites in bench/ to measure runtime or binary size."],
    tests: ["Verify with automated tests", "Run the test suite in tests/ to validate behavior against local changes."],
    src: ["Build and extend core source", "Compile and customize the primary implementation inside src/."],
    deploy: ["Deploy with provided configs", "Use deployment templates in deploy/ for self-hosted environments."],
    services: ["Orchestrate backend services", "Run and configure individual services located under services/."],
    editors: ["Configure editor integration", "Set up language tooling and editor extensions from editors/."],
    skills: ["Use with coding agents", "Load repository agent skills from skills/ to automate setup and workflows."],
  };

  if (items.length < 3) {
    for (const dir of manifestSignals.topDirs) {
      if (items.length >= 5) break;
      const spec = dirWorkflows[dir.toLowerCase()];
      if (spec) push(spec[0], spec[1], "structure");
    }
  }

  if (items.length < 3 && manifestSignals.manifestNames.includes("Dockerfile")) {
    push(
      "Run in a container",
      "Build and run the project using the repository Dockerfile for isolated execution.",
      "structure"
    );
  }
  if (items.length < 3 && manifestSignals.manifestNames.includes("Makefile")) {
    push(
      "Build with Make targets",
      "Compile, test, and install binaries directly via the repository Makefile.",
      "structure"
    );
  }
  if (items.length < 3 && manifestSignals.manifestNames.includes("package.json")) {
    push(
      "Integrate into a JS/TS workflow",
      "Install dependencies and run build or test scripts declared in package.json.",
      "structure"
    );
  }
  if (items.length < 3 && repo?.description) {
    push("Core workflow", repo.description, "readme");
  }

  return items.slice(0, 5);
}

function extractOverview(parsedReadme, manifestSignals, repo, displayName) {
  const introSection = parsedReadme.sections[0] || { paragraphs: [], bullets: [] };
  const whatSection = parsedReadme.sections.find((s) =>
    /^(?:what is|about|overview|introduction|how it works)/i.test(s.title)
  );
  const repoDescClean = normalizeText(repo?.description || "");
  const nameLower = String(displayName || "").toLowerCase();

  // Solution: defining sentence from README (skip bare taglines and don't repeat language/license!)
  const solutionCandidates = [
    ...(introSection.paragraphs || []),
    ...(whatSection?.paragraphs || []),
    ...(parsedReadme.allParagraphs || []),
  ].filter(
    (p) =>
      p.length >= 28 &&
      !/^\d+[.)]\s/.test(p) &&
      !/^(?:run these commands|or paste this prompt|bug reports|issues|license|copyright)/i.test(p) &&
      !containsBannedTemplate(p)
  );

  const preferredSolution =
    solutionCandidates.find(
      (p) =>
        p.length >= 45 &&
        p.toLowerCase() !== repoDescClean.toLowerCase() &&
        p.toLowerCase().includes(nameLower)
    ) ||
    solutionCandidates.find((p) => p.length >= 45 && p.toLowerCase() !== repoDescClean.toLowerCase()) ||
    solutionCandidates[0];

  const rawSolution =
    preferredSolution ||
    normalizeText(repo?.line || repo?.description) ||
    `${displayName} provides tooling and source code in this repository.`;
  const solution = ensurePeriod(rawSolution.replace(/\s+/g, " "));

  // Audience: grounded in README text or explicit prerequisite/runtime context
  const audienceSentence = parsedReadme.allParagraphs.find(
    (p) =>
      p.length >= 30 &&
      !/^\d+[.)]\s/.test(p) &&
      /\b(?:built for|designed for|best for|ideal for|for developers|for teams|for engineers|for anyone)\b/i.test(p)
  );
  let audience = "";
  if (audienceSentence) {
    audience = firstSentence(audienceSentence, 200);
  } else if (manifestSignals.topDirs.includes("compiler") || /systems programming language/i.test(solution)) {
    audience = "Systems programmers and developers compiling native binaries or WebAssembly modules who want compile-time checks and reproducible tests.";
  } else if (manifestSignals.manifestNames.includes("docker-compose.yml") || manifestSignals.manifestNames.includes("Dockerfile")) {
    audience = `Engineers operating self-hosted ${manifestSignals.dockerMeta.services.length > 0 ? "multi-service " : ""}deployments via Docker.`;
  } else if (manifestSignals.manifestNames.includes("pyproject.toml")) {
    audience = "Python developers and automation engineers running CLI workflows or library integrations.";
  } else if (manifestSignals.manifestNames.includes("package.json")) {
    audience = "JavaScript and TypeScript developers building web apps, UIs, or backend services.";
  } else if (manifestSignals.manifestNames.includes("Makefile")) {
    audience = "Engineers who prefer building, testing, and installing minimal command-line tools with Make.";
  } else {
    audience = `Developers working with ${repo?.description ? normalizeText(repo.description).replace(/\.$/, "") : `${displayName}'s codebase`}.`;
  }

  // Problem: grounded in README warnings, why/motivation, or distinct engineering sentence (never from Examples or repeating solution!)
  const whySection = parsedReadme.sections.find((s) =>
    /^(?:why|problem|motivation|background|limitations?|status)/i.test(s.title)
  );
  const warningAlert = parsedReadme.alerts.find((a) =>
    ["WARNING", "CAUTION", "IMPORTANT"].includes(a.type)
  );
  const nonExampleParagraphs = [];
  for (const sec of parsedReadme.sections) {
    if (
      sec.level <= 2 &&
      !/^(?:examples?|get started|getting started|quick ?start|install|installation|batteries included|repository|issues|license)/i.test(
        sec.title
      )
    ) {
      nonExampleParagraphs.push(...sec.paragraphs);
    }
  }
  const problemSentencesFromAll = nonExampleParagraphs.flatMap((p) =>
    p.split(/(?<=[.!?])\s+/).map((s) => s.trim())
  );
  const distinctProblemSentence = problemSentencesFromAll.find(
    (s) =>
      s.length >= 36 &&
      !/^\d+[.)]\s/.test(s) &&
      !/^(?:none\s+(?:is|are)\s+needed|no\s+setup\s+needed)/i.test(s) &&
      !isSimilarText(s, solution, 0.72) &&
      !containsBannedTemplate(s) &&
      /\b(?:instead of|doesn't know|can't test|cannot|without|replaces|solves|problem|pain|hard to|tedious|manual|garbage collector|lifetime parameters)\b/i.test(s)
  );
  const distinctProblemBullet = parsedReadme.allBullets.find(
    (b) =>
      b.indent === 0 &&
      b.description &&
      b.description.length >= 36 &&
      /\b(?:no garbage collector|without|replaces|skips tests|shrinks failures|instead of)\b/i.test(b.description)
  );

  let problem = "";
  if (whySection?.paragraphs?.[0] && whySection.paragraphs[0].length >= 30) {
    problem = firstSentence(whySection.paragraphs[0], 220);
  } else if (distinctProblemSentence) {
    problem = firstSentence(distinctProblemSentence, 220);
  } else if (distinctProblemBullet) {
    problem = firstSentence(`${distinctProblemBullet.title ? `${distinctProblemBullet.title}: ` : ""}${distinctProblemBullet.description}`, 220);
  } else if (warningAlert && warningAlert.text.length >= 30) {
    problem = firstSentence(warningAlert.text, 220);
  } else if (repo?.line && repo?.description && !isSimilarText(repo.line, repo.description)) {
    problem = firstSentence(repo.line, 200);
  } else {
    problem = `Setting up ${displayName} cleanly requires matching the repository's documented build manifests and target runtime requirements.`;
  }

  // Differentiators: concrete README feature bullets with metrics/claims or real manifest facts
  const differentiators = [];
  for (const bullet of parsedReadme.allBullets) {
    if (bullet.indent > 0 || differentiators.length >= 4) continue;
    if (bullet.title && bullet.description) {
      const sentence = `${bullet.title}: ${firstSentence(bullet.description, 120)}`;
      if (!containsBannedTemplate(sentence)) {
        differentiators.push(sentence);
      }
    }
  }
  if (differentiators.length === 0) {
    if (manifestSignals.sortedLanguages.length > 1) {
      differentiators.push(`Multi-language codebase spanning ${manifestSignals.sortedLanguages.slice(0, 4).join(", ")}.`);
    }
    if (manifestSignals.workflowNames.length > 0) {
      differentiators.push(`Automated CI checks defined in ${manifestSignals.workflowNames.slice(0, 3).join(", ")}.`);
    }
    if (manifestSignals.manifestNames.length > 0) {
      differentiators.push(`Declarative build setup via ${manifestSignals.manifestNames.slice(0, 3).join(", ")}.`);
    }
    if (manifestSignals.topDirs.length > 0) {
      differentiators.push(`Organized top-level layout including ${manifestSignals.topDirs.slice(0, 4).map((d) => `${d}/`).join(", ")}.`);
    }
  }

  return {
    audience,
    problem,
    solution,
    differentiators: dedupeStrings(differentiators, 4),
  };
}

function extractFaq(parsedReadme, manifestSignals, overview, repo, displayName) {
  const faq = [];
  const seenQuestions = new Set();
  const overviewBlob = [
    overview.audience,
    overview.problem,
    overview.solution,
    ...(overview.differentiators || []),
  ].join(" ");

  const pushFaq = (question, answer) => {
    const q = normalizeText(question);
    const a = ensurePeriod(stripInlineMarkdown(answer));
    if (!q || !a || a.length < 24) return;
    if (containsBannedTemplate(q) || containsBannedTemplate(a)) return;
    if (seenQuestions.has(q.toLowerCase())) return;
    // Do not repeat Overview metadata verbatim or near-duplicate
    if (isSimilarText(a, overview.solution, 0.72) || isSimilarText(a, overview.audience, 0.78)) {
      return;
    }
    seenQuestions.add(q.toLowerCase());
    faq.push({ question: q.endsWith("?") ? q : `${q}?`, answer: a });
  };

  // 1. Warnings / caveats / production readiness from README alerts
  const warnAlert = parsedReadme.alerts.find((a) =>
    ["WARNING", "CAUTION", "IMPORTANT"].includes(a.type)
  );
  if (warnAlert) {
    pushFaq(
      `What limitations or stability caveats apply to ${displayName}?`,
      warnAlert.text
    );
  }

  // 2. Older CPU / experimental OS / WebAssembly / compatibility notes
  const compatPara = parsedReadme.allParagraphs.find((p) =>
    /\b(?:older cpus?|wasm-ld|unsupported|no longer supports|experimental|deprecated|compatibility|windows guide)\b/i.test(p)
  );
  if (compatPara) {
    pushFaq(
      `What platform or target constraints should I know about?`,
      compatPara
    );
  }

  // 3. Telemetry / updates / caching / storage notes
  const opsPara = parsedReadme.allParagraphs.find((p) =>
    /\b(?:usage data|telemetry|never checks for updates|cache outside|\.cache|auto-update|localappdata|secrets to)\b/i.test(p)
  );
  if (opsPara) {
    pushFaq(
      `How does ${displayName} handle updates, caches, or telemetry?`,
      opsPara
    );
  }

  // 4. Contribution / PR / security policy from README
  const contribPara = parsedReadme.allParagraphs.find((p) =>
    /\b(?:pull requests?|security problems?|report security|outside pull|contributing)\b/i.test(p)
  );
  if (contribPara) {
    pushFaq(
      `How are bug reports, security issues, and contributions handled?`,
      contribPara
    );
  }

  // 5. Manifest-specific operational FAQs (not repeating Overview!)
  if (manifestSignals.dockerMeta.exposedPorts.length > 0 || manifestSignals.dockerMeta.services.length > 0) {
    const bits = [];
    if (manifestSignals.dockerMeta.services.length > 0) {
      bits.push(`defines services ${manifestSignals.dockerMeta.services.slice(0, 5).join(", ")}`);
    }
    if (manifestSignals.dockerMeta.exposedPorts.length > 0) {
      bits.push(`exposes port${manifestSignals.dockerMeta.exposedPorts.length > 1 ? "s" : ""} ${manifestSignals.dockerMeta.exposedPorts.join(", ")}`);
    }
    if (manifestSignals.dockerMeta.baseImages.length > 0) {
      bits.push(`builds from ${manifestSignals.dockerMeta.baseImages[0]}`);
    }
    pushFaq(
      `What container ports and services does ${displayName} configure?`,
      `The container setup ${bits.join(" and ")}.`
    );
  }

  if (manifestSignals.workflowNames.length > 0 && faq.length < 5) {
    const ciCmds = dedupeStrings(manifestSignals.ciCommands.map((c) => c.command), 3);
    pushFaq(
      `What automated checks run in CI?`,
      `Workflows in .github/workflows/ include ${manifestSignals.workflowNames.slice(0, 4).join(", ")}${
        ciCmds.length > 0 ? `, running commands such as ${ciCmds.join(" and ")}` : ""
      }.`
    );
  }

  if (manifestSignals.prerequisites.length > 0 && faq.length < 5) {
    pushFaq(
      `What prerequisites are required before building or running ${displayName}?`,
      `Detected requirements include ${manifestSignals.prerequisites.slice(0, 4).join("; ")}.`
    );
  }

  // Ensure at least 2 distinct FAQs even on sparse repos
  if (faq.length < 2 && manifestSignals.manifestNames.includes("Makefile")) {
    pushFaq(
      `Which Make targets are available in ${displayName}?`,
      `Makefile provides source build and verification targets; inspect the Makefile to override variables like CC or CFLAGS.`
    );
  }
  if (faq.length < 2) {
    const slug = String(repo?.repo || "owner/repo");
    pushFaq(
      `Where are release notes and issue reports tracked for ${displayName}?`,
      `Bug reports, release artifacts, and commit history are maintained in the repository at github.com/${slug}.`
    );
  }

  // Avoid echoing identical Overview blob when shorter fallback runs
  return faq.filter((item) => !isSimilarText(item.answer, overviewBlob, 0.92)).slice(0, 6);
}

/**
 * Extract a complete, grounded Full Breakdown from real repository signals.
 */
export function extractRepoBreakdownFromSignals({
  repo,
  readme = "",
  manifests = {},
  workflows = {},
  topLevel = [],
  languages = {},
  branch = "HEAD",
  nowMs = Date.now(),
}) {
  const safeRepo = repo && typeof repo === "object" ? repo : {};
  const fullSlug = String(safeRepo.repo || "unknown/repo").trim() || "unknown/repo";
  const displayName = safeRepo.name || fullSlug.split("/").pop() || fullSlug;

  const parsedReadme = parseReadmeSections(readme);
  const manifestSignals = parseManifestSignals({
    manifests,
    workflows,
    topLevel,
    languages: Object.keys(languages || {}).length > 0
      ? languages
      : safeRepo.language
        ? { [safeRepo.language]: 1 }
        : {},
  });

  const overview = extractOverview(parsedReadme, manifestSignals, safeRepo, displayName);
  const useCases = extractUseCases(parsedReadme, manifestSignals, safeRepo);
  const quickStart = extractReadmeQuickStart(parsedReadme, manifestSignals, fullSlug);
  const techStack = {
    languages: manifestSignals.sortedLanguages.slice(0, 8),
    build_tooling: manifestSignals.buildTooling,
    targets_runtimes: manifestSignals.targetsRuntimes,
    dependencies: manifestSignals.dependencies,
  };
  const faq = extractFaq(parsedReadme, manifestSignals, overview, safeRepo, displayName);

  // Extract platform/runtime targets from README Platform/Needs table into techStack.targets_runtimes
  for (const table of parsedReadme.tables) {
    const firstHeader = (table.headers[0] || "").trim().toLowerCase();
    const secondHeader = (table.headers[1] || "").trim().toLowerCase();
    if (
      /^(?:platform|os|operating system|target)$/.test(firstHeader) &&
      /(?:need|requirement|prerequisite|depend|toolchain|install)/.test(secondHeader)
    ) {
      const osTargets = table.rows.map((r) => r[0]).filter(Boolean);
      techStack.targets_runtimes = dedupeStrings([...osTargets, ...techStack.targets_runtimes], 10);
    }
  }
  if (/\bwebassembly|wasm\b/i.test(readme)) {
    techStack.targets_runtimes = dedupeStrings([...techStack.targets_runtimes, "WebAssembly"], 10);
  }

  // Pull README libraries into dependencies if no package manifest listed them
  if (techStack.dependencies.length === 0) {
    const libsTable = parsedReadme.tables.find((t) => /area|category|librar|package/i.test(t.headers.join(" ")));
    if (libsTable) {
      const libNames = libsTable.rows
        .flatMap((r) => (r[1] || "").split(/[,·]/))
        .map((s) => s.replace(/\s*\([^)]*\)\s*/g, "").trim())
        .filter((s) => /^[@a-z0-9][a-z0-9._/-]{1,28}$/i.test(s));
      techStack.dependencies = dedupeStrings(libNames, 12);
    }
  }

  // Key Facts strip (<dl>) — metadata lives here instead of Overview prose!
  const keyFacts = [];
  if (safeRepo.language || techStack.languages[0]) {
    keyFacts.push({ label: "Primary language", value: safeRepo.language || techStack.languages[0] });
  }
  keyFacts.push({ label: "License", value: safeRepo.license || "Not specified" });
  if (Number(safeRepo.stars) > 0) {
    keyFacts.push({ label: "Stars", value: Number(safeRepo.stars).toLocaleString("en-US") });
  }
  if (Number(safeRepo.forks) > 0) {
    keyFacts.push({ label: "Forks", value: Number(safeRepo.forks).toLocaleString("en-US") });
  }
  if (branch && branch !== "HEAD") {
    keyFacts.push({ label: "Default branch", value: branch });
  }
  if (manifestSignals.manifestNames.length > 0) {
    keyFacts.push({ label: "Manifests", value: manifestSignals.manifestNames.join(", ") });
  } else if (manifestSignals.workflowNames.length > 0) {
    keyFacts.push({ label: "CI workflows", value: `${manifestSignals.workflowNames.length} detected` });
  }
  if (safeRepo.pushedAt) {
    const days = Math.max(0, Math.round((nowMs - Date.parse(safeRepo.pushedAt)) / 86400000));
    if (Number.isFinite(days)) {
      keyFacts.push({ label: "Last push", value: days === 0 ? "Today" : `${days}d ago` });
    }
  }

  return {
    key_facts: keyFacts,
    overview,
    use_cases: useCases,
    quick_start: quickStart,
    tech_stack: techStack,
    faq,
    sources: {
      branch,
      hasReadme: Boolean(readme && readme.trim()),
      manifests: manifestSignals.manifestNames,
      workflows: manifestSignals.workflowNames,
      topDirs: manifestSignals.topDirs,
    },
  };
}

/**
 * Fetch README, top-level directory listing, build manifests, CI workflows,
 * and language breakdown from GitHub (using raw.githubusercontent.com fallback
 * so it stays fast and resilient even under REST API rate limits).
 */
export async function fetchRepoSignals(owner, repoName, signal, options = {}) {
  const {
    fetchImpl = globalThis.fetch,
    githubToken = "",
    userAgent = typeof window === "undefined" ? DEFAULT_USER_AGENT : "",
    nowMs = Date.now(),
  } = options || {};
  const slug = `${owner}/${repoName}`;
  const cacheKey = slug.toLowerCase();
  const cached = getCachedSignals(cacheKey);
  if (cached) {
    return cached;
  }
  // Share a single in-flight request when concurrent callers ask for the same repo.
  if (!signal && !options?.fetchImpl && inFlightSignals.has(cacheKey)) {
    return inFlightSignals.get(cacheKey);
  }

  const githubApiHeaders = {
    Accept: "application/vnd.github+json",
  };
  if (userAgent) {
    githubApiHeaders["User-Agent"] = userAgent;
  }
  const trimmedToken = typeof githubToken === "string" ? githubToken.trim() : "";
  if (trimmedToken) {
    githubApiHeaders.Authorization = `Bearer ${trimmedToken}`;
  }
  const rawHeaders = userAgent ? { "User-Agent": userAgent } : {};

  const runner = (async () => {
    let branch = "HEAD";
    let languages = {};
    let topLevel = [];
    const manifests = {};
    const workflows = {};

    const fetchJsonSafe = async (url) => {
      try {
        return await fetchWithRetry(url, {
          fetchImpl,
          headers: githubApiHeaders,
          signal,
          timeoutMs: 6000,
          maxRetries: 1,
          baseDelayMs: 250,
          parse: "json",
        });
      } catch (err) {
        if (err?.name === "AbortError") throw err;
        recordGithubRateLimit(err, nowMs);
        return null;
      }
    };

    const fetchTextSafe = async (url) => {
      try {
        return await fetchWithRetry(url, {
          fetchImpl,
          headers: rawHeaders,
          signal,
          timeoutMs: 6000,
          maxRetries: 1,
          baseDelayMs: 250,
          parse: "text",
        });
      } catch (err) {
        if (err?.name === "AbortError") throw err;
        return null;
      }
    };

    // Fetch GitHub REST metadata in parallel (skip during rate-limit cooldown)
    let meta = null;
    let langsData = null;
    let contentsData = null;
    let workflowsData = null;
    if (nowMs >= githubApiCooldownUntilMs) {
      [meta, langsData, contentsData, workflowsData] = await Promise.all([
        fetchJsonSafe(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`),
        fetchJsonSafe(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/languages`),
        fetchJsonSafe(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/contents`),
        fetchJsonSafe(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/contents/.github/workflows`),
      ]);
    }

    if (meta?.default_branch) branch = meta.default_branch;
    if (langsData && typeof langsData === "object" && !Array.isArray(langsData)) {
      languages = langsData;
    }
    if (Array.isArray(contentsData)) {
      topLevel = contentsData.map((item) => ({ name: item.name, type: item.type }));
    }

    const rawBase = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`;

    // README fetch with branch fallback
    let readme = "";
    let readmeBranch = branch;
    const readmeBranches = dedupeStrings([branch, "HEAD", "main", "master"], 4);
    for (const br of readmeBranches) {
      const txt = await fetchTextSafe(`${rawBase}/${encodeURIComponent(br)}/README.md`);
      if (txt && txt.trim()) {
        readme = txt;
        readmeBranch = br;
        break;
      }
    }
    if (!readme) {
      const lowerTxt = await fetchTextSafe(`${rawBase}/HEAD/readme.md`);
      if (lowerTxt && lowerTxt.trim()) {
        readme = lowerTxt;
        readmeBranch = "HEAD";
      }
    }

    // Manifest candidates: exact files seen in topLevel if available, else common names via raw URL
    const candidateManifests =
      topLevel.length > 0
        ? topLevel
            .filter((item) => item.type === "file" && MANIFEST_FILES.includes(item.name))
            .map((item) => item.name)
            .slice(0, 6)
        : ["package.json", "pyproject.toml", "Cargo.toml", "Makefile", "CMakeLists.txt", "Dockerfile", "docker-compose.yml", "go.mod"];

    await Promise.all(
      candidateManifests.map(async (fileName) => {
        const txt = await fetchTextSafe(`${rawBase}/${encodeURIComponent(readmeBranch)}/${fileName}`);
        if (txt) manifests[fileName] = txt.slice(0, 14000);
      })
    );

    // Workflows candidates
    const candidateWorkflows = Array.isArray(workflowsData)
      ? workflowsData
          .filter((item) => item.type === "file" && /\.(yml|yaml)$/i.test(item.name))
          .map((item) => item.name)
          .slice(0, 3)
      : WORKFLOW_FALLBACK_FILES.slice(0, 2);

    await Promise.all(
      candidateWorkflows.map(async (wfName) => {
        const txt = await fetchTextSafe(`${rawBase}/${encodeURIComponent(readmeBranch)}/.github/workflows/${wfName}`);
        if (txt) workflows[wfName] = txt.slice(0, 8000);
      })
    );

    const result = {
      branch: readmeBranch === "HEAD" && meta?.default_branch ? meta.default_branch : readmeBranch,
      readme,
      manifests,
      workflows,
      topLevel,
      languages,
    };

    // Only cache when we received meaningful signals so transient failures recover on retry.
    const hasUsefulSignals =
      Boolean(readme.trim()) ||
      Object.keys(manifests).length > 0 ||
      Object.keys(workflows).length > 0 ||
      topLevel.length > 0;
    if (hasUsefulSignals) {
      setCachedSignals(cacheKey, result);
    }
    return result;
  })();

  if (!signal) {
    inFlightSignals.set(cacheKey, runner);
  }
  try {
    return await runner;
  } finally {
    if (!signal) {
      inFlightSignals.delete(cacheKey);
    }
  }
}
