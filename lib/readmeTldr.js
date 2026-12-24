const DEFAULT_FALLBACK = "No summary available.";
const MIN_PARAGRAPH_LENGTH = 41; // strictly > 40 characters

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
  /^(?:welcome to|star (?:this|us)|if you (?:like|enjoy|find) this|please (?:star|consider|read)|follow us|join our|read the (?:full )?docs|see (?:the )?(?:documentation|docs|examples)|check out (?:our|the)|table of contents|contributions? (?:are )?welcome|made with |built with ❤️|pull requests? (?:are )?welcome|sponsor this|support (?:this|the) project|click here|demo video|watch the|screenshot|preview|copyright\s|\(c\)|all rights reserved|licensed under the|security\s*:|disclaimer\s*:|official downloads?)/i;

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

function humanizeSlug(slug) {
  return String(slug || "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatFormLabel(form) {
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
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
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

  return text;
}

function ensureSentencePeriod(sentence) {
  const trimmed = String(sentence || "").trim();
  if (!trimmed) return "";
  if (/[.!?]$/.test(trimmed)) return trimmed;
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

function isNavOrBadgeLine(text) {
  const pipeCount = (text.match(/\|/g) || []).length;
  const dotCount = (text.match(/·/g) || []).length;
  if (pipeCount >= 2 || dotCount >= 3) {
    const words = text.split(/\s+/).length;
    if (words < 20) return true;
  }
  return false;
}

function isSkippableEditorialSentence(sentence) {
  const trimmed = sentence.trim();
  if (!trimmed) return true;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  if (FLUFF_SENTENCE_PATTERN.test(trimmed)) return true;
  // Skip sentences containing dangling README references or multiple raw URLs (e.g. download advisories).
  const urlCount = (trimmed.match(/https?:\/\/\S+/gi) || []).length;
  if (urlCount >= 2) return true;
  if (
    /\b(?:(?:command|section|instructions?|snippet|table|example)s?\s+(?:below|above)|see\s+(?:below|above)|sha256sums?|checksum)\b/i.test(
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
    ? repo.platforms.slice(0, 3).map(humanizeSlug).filter(Boolean)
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

/**
 * Builds an editorial, Sculta-style multi-sentence TL;DR for any repository
 * using curated breakdown copy if available, otherwise combining the fetched
 * README prose with normalized repository metadata (zero external APIs).
 *
 * @param {{ markdown?: string, repo?: any, maxChars?: number }} params
 * @returns {{ leadName: string, body: string, text: string }}
 */
export function buildEditorialTldr({
  markdown = "",
  repo = null,
  maxChars = 560,
} = {}) {
  const safeRepo = repo && typeof repo === "object" ? repo : {};
  const rawName = getRepoDisplayName(safeRepo);
  const displayName = formatNameForLead(rawName);
  const nameCandidates = Array.from(new Set([displayName, rawName]));

  // 1. Preserve curated editorial breakdown TL;DR when present.
  const curated =
    typeof safeRepo.breakdown?.tldr === "string"
      ? safeRepo.breakdown.tldr.trim()
      : "";
  if (curated) {
    const { leadName, body } = splitLeadName(curated, nameCandidates);
    return { leadName, body, text: curated };
  }

  const safeMaxChars =
    Number.isFinite(maxChars) && maxChars > 0 ? Math.floor(maxChars) : 560;
  const license = safeRepo.license ? String(safeRepo.license).trim() : "";
  const licenseSentence = license ? `License: ${license}.` : "";
  const licenseReserve = licenseSentence ? licenseSentence.length + 1 : 0;
  const bodyBudget = Math.max(120, safeMaxChars - licenseReserve);

  // 2. Gather clean sentences from repo metadata description/line and fetched README paragraphs.
  const metaDesc = cleanProseText(safeRepo.description || safeRepo.line || "");
  const metaSentences = metaDesc
    ? splitSentences(metaDesc).filter((s) => !isSkippableEditorialSentence(s))
    : [];

  const readmeParagraphs = extractReadmeParagraphs(markdown, 5);
  const readmeSentences = [];
  for (const para of readmeParagraphs) {
    const cleanedPara = cleanProseText(para);
    if (!cleanedPara || isNavOrBadgeLine(cleanedPara)) continue;
    for (const sentence of splitSentences(cleanedPara)) {
      if (!isSkippableEditorialSentence(sentence)) {
        readmeSentences.push(sentence);
      }
    }
  }

  const chosen = [];

  // Choose the strongest lead sentence:
  // prefer the README's opening sentence when it names the repo and is richer than the GitHub description.
  const firstMeta = metaSentences[0] || "";
  const firstReadme = readmeSentences[0] || "";
  const readmeNamesRepo =
    firstReadme && firstReadme.toLowerCase().includes(rawName.toLowerCase());
  const useReadmeLead =
    firstReadme &&
    (!firstMeta || (readmeNamesRepo && firstReadme.length >= firstMeta.length));
  const leadSource = useReadmeLead ? firstReadme : firstMeta || firstReadme;

  if (leadSource) {
    chosen.push(normalizeLeadSentence(leadSource, displayName, rawName));
  }

  // Append non-duplicate sentences from metadata first (skip lead), then README prose.
  const remainingMeta = useReadmeLead ? metaSentences : metaSentences.slice(1);
  const remainingReadme = useReadmeLead ? readmeSentences.slice(1) : readmeSentences;
  const allFollowups = [...remainingMeta, ...remainingReadme];

  // Keep reading order while adding up to 4 informative follow-up sentences.
  // If we still have room, scan further for high-signal sentences (metrics, runtime, comparisons, platforms).
  const maxBodySentences = 6;
  const selectedExtras = [];
  const deferredSignals = [];

  for (let i = 0; i < allFollowups.length; i += 1) {
    const raw = allFollowups[i];
    const sentence = ensureSentencePeriod(cleanProseText(raw));
    if (!sentence) continue;
    if (isNearDuplicate(sentence, [...chosen, ...selectedExtras])) continue;

    if (selectedExtras.length < 3 && i < 6) {
      selectedExtras.push(sentence);
    } else if (
      SIGNAL_SENTENCE_PATTERN.test(sentence) &&
      deferredSignals.length < 3
    ) {
      deferredSignals.push(sentence);
    }
  }

  for (const extra of [...selectedExtras, ...deferredSignals]) {
    if (chosen.length >= maxBodySentences) break;
    if (isNearDuplicate(extra, chosen)) continue;
    const nextLength = [...chosen, extra].join(" ").length;
    if (nextLength <= bodyBudget) {
      chosen.push(extra);
    } else if (chosen.length < 2) {
      // Allow a truncated second sentence so the summary stays informative.
      const remaining = bodyBudget - chosen.join(" ").length - 1;
      if (remaining > 60) {
        chosen.push(truncateCleanly(extra, remaining));
      }
      break;
    }
  }

  // 3. Add concise fallback metadata if README wasn't loaded or is sparse.
  let bodyText = chosen.join(" ").trim();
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
      bodyText.length < bodyBudget - 60
    ) {
      bodyText = `${bodyText} Open-source alternative to ${alts.join(", ")}.`;
    }

    if (bodyText.length < 240 && bodyText.length < bodyBudget - 50) {
      const ctx = buildMetadataContextSentence(safeRepo, bodyText.toLowerCase());
      if (ctx && bodyText.length + ctx.length + 1 <= bodyBudget) {
        bodyText = `${bodyText} ${ctx}`;
      }
    }
  }

  bodyText = truncateCleanly(bodyText, bodyBudget);

  // 4. Append "License: <license>." at the end unless already mentioned.
  const hasLicenseMention =
    license &&
    new RegExp(`license\\s*[:\\-]\\s*${license.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|\\b${license.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[- ]licens`, "i").test(
      bodyText
    );
  const fullText =
    licenseSentence && !hasLicenseMention
      ? `${bodyText} ${licenseSentence}`
      : bodyText;

  const { leadName, body } = splitLeadName(fullText, nameCandidates);
  return { leadName, body, text: fullText };
}
