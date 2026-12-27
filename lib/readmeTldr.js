const DEFAULT_FALLBACK = "No summary available.";
const MIN_PARAGRAPH_LENGTH = 41; // strictly > 40 characters
const DEFAULT_EDITORIAL_MAX_CHARS = 1150;
const DEFAULT_EDITORIAL_MIN_WORDS = 100;
const DEFAULT_EDITORIAL_MAX_WORDS = 160;

const BLOCK_HTML_TAG_PATTERN =
  /<\/?(?:address|article|aside|blockquote|br|center|dd|details|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|summary|table|tbody|td|tfoot|th|thead|tr|ul)\b(?:\s[^>]*)?\/?>/gi;

const INLINE_HTML_TAG_PATTERN = /<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^>]*)?\/?>/g;

const HTML_ENTITY_MAP = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&mdash;": "—",
  "&ndash;": "–",
};

const ABBREVIATIONS = new Set([
  "e.g.",
  "i.e.",
  "etc.",
  "vs.",
  "mr.",
  "mrs.",
  "ms.",
  "dr.",
  "prof.",
  "sr.",
  "jr.",
  "st.",
  "no.",
  "fig.",
  "approx.",
  "cf.",
]);

const FLUFF_SENTENCE_PATTERN =
  /^(?:welcome to|star (?:this|us)|if you (?:like|enjoy|find) this|please (?:star|consider|read)|follow us|join (?:our|the)|discord\s*:|slack\s*:|telegram\s*:|twitter\s*:|community\s*:|chat\s*:|newsletter\s*:|read the (?:full )?docs|see (?:the )?(?:documentation|docs|examples)|check out (?:our|the)|table of contents|contributions? (?:are )?welcome|made with |built with ❤️|pull requests? (?:are )?welcome|sponsor this|support (?:this|the) project|buy me a coffee|click here|demo video|watch (?:the|our|[A-Z]\w+\s+\w+\s+turn)|try it yourself|create a free (?:cloud )?account|the installer writes|when the installer finishes|the skill lives in|settings live in|in either case,\s*open|important\s*:.*(?:cryptocurrency|token|coin)|any asset using .* unaffiliated|screenshot|preview|copyright\s|\(c\)|all rights reserved|licensed under the|security\s*:|disclaimer\s*:|official downloads?|the figures? cover|model cost is an estimate|gpu hours? count|benchmark methodology|percentages? are rounded|note\s*:\s*the figures)/i;

const PLANNED_HEADING_PATTERN =
  /^(?:roadmap|planned(?: features?)?|coming soon|future(?: plans?| work| features?)?|todo|to-do|upcoming|milestones?|wishlist|next steps?|in progress|under consideration)$/i;

const SKIP_SECTION_HEADING_PATTERN =
  /^(?:install(?:ation)?|getting started|quick ?start|setup|usage|build(?:ing)?|compiling|contributing|contributors?|sponsors?|backing|donat(?:e|ions?)|funding|license|licensing|acknowledgements?|credits?|citation|citing|bibtex|references?|changelog|release notes|history|version history|security|code of conduct|support|community|discord|slack|contact|author|authors|maintainers?|faq|frequently asked questions|translations?|languages?|star history|table of contents|contents|requirements?|prerequisites?|development|testing|tests|deploy(?:ment)?|troubleshooting|privacy|terms|disclaimer|acknowledgments?)$/i;

const PROBLEM_HEADING_PATTERN =
  /\b(?:why|problem|motivation|background|challenge|pain points?)\b/i;

const HOW_IT_WORKS_HEADING_PATTERN =
  /\b(?:how it works|architecture|design|under the hood|core concepts?|pipeline|workflow|internals|approach|methodology)\b/i;

const FEATURES_HEADING_PATTERN =
  /\b(?:features?|capabilities|what it does|highlights?|included|components?|modules?|what(?:'s| is) inside|tools?)\b/i;

const AUDIENCE_HEADING_PATTERN =
  /\b(?:who (?:it(?:'s| is)|should use)|use cases?|ideal for|best for|target audience|when to use|for whom)\b/i;

const OVERVIEW_HEADING_PATTERN =
  /\b(?:about|overview|what is|introduction|intro|summary|tl;?dr|description)\b/i;

const DEPRECATION_DEPENDENCY_PATTERN =
  /\b(?:dependency no longer supports|no longer supports intel macos|32-bit windows|sha256sums?|checksum)\b/i;

const PLANNED_INLINE_PATTERN =
  /\b(?:on the roadmap|planned for (?:a )?future|coming soon|not yet implemented|work in progress|wip\b|future release|to be added|tbd\b)\b/i;

const LANGUAGE_NAME_TOKENS = new Set([
  "english", "spanish", "french", "german", "italian", "portuguese", "russian",
  "ukrainian", "japanese", "korean", "chinese", "turkish", "arabic", "hindi",
  "polish", "dutch", "swedish", "vietnamese", "thai", "indonesian", "brasil",
  "espanol", "francais", "deutsch", "italiano", "turkce",
]);

const SIGNAL_SENTENCE_PATTERN =
  /\b(?:\d+(?:\.\d+)?\s*(?:ms|s|sec|seconds?|mb|kb|gb|tb|x|times|%)|cli|command[- ]line|wasm|webassembly|mcp|model context protocol|api|sdk|docker|self[- ]host|offline|local|gpu|graphics card|memory|disk|ram|startup|latency|faster|slower|lightweight|zero[- ]dep|no\s+\w+(?:\s+\w+)?\s+(?:needed|required)|without\s+(?:a\s+)?(?:cloud|gpu|server|setup|internet)|unlike|compared to|nearest comparison|alternative to|works with|supports?|runs? (?:as|on|in)|macOS|Linux|Windows|iOS|Android)\b/i;

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for", "of",
  "with", "by", "from", "as", "is", "are", "was", "were", "be", "been", "it",
  "its", "that", "this", "these", "those", "your", "you", "can", "will",
]);

function stripFencedCodeBlocks(text) {
  const lines = text.split("\n");
  const out = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLength = 0;

  for (const line of lines) {
    if (!inFence) {
      const openMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
      if (openMatch) {
        inFence = true;
        fenceChar = openMatch[1][0];
        fenceLength = openMatch[1].length;
        out.push("");
        continue;
      }
      out.push(line);
    } else {
      const closePattern = new RegExp(
        `^ {0,3}${fenceChar === "`" ? "`" : "~"}{${fenceLength},}[ \\t]*$`
      );
      if (closePattern.test(line)) {
        inFence = false;
        fenceChar = "";
        fenceLength = 0;
        out.push("");
      }
    }
  }

  return out.join("\n");
}

function stripNonProseMarkup(markdown) {
  let text = markdown.replace(/\r\n?/g, "\n");

  // 1. Strip fenced code blocks (backticks and tildes).
  text = stripFencedCodeBlocks(text);

  // 2. Strip HTML comments. Preserve block separation for multiline comments.
  text = text.replace(/<!--[\s\S]*?-->/g, (match) =>
    match.includes("\n") ? "\n\n" : " "
  );

  // 3. Strip HTML tags whose inner content is never prose.
  text = text.replace(
    /<(style|script|svg|head)\b(?:\s[^>]*)?>[\s\S]*?<\/\1\s*>/gi,
    "\n\n"
  );

  // 4. Separate block-level HTML elements into distinct blocks, then strip inline HTML tags.
  text = text.replace(BLOCK_HTML_TAG_PATTERN, "\n\n");
  // Convert markdown autolinks <https://example.com> before stripping HTML tags.
  text = text.replace(/<(https?:\/\/[^\s>]+)>/gi, "$1");
  text = text.replace(INLINE_HTML_TAG_PATTERN, "");

  // 5. Strip Markdown linked badges (e.g. [![alt](img)](link) or reference variants).
  text = text.replace(
    /\[!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)\]\((?:[^()]|\([^()]*\))*\)/g,
    ""
  );
  text = text.replace(/\[!\[[^\]]*\]\[[^\]]*\]\]\[[^\]]*\]/g, "");
  text = text.replace(
    /\[!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)\]\[[^\]]*\]/g,
    ""
  );
  text = text.replace(
    /\[!\[[^\]]*\]\[[^\]]*\]\]\((?:[^()]|\([^()]*\))*\)/g,
    ""
  );

  // 6. Strip standalone Markdown images.
  text = text.replace(/!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)/g, "");
  text = text.replace(/!\[[^\]]*\]\[[^\]]*\]/g, "");

  // 7. Strip reference link definitions (e.g. [logo]: https://... "Title").
  text = text.replace(/^[ \t]{0,3}\[[^\]]+\]:[ \t]*\S.*$/gm, "");

  // 8. Isolate Setext headings (single non-empty line followed by === or ---).
  text = text.replace(/^[^\n]+\n[ \t]{0,3}(?:={2,}|-{2,})[ \t]*$/gm, "\n\n");

  // 9. Strip horizontal rules (---, ***, ___ with optional spacing).
  text = text.replace(
    /^[ \t]{0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/gm,
    "\n\n"
  );

  // 10. Ensure ATX heading lines break adjacent paragraphs into separate blocks.
  text = text.replace(
    /^[ \t]{0,3}#{1,6}[ \t]+.*$/gm,
    (line) => `\n\n${line}\n\n`
  );

  return text;
}

function isHeadingBlock(lines) {
  return (
    lines.length > 0 &&
    lines.every((line) => /^[ \t]{0,3}#{1,6}(?:[ \t]+|$)/.test(line))
  );
}

function isListBlock(lines) {
  const isListLine = (line) =>
    /^[ \t]*(?:[-*+•][ \t]+|\d+[.)][ \t]+)/.test(line);
  return isListLine(lines[0]) || lines.every(isListLine);
}

function isTableBlock(lines) {
  const separatorPattern =
    /^[ \t]*\|?[ \t]*:?-{3,}:?[ \t]*(?:\|[ \t]*:?-{3,}:?[ \t]*)+\|?[ \t]*$/;
  if (lines.some((line) => separatorPattern.test(line))) {
    return true;
  }
  const pipeLines = lines.filter((line) => {
    const trimmed = line.trim();
    return (
      (trimmed.startsWith("|") && trimmed.endsWith("|")) ||
      (trimmed.match(/\|/g) || []).length >= 2
    );
  });
  return pipeLines.length === lines.length;
}

function isSkippableBlock(blockLines) {
  // Unwrap blockquote prefixes to inspect what is actually inside.
  const unwrapped = blockLines
    .map((line) => line.replace(/^[ \t]*>[ \t]?/, ""))
    .map((line) =>
      line.replace(/^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i, "")
    )
    .filter((line) => line.trim().length > 0);

  if (unwrapped.length === 0) return true;
  if (isHeadingBlock(unwrapped)) return true;
  if (isListBlock(unwrapped)) return true;
  if (isTableBlock(unwrapped)) return true;

  return false;
}

function cleanInlineMarkdown(block) {
  let text = block
    // Remove leading blockquote markers.
    .replace(/^[ \t]*>[ \t]?/gm, "")
    // Remove GitHub alert labels at the start of a blockquote line.
    .replace(/^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*/gim, "");

  // Decode basic HTML entities.
  text = text.replace(
    /&(?:amp|lt|gt|quot|#39|apos|nbsp|mdash|ndash);/gi,
    (entity) => HTML_ENTITY_MAP[entity.toLowerCase()] || entity
  );

  // Replace inline Markdown links [label](url) -> label.
  text = text.replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, "$1");
  // Replace reference links [label][ref] or [label][] -> label.
  text = text.replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1");

  // Unwrap inline code spans (double backticks first, then single).
  text = text.replace(/``([^`]+)``/g, "$1");
  text = text.replace(/`([^`]+)`/g, "$1");

  // Remove bold, italic, and strikethrough markers while preserving snake_case.
  text = text.replace(/\*\*\*([\s\S]+?)\*\*\*/g, "$1");
  text = text.replace(/\*\*([\s\S]+?)\*\*/g, "$1");
  text = text.replace(/(^|[^\w])___([\s\S]+?)___(?=$|[^\w])/g, "$1$2");
  text = text.replace(/(^|[^\w])__([\s\S]+?)__(?=$|[^\w])/g, "$1$2");
  text = text.replace(/~~([\s\S]+?)~~/g, "$1");
  text = text.replace(/\*([^*\n]+)\*/g, "$1");
  text = text.replace(/(^|[^\w])_([^_\n]+)_(?=$|[^\w])/g, "$1$2");

  // Unescape common Markdown backslash escapes.
  text = text.replace(/\\([\\`*_{}[\]()#+\-.!~>])/g, "$1");

  // Collapse all whitespace into single spaces.
  return text.replace(/\s+/g, " ").trim();
}

function splitSentences(text) {
  const sentences = [];
  let start = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch !== "." && ch !== "!" && ch !== "?") continue;

    // Consume trailing closing quotes/parens right after punctuation.
    let end = i + 1;
    while (end < text.length && /["')\]”]/.test(text[end])) {
      end += 1;
    }

    const atEnd = end === text.length;
    const followedBySpace = !atEnd && /\s/.test(text[end]);
    if (!atEnd && !followedBySpace) continue;

    if (ch === "." && !atEnd) {
      const prefix = text.slice(start, i + 1);
      const lastWordMatch = prefix.match(/([A-Za-z.]+)$/);
      const lastWord = lastWordMatch ? lastWordMatch[1].toLowerCase() : "";
      if (ABBREVIATIONS.has(lastWord)) continue;
      // Avoid splitting on single-letter initials like "J. Doe".
      if (/(?:^|\s)[A-Z]\.$/.test(prefix)) continue;
    }

    const candidate = text.slice(start, end).trim();
    if (candidate) {
      sentences.push(candidate);
    }

    i = end;
    while (i < text.length && /\s/.test(text[i])) {
      i += 1;
    }
    start = i;
    i -= 1;
  }

  const tail = text.slice(start).trim();
  if (tail) {
    sentences.push(tail);
  }

  return sentences;
}

function truncateCleanly(text, maxChars) {
  if (text.length <= maxChars) return text;
  if (maxChars <= 1) return "…".slice(0, maxChars);

  const budget = maxChars - 1;
  let slice = text.slice(0, budget);

  // If we landed mid-word, step back to the previous whitespace boundary.
  if (budget < text.length && !/\s/.test(text[budget])) {
    const lastSpace = slice.search(/\s+\S*$/);
    if (lastSpace > 0) {
      slice = slice.slice(0, lastSpace);
    }
  }

  slice = slice.replace(/[\s,;:—–\-/(]+$/, "").trimEnd();
  if (!slice) {
    slice = text.slice(0, budget).trimEnd();
  }

  return `${slice}…`;
}

/**
 * Extracts meaningful prose paragraphs (> 40 characters) from raw Markdown
 * after stripping non-prose markup and skipping headings, lists, and tables.
 *
 * @param {string} markdown
 * @param {number} [maxParagraphs=1]
 * @returns {string[]}
 */
export function extractReadmeParagraphs(markdown, maxParagraphs = 1) {
  if (typeof markdown !== "string" || !markdown.trim()) {
    return [];
  }

  const limit =
    Number.isFinite(maxParagraphs) && maxParagraphs > 0
      ? Math.floor(maxParagraphs)
      : 1;

  const stripped = stripNonProseMarkup(markdown);
  const blocks = stripped.split(/\n{2,}/);
  const paragraphs = [];

  for (const rawBlock of blocks) {
    const blockLines = rawBlock
      .split("\n")
      .filter((line) => line.trim().length > 0);
    if (blockLines.length === 0) continue;
    if (isSkippableBlock(blockLines)) continue;

    const cleaned = cleanInlineMarkdown(blockLines.join("\n"));
    if (cleaned.length >= MIN_PARAGRAPH_LENGTH) {
      paragraphs.push(cleaned);
      if (paragraphs.length >= limit) break;
    }
  }

  return paragraphs;
}

/**
 * Generates a concise, plain-text TL;DR summary from raw Markdown content
 * entirely on the client side with zero external API calls or dependencies.
 *
 * @param {string} markdown
 * @param {number} [maxSentences=2]
 * @param {number} [maxChars=280]
 * @returns {string}
 */
export function generateReadmeTldr(
  markdown,
  maxSentences = 2,
  maxChars = 280
) {
  if (typeof markdown !== "string" || !markdown.trim()) {
    return DEFAULT_FALLBACK;
  }

  const safeMaxSentences =
    Number.isFinite(maxSentences) && maxSentences > 0
      ? Math.floor(maxSentences)
      : 2;
  const safeMaxChars =
    Number.isFinite(maxChars) && maxChars > 0 ? Math.floor(maxChars) : 280;

  const [chosenParagraph] = extractReadmeParagraphs(markdown, 1);
  if (!chosenParagraph) {
    return DEFAULT_FALLBACK;
  }

  const sentences = splitSentences(chosenParagraph);
  const summary = sentences.slice(0, safeMaxSentences).join(" ").trim();
  if (!summary) {
    return DEFAULT_FALLBACK;
  }

  return truncateCleanly(summary, safeMaxChars);
}

const FORM_ACRONYMS = new Map([
  ["cli", "CLI"],
  ["sdk", "SDK"],
  ["api", "API"],
  ["mcp", "MCP"],
  ["ui", "UI"],
  ["tui", "TUI"],
  ["ide", "IDE"],
  ["gui", "GUI"],
  ["llm", "LLM"],
  ["ai", "AI"],
  ["wasm", "WebAssembly module"],
]);

const FORM_LABELS = new Map([
  ["self-hosted", "self-hosted service"],
  ["cli", "CLI"],
  ["desktop-app", "desktop app"],
  ["web-app", "web app"],
  ["mobile-app", "mobile app"],
  ["agent-skill", "agent skill"],
  ["mcp-server", "MCP server"],
  ["library", "library"],
  ["extension", "extension"],
  ["reference", "reference"],
  ["template", "template"],
  ["model", "model"],
]);

const PLATFORM_LABELS = new Map([
  ["macos", "macOS"],
  ["ios", "iOS"],
  ["windows", "Windows"],
  ["linux", "Linux"],
  ["docker", "Docker"],
  ["android", "Android"],
  ["browser", "web browsers"],
]);

function humanizeSlug(slug) {
  return String(slug || "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatPlatformLabel(platform) {
  const key = String(platform || "").trim().toLowerCase();
  return PLATFORM_LABELS.get(key) || humanizeSlug(platform);
}

function formatFormLabel(form) {
  const key = String(form || "").trim().toLowerCase();
  if (FORM_LABELS.has(key)) return FORM_LABELS.get(key);
  return String(form || "")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => FORM_ACRONYMS.get(part.toLowerCase()) || part.toLowerCase())
    .join(" ");
}

function withArticle(phrase) {
  const trimmed = String(phrase || "").trim();
  if (!trimmed) return "";
  if (/^(?:a|an|the)\s/i.test(trimmed)) return trimmed;
  // Acronyms pronounced with a leading vowel sound.
  const firstWord = trimmed.split(/[\s-]/)[0] || "";
  if (/^(?:API|SDK|LLM|AI|MCP|IDE|SSH|SQL|HTTP|HTML|CSS|URL|XML|OSX)$/i.test(firstWord)) {
    const needsAn = /^(?:API|SDK|LLM|AI|MCP|IDE|SSH|SQL|HTTP|HTML|XML)$/i.test(firstWord);
    return `${needsAn ? "an" : "a"} ${trimmed}`;
  }
  if (/^(?:uni|use|user|util)/i.test(trimmed)) {
    return `a ${trimmed}`;
  }
  const article = /^[aeiou]/i.test(trimmed) ? "an" : "a";
  return `${article} ${trimmed}`;
}

function getRepoDisplayName(repo) {
  if (!repo || typeof repo !== "object") return "This project";
  if (typeof repo.name === "string" && repo.name.trim()) {
    return repo.name.trim();
  }
  const full = String(repo.repo || "").trim();
  if (full.includes("/")) {
    return full.split("/")[1].trim() || full;
  }
  return full || "This project";
}

function formatNameForLead(name) {
  const clean = String(name || "").trim();
  if (!clean) return "This project";
  // Preserve mixed/camelCase/acronym names like OpenClaw, NoModem, GNM;
  // gently capitalize plain all-lowercase names like "freefall" -> "Freefall" or "rattle" -> "Rattle".
  if (/^[a-z][a-z0-9-]*$/.test(clean) && !clean.includes("-")) {
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  return clean;
}

function cleanProseText(value) {
  let text = String(value || "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{203C}\u{2049}\u{200D}\u{FE0F}]/gu, "")
    .replace(/``([^`]+)``/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/`+/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // If a description starts with a non-Latin segment followed by " · " and an English segment, keep the English segment.
  const dotParts = text.split(/\s*[·|]\s*/);
  if (dotParts.length >= 2) {
    const firstHasCjk = /[\u3040-\u30ff\u3400-\u9fff]/.test(dotParts[0]);
    const secondIsLatin = /[A-Za-z]{3,}/.test(dotParts[1]);
    if (firstHasCjk && secondIsLatin) {
      text = dotParts.slice(1).join(" · ").trim();
    }
  }

  // Normalize stray spacing before punctuation and repeated dot runs from raw GitHub descriptions.
  text = text
    .replace(/,\s*\.{2,}\s*\)/g, ")")
    .replace(/,\s*\.{2,}(?=\s|$)/g, ".")
    .replace(/\.{2,}/g, ".")
    .replace(/([\w)\]"'])\s+([.,;:!?])(?=\s|$)/g, "$1$2")
    .replace(/\s{2,}/g, " ")
    .trim();

  return text;
}

function ensureSentencePeriod(sentence) {
  const trimmed = String(sentence || "")
    .trim()
    .replace(/[:;,]+$/, "")
    .replace(/\.{2,}$/, ".")
    .trim();
  if (!trimmed) return "";
  if (/[.!?…]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

function contentTokens(text) {
  return new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
  );
}

function isNearDuplicate(candidate, existingList) {
  const tokensA = contentTokens(candidate);
  if (tokensA.size === 0) return true;

  for (const existing of existingList) {
    const tokensB = contentTokens(existing);
    if (tokensB.size === 0) continue;
    let overlap = 0;
    for (const token of tokensA) {
      if (tokensB.has(token)) overlap += 1;
    }
    const minSize = Math.min(tokensA.size, tokensB.size);
    if (minSize > 0 && overlap / minSize >= 0.72) {
      return true;
    }
  }

  return false;
}

function countWords(text) {
  const clean = String(text || "").trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}

/**
 * Validate whether a TL;DR string is non-empty, meaningful, and not a placeholder or error.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidTldr(value) {
  if (typeof value !== "string") return false;
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length < 20) return false;
  if (clean.toLowerCase() === DEFAULT_FALLBACK.toLowerCase()) return false;
  if (/^(?:error\s*:|failed to |unable to |(?:todo|tbd|n\/a|none|placeholder)(?:\s*[:\-—]|\.(?:\s|$)|$))/i.test(clean)) {
    return false;
  }
  if (/^<[a-z!/]/i.test(clean)) return false;
  return true;
}

function isLanguageSelectorLine(text) {
  const clean = String(text || "").trim();
  if (!clean) return false;
  const separators = (clean.match(/[·|•/]/g) || []).length;
  // Detect lines containing multiple scripts (Latin + Cyrillic/CJK/Hangul/Arabic) separated by dots or pipes.
  const hasCyrillic = /[\u0400-\u04ff]/.test(clean);
  const hasCjk = /[\u3040-\u30ff\u3400-\u9fff]/.test(clean);
  const hasHangul = /[\uac00-\ud7af]/.test(clean);
  const hasArabic = /[\u0600-\u06ff]/.test(clean);
  const nonLatinScripts = [hasCyrillic, hasCjk, hasHangul, hasArabic].filter(Boolean).length;
  if (nonLatinScripts >= 2 && separators >= 2) return true;
  if (separators >= 3) {
    const normalizedWords = clean
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const langHits = normalizedWords.filter((w) => LANGUAGE_NAME_TOKENS.has(w)).length;
    if (langHits >= 3) return true;
  }
  return false;
}

function isNavOrBadgeLine(text) {
  if (isLanguageSelectorLine(text)) return true;
  const pipeCount = (text.match(/\|/g) || []).length;
  const dotCount = (text.match(/·/g) || []).length;
  if (pipeCount >= 2 || dotCount >= 3) {
    const words = text.split(/\s+/).length;
    if (words < 20) return true;
  }
  return false;
}

function stripTrailingCommunityLinks(text) {
  let out = String(text || "");
  // Strip inline "Discord: https://..." or "(https://discord.gg/...)" snippets cleanly.
  out = out.replace(
    /\s*(?:discord|slack|telegram|twitter|x|chat|community|invite)\s*:\s*https?:\/\/\S+\.?/gi,
    ""
  );
  out = out.replace(/\s*\(https?:\/\/\S+\)/gi, "");
  return out.replace(/\s{2,}/g, " ").trim();
}

function isSkippableEditorialSentence(sentence) {
  const trimmed = stripTrailingCommunityLinks(sentence.trim());
  if (!trimmed) return true;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  if (FLUFF_SENTENCE_PATTERN.test(trimmed)) return true;
  if (DEPRECATION_DEPENDENCY_PATTERN.test(trimmed)) return true;
  if (isLanguageSelectorLine(trimmed)) return true;
  // Skip sentences containing dangling README references, invite links, or multiple raw URLs.
  const urlCount = (trimmed.match(/https?:\/\/\S+/gi) || []).length;
  if (urlCount >= 2) return true;
  if (/discord\.(?:gg|com\/invite)|t\.me\/|chat\.whatsapp\.com/i.test(trimmed)) {
    return true;
  }
  if (
    /\b(?:(?:command|section|instructions?|snippet|table|example)s?\s+(?:below|above)|see\s+(?:below|above)|the figures? cover|model cost is an estimate|gpu hours? count|no official cryptocurrency|default endpoint https?:\/\/)/i.test(
      trimmed
    )
  ) {
    return true;
  }
  if (isNavOrBadgeLine(trimmed)) return true;
  // Drop sentences that are almost entirely non-Latin script (keep mixed English lines).
  const latinChars = (trimmed.match(/[A-Za-z]/g) || []).length;
  if (latinChars < 8 && trimmed.length > 10) return true;
  // Allow crisp punchy claims (e.g. "No GPU needed."), skip tiny fragments.
  if (trimmed.length < 18 && !SIGNAL_SENTENCE_PATTERN.test(trimmed)) {
    return true;
  }
  return false;
}

function isLowSignalSlogan(sentence) {
  const clean = sentence.trim().replace(/[.!?]+$/, "");
  const words = countWords(clean);
  if (words > 7) return false;
  if (SIGNAL_SENTENCE_PATTERN.test(clean)) return false;
  // Short noun-phrase taglines like "The Open Standard for Generative UI." or "Turn websites into APIs."
  if (/^(?:the\s+(?:open|modern|simple|ultimate|best)\b|turn\s+\w+\s+into\b)/i.test(clean)) {
    return true;
  }
  return false;
}

function classifyReadmeSection(title) {
  const clean = String(title || "").trim();
  if (!clean) return "overview";
  // Skip non-English duplicate sections when English sections exist.
  if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0400-\u04ff]/.test(clean)) {
    return "skip";
  }
  if (PLANNED_HEADING_PATTERN.test(clean)) return "planned";
  if (SKIP_SECTION_HEADING_PATTERN.test(clean)) return "skip";
  if (PROBLEM_HEADING_PATTERN.test(clean)) return "problem";
  if (HOW_IT_WORKS_HEADING_PATTERN.test(clean)) return "howItWorks";
  if (AUDIENCE_HEADING_PATTERN.test(clean)) return "audience";
  if (FEATURES_HEADING_PATTERN.test(clean)) return "features";
  if (OVERVIEW_HEADING_PATTERN.test(clean)) return "overview";
  return "other";
}

function cleanBulletFeature(rawLine) {
  const trimmed = rawLine.trim();
  // Explicitly skip unchecked task-list items (- [ ] ...) because they represent planned/unimplemented work.
  if (/^[-*+]\s+\[\s\]\s+/.test(trimmed)) return "";
  let body = trimmed
    .replace(/^[-*+•]\s+(?:\[[xX]\]\s+)?/, "")
    .replace(/^\d+[.)]\s+/, "")
    .trim();
  body = cleanInlineMarkdown(body);
  body = cleanProseText(stripTrailingCommunityLinks(body));
  if (!body || body.length < 12) return "";
  if (isLanguageSelectorLine(body)) return "";
  if (isSkippableEditorialSentence(body) && body.length < 24) return "";
  if (PLANNED_INLINE_PATTERN.test(body)) return "";
  // Drop install/command-only bullets.
  if (/^(?:npm|pnpm|yarn|bun|pip|pipx|uv|cargo|brew|apt|go install|docker run|curl|wget|git clone)\s/i.test(body)) {
    return "";
  }
  // Drop raw URL-only or "See docs" bullets.
  if (/^(?:https?:\/\/|see |read |check |visit |join |star |follow )/i.test(body)) {
    return "";
  }
  return body.replace(/[.!?]+$/, "").trim();
}

function trimTrailingStopwords(phrase) {
  return String(phrase || "")
    .replace(/[\s,;:—–\-/(]+$/, "")
    .replace(/\s+(?:and|or|but|for|with|in|on|at|to|of|the|a|an|that|which|from|by|as)$/i, "")
    .replace(/[\s,;:—–\-/(]+$/, "")
    .trim();
}

function shortFeaturePhrase(bullet, includeDetail = false) {
  const clean = String(bullet || "").trim();
  if (!clean) return "";
  // Prefer a concise "Label: description" or "Label - description" lead-in when present.
  // Never split inside hyphenated words like "Zero-config".
  const sepMatch = clean.match(/^([^:]{3,42}?)(?::\s+|\s+[—–-]\s+)(.+)$/);
  if (sepMatch) {
    const label = sepMatch[1].trim();
    const rest = sepMatch[2].trim().split(/;\s+/)[0].replace(/[.!?]+$/, "").trim();
    if (label && rest && countWords(label) <= 5) {
      if (includeDetail && countWords(rest) <= 12) {
        return `${label} (${rest})`;
      }
      return label;
    }
  }
  const firstClause = clean.split(/[;.]\s/)[0].trim();
  if (countWords(firstClause) <= 10) {
    return trimTrailingStopwords(firstClause);
  }
  // Never emit a dangling partial clause; skip overly verbose unlabelled bullets.
  return "";
}

function extractStructuredReadme(markdown, repoName = "") {
  const buckets = {
    overview: [],
    problem: [],
    howItWorks: [],
    features: [],
    audience: [],
    other: [],
    featureBullets: [],
    workflowBullets: [],
    audienceBullets: [],
    hasPlannedSection: false,
  };

  if (typeof markdown !== "string" || !markdown.trim()) {
    return buckets;
  }

  const stripped = stripNonProseMarkup(markdown);
  const lines = stripped.split("\n");
  let currentRole = "overview";
  let currentBlock = [];
  let seenH1 = false;
  const lowerRepoName = String(repoName || "").trim().toLowerCase();

  const flushBlock = () => {
    if (currentBlock.length === 0) return;
    const blockLines = currentBlock.filter((line) => line.trim().length > 0);
    currentBlock = [];
    if (blockLines.length === 0) return;
    if (currentRole === "skip" || currentRole === "planned") return;

    const unwrapped = blockLines
      .map((line) => line.replace(/^[ \t]*>[ \t]?/, ""))
      .map((line) =>
        line.replace(/^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i, "")
      )
      .filter((line) => line.trim().length > 0);

    if (unwrapped.length === 0) return;
    if (isTableBlock(unwrapped)) return;

    if (isListBlock(unwrapped)) {
      const isNumberedList = unwrapped.every((l) => /^\s*\d+[.)]\s+/.test(l));
      if (currentRole === "howItWorks" || (currentRole === "overview" && isNumberedList)) {
        for (const item of unwrapped) {
          const cleaned = cleanBulletFeature(item);
          if (cleaned && buckets.workflowBullets.length < 6) {
            buckets.workflowBullets.push(cleaned);
          }
        }
      } else if (currentRole === "features" || currentRole === "overview") {
        for (const item of unwrapped) {
          const cleaned = cleanBulletFeature(item);
          if (cleaned && buckets.featureBullets.length < 8) {
            buckets.featureBullets.push(cleaned);
          }
        }
      } else if (currentRole === "audience") {
        for (const item of unwrapped) {
          const cleaned = cleanBulletFeature(item);
          if (cleaned && buckets.audienceBullets.length < 4) {
            buckets.audienceBullets.push(cleaned);
          }
        }
      }
      return;
    }

    const cleanedPara = cleanProseText(
      stripTrailingCommunityLinks(cleanInlineMarkdown(unwrapped.join("\n")))
    );
    if (cleanedPara.length < MIN_PARAGRAPH_LENGTH) return;
    if (isNavOrBadgeLine(cleanedPara)) return;

    const target = buckets[currentRole] || buckets.other;
    for (const sentence of splitSentences(cleanedPara)) {
      const cleanSentence = stripTrailingCommunityLinks(sentence);
      if (isSkippableEditorialSentence(cleanSentence)) continue;
      // Keep planned inline statements out of implemented summaries.
      if (PLANNED_INLINE_PATTERN.test(cleanSentence)) continue;
      target.push(cleanSentence);
    }
  };

  for (const line of lines) {
    const headingMatch = line.match(/^[ \t]{0,3}(#{1,6})[ \t]+(.+?)[ \t]*$/);
    if (headingMatch) {
      flushBlock();
      const level = headingMatch[1].length;
      const title = cleanInlineMarkdown(headingMatch[2]).replace(/#+$/, "").trim();
      const role = classifyReadmeSection(title);
      const isTitleHeading =
        level === 1 &&
        !seenH1 &&
        role === "other";
      const matchesRepoName =
        lowerRepoName &&
        role === "other" &&
        title.toLowerCase().includes(lowerRepoName);
      if (level === 1) seenH1 = true;
      if (role === "planned") buckets.hasPlannedSection = true;
      currentRole = isTitleHeading || matchesRepoName ? "overview" : role;
      continue;
    }

    if (!line.trim()) {
      flushBlock();
    } else {
      currentBlock.push(line);
    }
  }
  flushBlock();

  return buckets;
}

function normalizeLeadSentence(sentence, leadName, rawRepoName) {
  const trimmed = ensureSentencePeriod(cleanProseText(sentence));
  if (!trimmed) return "";

  const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const nameVariants = Array.from(
    new Set([leadName, rawRepoName].filter(Boolean))
  );

  // If sentence starts with "Name: description", turn into "Name is description" when it reads like a noun phrase.
  for (const variant of nameVariants) {
    const colonRe = new RegExp(`^${escapeRegex(variant)}\\s*:\\s*(.+)$`, "i");
    const colonMatch = trimmed.match(colonRe);
    if (colonMatch) {
      const rest = colonMatch[1].trim();
      const restWithArticle = /^(?:a|an|the|open-source|self-hosted|fast|modern|lightweight|tiny|simple|minimal|research|local|pure|cross-platform|free)\b/i.test(
        rest
      )
        ? `is ${rest.charAt(0).toLowerCase()}${rest.slice(1)}`
        : `is ${rest}`;
      return `${leadName} ${restWithArticle}`;
    }

    const startRe = new RegExp(`^${escapeRegex(variant)}\\b`, "i");
    if (startRe.test(trimmed)) {
      return `${leadName}${trimmed.slice(variant.length)}`;
    }
  }

  // Lowercase leading adjective/article when prefixing "{leadName} is ...".
  if (
    /^(?:A|An|The)\s/i.test(trimmed)
  ) {
    const lowerRest = `${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
    // Avoid "Freefall is the #1 open-source alternative..." fluff -> trim "#1 "
    const deHyped = lowerRest.replace(/^the #1\s+/i, "an ");
    return `${leadName} is ${deHyped}`;
  }

  if (
    /^(?:Open-source|Open source|Self-hosted|Fast|Modern|Lightweight|Tiny|Simple|Minimal|Research|Local|Pure(?:-[A-Za-z]+)?|Cross-platform|Free|Curated|Ultra-low-latency|Real-time|Zero-config|Zero-dependency)\b/i.test(
      trimmed
    )
  ) {
    const lowerRest = `${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
    return `${leadName} is ${withArticle(lowerRest)}`;
  }

  return `${leadName} — ${trimmed}`;
}

function splitLeadName(text, candidates) {
  const trimmed = String(text || "").trim();
  for (const candidate of candidates) {
    if (!candidate) continue;
    const lowerText = trimmed.toLowerCase();
    const lowerCand = candidate.toLowerCase();
    if (lowerText.startsWith(lowerCand)) {
      const nextChar = trimmed[candidate.length] || "";
      if (!nextChar || /[\s,.:;—–-]/.test(nextChar)) {
        return {
          leadName: trimmed.slice(0, candidate.length),
          body: trimmed.slice(candidate.length),
        };
      }
    }
  }
  return { leadName: "", body: trimmed };
}

function buildMetadataContextSentence(repo, combinedLower) {
  const parts = [];
  const language = repo?.language ? String(repo.language).trim() : "";
  const forms = Array.isArray(repo?.forms)
    ? repo.forms.slice(0, 2).map(formatFormLabel).filter(Boolean)
    : [];
  const platforms = Array.isArray(repo?.platforms)
    ? repo.platforms.slice(0, 3).map(formatPlatformLabel).filter(Boolean)
    : [];

  const mentionsLang =
    language && combinedLower.includes(language.toLowerCase());
  const missingForms = forms.filter(
    (f) => !combinedLower.includes(f.toLowerCase())
  );
  const missingPlatforms = platforms.filter(
    (p) => !combinedLower.includes(p.toLowerCase())
  );

  if (!mentionsLang && language && missingForms.length > 0) {
    parts.push(`${withArticle(missingForms.join(" / "))} built in ${language}`);
  } else if (!mentionsLang && language) {
    parts.push(`written in ${language}`);
  } else if (missingForms.length > 0) {
    parts.push(`available as ${withArticle(missingForms.join(" / "))}`);
  }

  if (parts.length > 0) {
    const platSuffix =
      missingPlatforms.length > 0
        ? ` for ${missingPlatforms.join(", ")}`
        : "";
    return `It is ${parts.join(" ")}${platSuffix}.`;
  }

  if (missingPlatforms.length > 0) {
    return `Supports ${missingPlatforms.join(", ")}.`;
  }

  return "";
}

function buildSignalContextSentence(signals, combinedLower) {
  if (!signals || typeof signals !== "object") return "";
  const manifests = signals.manifests && typeof signals.manifests === "object"
    ? Object.keys(signals.manifests)
    : [];
  const runtimeHints = [];
  if (manifests.includes("Cargo.toml") && !combinedLower.includes("cargo") && !combinedLower.includes("rust")) {
    runtimeHints.push("Cargo/Rust");
  }
  if (
    (manifests.includes("Dockerfile") || manifests.includes("docker-compose.yml") || manifests.includes("compose.yml")) &&
    !combinedLower.includes("docker")
  ) {
    runtimeHints.push("Docker");
  }
  if (manifests.includes("pyproject.toml") && !combinedLower.includes("python")) {
    runtimeHints.push("Python");
  }
  if (manifests.includes("go.mod") && !/\bgo\b|golang/.test(combinedLower)) {
    runtimeHints.push("Go");
  }
  if (runtimeHints.length === 0) return "";
  return `Repository includes ${runtimeHints.slice(0, 2).join(" and ")} configuration.`;
}

function formatFeatureListSentence(bullets, existingList, includeDetail = false) {
  const unique = [];
  for (const raw of bullets || []) {
    const phrase = shortFeaturePhrase(raw, includeDetail);
    if (!phrase || phrase.length < 4) continue;
    if (isNearDuplicate(phrase, [...existingList, ...unique])) continue;
    unique.push(phrase.replace(/\.+$/, ""));
    if (unique.length >= (includeDetail ? 3 : 4)) break;
  }
  if (unique.length === 0) return "";
  if (unique.length === 1) {
    return ensureSentencePeriod(`Key capabilities include ${unique[0]}`);
  }
  if (unique.length === 2) {
    return ensureSentencePeriod(`Key capabilities include ${unique[0]} and ${unique[1]}`);
  }
  const head = unique.slice(0, -1).join(", ");
  return ensureSentencePeriod(`Key capabilities include ${head}, and ${unique[unique.length - 1]}`);
}

function formatWorkflowSentence(steps, existingList) {
  const cleanSteps = [];
  for (const raw of steps || []) {
    const step = String(raw || "").trim().replace(/\.+$/, "");
    if (!step || step.length < 10) continue;
    if (isNearDuplicate(step, existingList)) continue;
    cleanSteps.push(step.charAt(0).toLowerCase() + step.slice(1));
    if (cleanSteps.length >= 3) break;
  }
  if (cleanSteps.length < 2) return "";
  return ensureSentencePeriod(`Workflow: ${cleanSteps.join(", then ")}`);
}

function trimToWordAndCharBudget(sentences, maxWords, maxChars) {
  const kept = [];
  let runningText = "";
  for (const raw of sentences) {
    const s = ensureSentencePeriod(raw);
    if (!s) continue;
    const candidate = runningText ? `${runningText} ${s}` : s;
    const words = countWords(candidate);
    if (words <= maxWords && candidate.length <= maxChars) {
      kept.push(s);
      runningText = candidate;
    } else if (kept.length === 0) {
      const charBudget = Math.min(maxChars, maxWords * 8);
      kept.push(truncateCleanly(s, charBudget));
      break;
    } else if (kept.length < 2) {
      const remainingChars = maxChars - runningText.length - 1;
      if (remainingChars > 60) {
        kept.push(truncateCleanly(s, remainingChars));
      }
      break;
    } else {
      break;
    }
  }
  return kept;
}

/**
 * Builds an editorial, factual multi-sentence TL;DR targeting 100-160 words
 * when verified README prose/features exist, while staying strictly grounded
 * in repository metadata, README sections, and optional manifest signals.
 * Never fabricates or pads missing facts; never mixes unchecked/roadmap items
 * into implemented capabilities.
 *
 * @param {{ markdown?: string, repo?: any, signals?: any, maxChars?: number, minWords?: number, maxWords?: number }} params
 * @returns {{ leadName: string, body: string, text: string }}
 */
export function buildEditorialTldr({
  markdown = "",
  repo = null,
  signals = null,
  maxChars = DEFAULT_EDITORIAL_MAX_CHARS,
  minWords = DEFAULT_EDITORIAL_MIN_WORDS,
  maxWords = DEFAULT_EDITORIAL_MAX_WORDS,
} = {}) {
  const safeRepo = repo && typeof repo === "object" ? repo : {};
  const rawName = getRepoDisplayName(safeRepo);
  const displayName = formatNameForLead(rawName);
  const nameCandidates = Array.from(new Set([displayName, rawName]));

  // 1. Preserve valid curated or README-backed breakdown TL;DR when present.
  // Allow metadata-only fallback TL;DRs to upgrade when a real README is provided.
  const curated =
    typeof safeRepo.breakdown?.tldr === "string"
      ? safeRepo.breakdown.tldr.trim()
      : "";
  const tldrSource =
    typeof safeRepo.breakdown?.tldr_source === "string"
      ? safeRepo.breakdown.tldr_source.trim().toLowerCase()
      : "";
  const hasIncomingMarkdown = typeof markdown === "string" && markdown.trim().length > 0;
  const canUseStoredTldr =
    isValidTldr(curated) && !(tldrSource === "metadata" && hasIncomingMarkdown);
  if (canUseStoredTldr) {
    const { leadName, body } = splitLeadName(curated, nameCandidates);
    return { leadName, body, text: curated };
  }

  const safeMaxChars =
    Number.isFinite(maxChars) && maxChars > 0
      ? Math.floor(maxChars)
      : DEFAULT_EDITORIAL_MAX_CHARS;
  const safeMinWords =
    Number.isFinite(minWords) && minWords > 0
      ? Math.floor(minWords)
      : DEFAULT_EDITORIAL_MIN_WORDS;
  const safeMaxWords =
    Number.isFinite(maxWords) && maxWords >= 40
      ? Math.floor(maxWords)
      : DEFAULT_EDITORIAL_MAX_WORDS;

  const license = safeRepo.license ? String(safeRepo.license).trim() : "";
  const licenseSentence = license ? `License: ${license}.` : "";
  const licenseWords = licenseSentence ? countWords(licenseSentence) : 0;
  const licenseReserve = licenseSentence ? licenseSentence.length + 1 : 0;
  const bodyCharBudget = Math.max(120, safeMaxChars - licenseReserve);
  const bodyWordBudget = Math.max(30, safeMaxWords - licenseWords);

  // 2. Gather clean, verified sentences from metadata and section-aware README extraction.
  const descClean = cleanProseText(
    stripTrailingCommunityLinks(safeRepo.description || "")
  );
  const lineClean = cleanProseText(
    stripTrailingCommunityLinks(safeRepo.line || "")
  );
  const descSentences = descClean
    ? splitSentences(descClean).filter((s) => !isSkippableEditorialSentence(s))
    : [];
  const lineSentences = lineClean
    ? splitSentences(lineClean).filter((s) => !isSkippableEditorialSentence(s))
    : [];
  const metaSentences =
    descSentences.length > 0 ? descSentences : lineSentences;

  const structured = extractStructuredReadme(markdown, rawName);

  // Choose the strongest lead sentence (what it does):
  // prefer the README's opening sentence when it names the repo and is richer than the metadata description.
  const firstMeta = metaSentences[0] || "";
  const firstReadme = structured.overview[0] || "";
  const readmeNamesRepo =
    firstReadme && firstReadme.toLowerCase().includes(rawName.toLowerCase());
  const useReadmeLead =
    firstReadme &&
    (!firstMeta || (readmeNamesRepo && firstReadme.length >= firstMeta.length));
  const leadSource = useReadmeLead ? firstReadme : firstMeta || firstReadme;

  const chosen = [];
  if (leadSource) {
    chosen.push(normalizeLeadSentence(leadSource, displayName, rawName));
  }

  // Order verified follow-ups so summaries cover:
  // overview context -> problem solved -> how it works -> implemented features -> who should use it -> remaining signals.
  const remainingMeta = useReadmeLead ? metaSentences : metaSentences.slice(1);
  const remainingOverview = useReadmeLead
    ? structured.overview.slice(1)
    : structured.overview;

  const candidateGroups = [
    ...remainingMeta,
    ...remainingOverview.slice(0, 4),
    ...structured.problem.slice(0, 2),
    ...structured.howItWorks.slice(0, 2),
    ...structured.audience.slice(0, 2),
    ...structured.other.filter((s) => SIGNAL_SENTENCE_PATTERN.test(s)).slice(0, 2),
  ];

  // Filter duplicates, low-signal slogans, and fluff.
  const orderedFollowups = [];
  for (const raw of candidateGroups) {
    const sentence = ensureSentencePeriod(cleanProseText(stripTrailingCommunityLinks(raw)));
    if (!sentence) continue;
    if (isSkippableEditorialSentence(sentence)) continue;
    if (isLowSignalSlogan(sentence) && (remainingOverview.length > 0 || structured.problem.length > 0)) {
      continue;
    }
    if (isNearDuplicate(sentence, [...chosen, ...orderedFollowups])) continue;
    orderedFollowups.push(sentence);
  }

  // Add prose sentences up to the target budget, reserving room for feature/workflow bullets if present.
  const hasFeatureBullets = structured.featureBullets.length > 0;
  const hasWorkflowBullets = structured.workflowBullets.length >= 2;
  const reserveWords = (hasFeatureBullets ? 24 : 0) + (hasWorkflowBullets ? 26 : 0);
  const proseWordCap = reserveWords > 0 ? Math.max(55, bodyWordBudget - reserveWords) : bodyWordBudget;

  for (const extra of orderedFollowups) {
    if (chosen.length >= 7) break;
    const tentative = [...chosen, extra].join(" ");
    if (
      countWords(tentative) <= proseWordCap &&
      tentative.length <= bodyCharBudget
    ) {
      chosen.push(extra);
    } else if (chosen.length < 2) {
      const remaining = bodyCharBudget - chosen.join(" ").length - 1;
      if (remaining > 60) {
        chosen.push(truncateCleanly(extra, remaining));
      }
      break;
    }
  }

  // Keep remaining verified overview sentences adjacent before appending feature/workflow summaries,
  // so short follow-up clauses (e.g. "Do not use them in production.") never lose their antecedent.
  if (structured.overview.length > 1) {
    const remaining = remainingOverview.slice(0, 8);
    for (const raw of remaining) {
      if (chosen.length >= 8) break;
      const sentence = ensureSentencePeriod(cleanProseText(stripTrailingCommunityLinks(raw)));
      if (!sentence || isSkippableEditorialSentence(sentence) || isLowSignalSlogan(sentence)) {
        continue;
      }
      if (isNearDuplicate(sentence, chosen)) continue;
      const tentative = [...chosen, sentence].join(" ");
      if (countWords(tentative) <= proseWordCap && tentative.length <= bodyCharBudget) {
        chosen.push(sentence);
      }
    }
  }

  // Pull verified workflow steps (how it works) from numbered README lists.
  if (hasWorkflowBullets && countWords(chosen.join(" ")) < safeMinWords) {
    const workflowSentence = formatWorkflowSentence(
      structured.workflowBullets,
      chosen
    );
    if (workflowSentence) {
      const tentative = [...chosen, workflowSentence].join(" ");
      if (
        countWords(tentative) <= bodyWordBudget &&
        tentative.length <= bodyCharBudget
      ) {
        chosen.push(workflowSentence);
      }
    }
  }

  // Pull verified implemented feature bullets when README provides them and summary is under target length.
  if (
    hasFeatureBullets &&
    countWords(chosen.join(" ")) < safeMinWords
  ) {
    const includeDetail = countWords(chosen.join(" ")) < safeMinWords - 12;
    const detailedSentence = includeDetail
      ? formatFeatureListSentence(structured.featureBullets, chosen, true)
      : "";
    const compactSentence = formatFeatureListSentence(
      structured.featureBullets,
      chosen,
      false
    );
    const candidates = [detailedSentence, compactSentence].filter(Boolean);
    for (const featureSentence of candidates) {
      const tentative = [...chosen, featureSentence].join(" ");
      if (
        countWords(tentative) <= bodyWordBudget &&
        tentative.length <= bodyCharBudget
      ) {
        chosen.push(featureSentence);
        break;
      }
    }
  }

  // Add remaining overview/other verified sentences if still meaningfully under target (never padding).
  if (countWords(chosen.join(" ")) < safeMinWords) {
    const extraVerified = [
      ...remainingOverview.slice(4),
      ...structured.features.slice(0, 3),
      ...structured.other.slice(0, 3),
    ];
    for (const raw of extraVerified) {
      if (chosen.length >= 8) break;
      const sentence = ensureSentencePeriod(cleanProseText(stripTrailingCommunityLinks(raw)));
      if (!sentence || isSkippableEditorialSentence(sentence) || isLowSignalSlogan(sentence)) {
        continue;
      }
      if (isNearDuplicate(sentence, chosen)) continue;
      const tentative = [...chosen, sentence].join(" ");
      if (
        countWords(tentative) <= bodyWordBudget &&
        tentative.length <= bodyCharBudget
      ) {
        chosen.push(sentence);
      }
      if (countWords(chosen.join(" ")) >= safeMinWords) break;
    }
  }

  // 3. Add concise grounded metadata context when README is absent or sparse.
  let bodyText = trimToWordAndCharBudget(chosen, bodyWordBudget, bodyCharBudget)
    .join(" ")
    .trim();

  if (!bodyText) {
    const category = safeRepo.subarea
      ? humanizeSlug(safeRepo.subarea).toLowerCase()
      : safeRepo.area
        ? humanizeSlug(safeRepo.area).toLowerCase()
        : "open-source";
    const langPart = safeRepo.language ? ` built with ${safeRepo.language}` : "";
    bodyText = `${displayName} is a ${category} project${langPart}.`;
  } else {
    const combinedLower = bodyText.toLowerCase();
    const alts = Array.isArray(safeRepo.alternativeTo)
      ? safeRepo.alternativeTo.slice(0, 3).filter(Boolean)
      : [];
    if (
      alts.length > 0 &&
      !alts.some((alt) => combinedLower.includes(alt.toLowerCase())) &&
      bodyText.length < bodyCharBudget - 60 &&
      countWords(bodyText) + 4 + alts.length <= bodyWordBudget
    ) {
      bodyText = `${bodyText} Open-source alternative to ${alts.join(", ")}.`;
    }

    if (
      countWords(bodyText) < safeMinWords &&
      bodyText.length < bodyCharBudget - 50
    ) {
      const ctx = buildMetadataContextSentence(safeRepo, bodyText.toLowerCase());
      if (
        ctx &&
        bodyText.length + ctx.length + 1 <= bodyCharBudget &&
        countWords(`${bodyText} ${ctx}`) <= bodyWordBudget
      ) {
        bodyText = `${bodyText} ${ctx}`;
      }
    }

    if (
      signals &&
      countWords(bodyText) < safeMinWords &&
      bodyText.length < bodyCharBudget - 50
    ) {
      const sigCtx = buildSignalContextSentence(signals, bodyText.toLowerCase());
      if (
        sigCtx &&
        bodyText.length + sigCtx.length + 1 <= bodyCharBudget &&
        countWords(`${bodyText} ${sigCtx}`) <= bodyWordBudget
      ) {
        bodyText = `${bodyText} ${sigCtx}`;
      }
    }
  }

  bodyText = truncateCleanly(bodyText, bodyCharBudget);

  // 4. Append "License: <license>." at the end unless already mentioned.
  const hasLicenseMention =
    license &&
    new RegExp(
      `license\\s*[:\\-]\\s*${license.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|\\b${license.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[- ]licens`,
      "i"
    ).test(bodyText);
  const fullText =
    licenseSentence && !hasLicenseMention
      ? `${bodyText} ${licenseSentence}`
      : bodyText;

  const { leadName, body } = splitLeadName(fullText, nameCandidates);
  return { leadName, body, text: fullText };
}
