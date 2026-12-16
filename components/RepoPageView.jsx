"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  calculateHeat,
  evaluateSignals,
  formatCompactNumber,
  formatNumber,
  formatRelativeTime,
  formatSlugTitle,
  getActivityStatus,
  getAreaMeta,
  getInstallCommands,
  rewriteMarkdownUrl,
  splitRepoName,
} from "@/lib/repos";

const readmeCache = new Map();

async function fetchRepoReadme(owner, repoName, signal) {
  const cacheKey = `${owner}/${repoName}`.toLowerCase();
  if (readmeCache.has(cacheKey)) {
    return readmeCache.get(cacheKey);
  }

  const candidates = [
    {
      branch: "HEAD",
      url: `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/HEAD/README.md`,
    },
    {
      branch: "main",
      url: `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/main/README.md`,
    },
    {
      branch: "master",
      url: `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/master/README.md`,
    },
    {
      branch: "HEAD",
      url: `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/HEAD/readme.md`,
    },
  ];

  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate.url, { signal });
      if (res.ok) {
        const text = await res.text();
        const result = { content: text, branch: candidate.branch };
        readmeCache.set(cacheKey, result);
        return result;
      }
    } catch (err) {
      if (err?.name === "AbortError") throw err;
    }
  }

  throw new Error("README.md not found on HEAD, main, or master.");
}

export default function RepoPageView({ repo }) {
  const { closeRepo, isSaved, toggleSaved, setSearchQuery } = useRepos();
  const [methodSelection, setMethodSelection] = useState({
    repo: null,
    method: null,
  });
  const [copiedKey, setCopiedKey] = useState(null);
  const [readmeState, setReadmeState] = useState({
    repo: null,
    status: "idle",
    content: "",
    branch: "HEAD",
    error: "",
  });

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeRepo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeRepo]);

  useEffect(() => {
    if (!repo?.repo) return undefined;
    const { owner, name } = splitRepoName(repo.repo);
    if (!owner || !name) return undefined;

    const controller = new AbortController();
    const targetRepo = repo.repo;

    fetchRepoReadme(owner, name, controller.signal)
      .then(({ content, branch }) => {
        setReadmeState({
          repo: targetRepo,
          status: "loaded",
          content,
          branch,
          error: "",
        });
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setReadmeState({
          repo: targetRepo,
          status: "error",
          content: "",
          branch: "HEAD",
          error: err?.message || "Could not load README.md.",
        });
      });

    return () => controller.abort();
  }, [repo]);

  const installMeta = useMemo(
    () => (repo ? getInstallCommands(repo.repo, repo.language) : null),
    [repo]
  );

  const markdownComponents = useMemo(() => {
    if (!repo?.repo) return {};
    const { owner, name } = splitRepoName(repo.repo);
    const branch = readmeState.repo === repo.repo ? readmeState.branch : "HEAD";

    return {
      h1: ({ children }) => (
        <h1 className="mt-6 mb-3 border-b border-[#1f1f23] pb-2 text-xl font-semibold text-[#fafafa] first:mt-0">
          {children}
        </h1>
      ),
      h2: ({ children }) => (
        <h2 className="mt-5 mb-2.5 border-b border-[#1f1f23] pb-1.5 text-base font-semibold text-[#fafafa]">
          {children}
        </h2>
      ),
      h3: ({ children }) => (
        <h3 className="mt-4 mb-2 text-sm font-semibold text-zinc-100">
          {children}
        </h3>
      ),
      p: ({ children }) => (
        <p className="my-2.5 text-sm leading-6 text-[#a1a1aa]">{children}</p>
      ),
      a: ({ href, children }) => {
        const isAnchor = href?.startsWith("#");
        const resolved =
          !href || isAnchor || href.startsWith("http")
            ? href
            : `https://github.com/${owner}/${name}/blob/${branch}/${href.replace(/^\.\//, "").replace(/^\/+/, "")}`;
        return (
          <a
            href={resolved}
            target={isAnchor ? undefined : "_blank"}
            rel={isAnchor ? undefined : "noopener noreferrer"}
            className="text-[#10b981] underline decoration-[#10b981]/40 underline-offset-2 hover:decoration-[#10b981]"
          >
            {children}
          </a>
        );
      },
      img: ({ src, alt }) => {
        const resolvedSrc = rewriteMarkdownUrl(src, owner, name, branch);
        if (!resolvedSrc) return null;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedSrc}
            alt={alt || ""}
            loading="lazy"
            className="my-2 inline-block max-w-full rounded border border-[#1f1f23] bg-[#111114]"
          />
        );
      },
      ul: ({ children }) => (
        <ul className="my-2.5 list-disc space-y-1 pl-5 text-sm text-[#a1a1aa]">
          {children}
        </ul>
      ),
      ol: ({ children }) => (
        <ol className="my-2.5 list-decimal space-y-1 pl-5 text-sm text-[#a1a1aa]">
          {children}
        </ol>
      ),
      li: ({ children }) => <li className="leading-relaxed">{children}</li>,
      blockquote: ({ children }) => (
        <blockquote className="my-3 border-l-2 border-[#1f1f23] pl-3 text-sm italic text-[#71717a]">
          {children}
        </blockquote>
      ),
      pre: ({ children }) => (
        <pre className="my-3 overflow-x-auto rounded-md border border-[#1f1f23] bg-[#111114] p-3.5 font-mono text-xs leading-relaxed text-zinc-200">
          {children}
        </pre>
      ),
      code: ({ className, children }) => {
        if (className) return <code className={className}>{children}</code>;
        return (
          <code className="rounded border border-[#1f1f23] bg-[#111114] px-1.5 py-0.5 font-mono text-xs text-zinc-200">
            {children}
          </code>
        );
      },
      table: ({ children }) => (
        <div className="my-3 overflow-x-auto">
          <table className="w-full border-collapse border border-[#1f1f23] text-left text-xs text-[#a1a1aa]">
            {children}
          </table>
        </div>
      ),
      th: ({ children }) => (
        <th className="border border-[#1f1f23] bg-[#111114] px-3 py-1.5 font-medium text-zinc-200">
          {children}
        </th>
      ),
      td: ({ children }) => (
        <td className="border border-[#1f1f23] px-3 py-1.5">{children}</td>
      ),
      hr: () => <hr className="my-5 border-[#1f1f23]" />,
    };
  }, [repo, readmeState]);

  if (!repo || !installMeta) return null;

  const { owner, name } = splitRepoName(repo.repo);
  const areaMeta = repo.area ? getAreaMeta(repo.area) : null;
  const saved = isSaved(repo.repo);
  const githubUrl = `https://github.com/${repo.repo}`;
  const heat = calculateHeat(repo.starsThisWeek, repo.stars);
  const activity = getActivityStatus(repo.pushedAt);
  const { checks } = evaluateSignals(repo);

  const activeMethod =
    methodSelection.repo === repo.repo && methodSelection.method
      ? methodSelection.method
      : installMeta.recommended;
  const activeInstall =
    installMeta.commands[activeMethod] || installMeta.commands.git;
  const currentCopyToken = `${repo.repo}:${activeInstall.command}`;
  const isCopied = copiedKey === currentCopyToken;

  const isReadmeLoading = readmeState.repo !== repo.repo;
  const activeBranch =
    readmeState.repo === repo.repo ? readmeState.branch : "HEAD";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeInstall.command);
      setCopiedKey(currentCopyToken);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === currentCopyToken ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable.
    }
  };

  return (
    <div className="mx-auto w-full max-w-[880px] px-4 pt-4 pb-16">
      {/* Back Button */}
      <button
        type="button"
        onClick={closeRepo}
        className="mb-4 inline-flex items-center gap-1.5 rounded-md border border-[#1f1f23] bg-[#111114] px-3 py-1.5 font-mono text-xs text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white"
      >
        <span aria-hidden="true">←</span>
        <span>Back to the list</span>
      </button>

      {/* Repo Header Card */}
      <div className="rounded-md border border-[#1f1f23] bg-[#111114] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <OwnerAvatar owner={owner} ownerId={repo.ownerId} size={48} />
            <div className="min-w-0">
              {areaMeta && (
                <div className="flex flex-wrap items-center gap-1 text-xs text-[#71717a]">
                  <Link
                    href={`/area/${encodeURIComponent(repo.area)}`}
                    onClick={closeRepo}
                    className="inline-flex items-center gap-1 hover:text-zinc-200"
                  >
                    <span aria-hidden="true">{areaMeta.emoji}</span>
                    <span>{areaMeta.label}</span>
                  </Link>
                  {repo.subarea && (
                    <>
                      <span aria-hidden="true">›</span>
                      <span>{formatSlugTitle(repo.subarea)}</span>
                    </>
                  )}
                </div>
              )}
              <h1 className="mt-0.5 break-all font-mono text-xl font-semibold tracking-tight text-[#fafafa]">
                {owner ? (
                  <>
                    <span className="font-normal text-[#71717a]">{owner}/</span>
                    <span>{name}</span>
                  </>
                ) : (
                  repo.repo
                )}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSaved(repo.repo)}
              aria-pressed={saved}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                saved
                  ? "border-[#10b981]/60 bg-[#10b981]/10 text-[#10b981]"
                  : "border-[#1f1f23] bg-[#09090b] text-[#a1a1aa] hover:border-zinc-700 hover:text-zinc-100"
              }`}
            >
              <span aria-hidden="true">{saved ? "★" : "☆"}</span>
              <span>{saved ? "Saved" : "Save"}</span>
            </button>

            {repo.homepage && (
              <a
                href={repo.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-[#1f1f23] bg-[#09090b] px-2.5 py-1.5 font-mono text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white"
              >
                <span>Homepage ↗</span>
              </a>
            )}

            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#10b981]/50 bg-[#10b981]/15 px-3 py-1.5 font-mono text-xs font-semibold text-[#10b981] transition-colors hover:bg-[#10b981]/25"
            >
              <span>Open on GitHub ↗</span>
            </a>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-200">
          {repo.line || repo.description}
        </p>
        {repo.description && repo.line && repo.description !== repo.line && (
          <p className="mt-1.5 text-xs leading-relaxed text-[#a1a1aa]">
            {repo.description}
          </p>
        )}

        {/* Facet Badges */}
        {(repo.forms?.length > 0 ||
          repo.platforms?.length > 0 ||
          repo.worksWith?.length > 0 ||
          repo.alternativeTo?.length > 0 ||
          repo.topics?.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {repo.forms?.map((f) => (
              <span
                key={`form-${f}`}
                className="rounded border border-[#1f1f23] bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-zinc-300"
              >
                {f}
              </span>
            ))}
            {repo.platforms?.map((p) => (
              <span
                key={`plat-${p}`}
                className="rounded border border-[#1f1f23] bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-[#71717a]"
              >
                {p}
              </span>
            ))}
            {repo.worksWith?.map((w) => (
              <span
                key={`ww-${w}`}
                className="rounded border border-[#1f1f23] bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-[#a1a1aa]"
              >
                works with {w}
              </span>
            ))}
            {repo.alternativeTo?.map((alt) => (
              <span
                key={`alt-${alt}`}
                className="rounded border border-[#1f1f23] bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-[#a1a1aa]"
              >
                replaces {alt}
              </span>
            ))}
            {repo.topics?.map((topic) => (
              <button
                key={`topic-${topic}`}
                type="button"
                onClick={() => {
                  setSearchQuery(topic);
                  closeRepo();
                }}
                className="rounded border border-[#1f1f23] bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-[#71717a] hover:border-zinc-700 hover:text-zinc-200"
              >
                #{topic}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Signal Checks & Vital Signs Bar */}
      <section className="mt-4 rounded-md border border-[#1f1f23] bg-[#09090b]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f1f23] px-4 py-2.5">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">
            Vital Signs & Signal Checks
          </span>
          {repo.starsWhenPicked !== null && (
            <span className="font-mono text-xs text-zinc-300 tabular-nums">
              Picked at ⭐ {formatNumber(repo.starsWhenPicked)} → Now ⭐{" "}
              {formatNumber(repo.stars)}
              {repo.firstSeen ? ` (since ${repo.firstSeen})` : ""}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 border-b border-[#1f1f23] sm:grid-cols-4">
          {checks.map((check) => (
            <div
              key={check.id}
              className="border-r border-[#1f1f23] px-3.5 py-2.5 last:border-r-0"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium">
                <span
                  aria-hidden="true"
                  className={
                    !check.applicable
                      ? "text-[#71717a]"
                      : check.passed
                        ? "text-[#10b981]"
                        : "text-amber-400"
                  }
                >
                  {!check.applicable ? "—" : check.passed ? "✓" : "✕"}
                </span>
                <span className="text-zinc-200">{check.label}</span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#71717a]">
                {check.detail}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6">
          <div className="border-r border-[#1f1f23] p-3">
            <div className="text-[11px] text-[#71717a]">Stars</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-[#fafafa] tabular-nums">
              ⭐ {formatCompactNumber(repo.stars)}
            </div>
          </div>
          <div className="border-r border-[#1f1f23] p-3">
            <div className="text-[11px] text-[#71717a]">Weekly Gain</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-200 tabular-nums">
              {repo.starsThisWeek >= 0 ? "+" : ""}
              {formatNumber(repo.starsThisWeek)}/wk
            </div>
          </div>
          <div className="border-r border-[#1f1f23] p-3">
            <div className="text-[11px] text-[#71717a]">Heat Score</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-200 tabular-nums">
              {heat.toFixed(2)}
            </div>
          </div>
          <div className="border-r border-[#1f1f23] p-3">
            <div className="text-[11px] text-[#71717a]">Forks</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-200 tabular-nums">
              {formatNumber(repo.forks)}
            </div>
          </div>
          <div className="border-r border-[#1f1f23] p-3">
            <div className="text-[11px] text-[#71717a]">License</div>
            <div className="mt-0.5 truncate font-mono text-xs font-semibold text-zinc-200">
              {repo.license || "—"}
            </div>
          </div>
          <div className="p-3">
            <div className="text-[11px] text-[#71717a]">Updated</div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-200">
              <span
                aria-hidden="true"
                className={`inline-block h-1.5 w-1.5 rounded-full ${activity.dotClass}`}
              />
              <span>{formatRelativeTime(repo.pushedAt || repo.firstSeen)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Install Snippet */}
      <section className="mt-4 rounded-md border border-[#1f1f23] bg-[#111114]">
        <div className="flex items-center justify-between border-b border-[#1f1f23] px-3.5 py-2">
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#71717a]">
            Install
          </span>
          <div className="flex items-center gap-1">
            {Object.values(installMeta.commands).map((item) => {
              const isActive = activeMethod === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setMethodSelection({ repo: repo.repo, method: item.id })
                  }
                  className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors ${
                    isActive
                      ? "border border-[#10b981]/50 bg-[#10b981]/10 text-[#10b981]"
                      : "border border-transparent text-[#71717a] hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
          <code className="overflow-x-auto whitespace-nowrap font-mono text-xs text-zinc-200">
            {activeInstall.command}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className={`shrink-0 rounded border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
              isCopied
                ? "border-[#10b981]/60 bg-[#10b981]/15 text-[#10b981]"
                : "border-[#1f1f23] bg-[#09090b] text-zinc-300 hover:border-zinc-700 hover:text-white"
            }`}
          >
            {isCopied ? "Copied" : "Copy"}
          </button>
        </div>
      </section>

      {/* Live Rendered GitHub README */}
      <section className="mt-6 border-t border-[#1f1f23] pt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-200">
            README.md
          </h2>
          <span className="font-mono text-[11px] text-[#71717a]">
            branch: {activeBranch}
          </span>
        </div>

        {isReadmeLoading && (
          <div className="space-y-3 py-2">
            <div className="h-5 w-1/3 animate-pulse rounded bg-[#111114]" />
            <div className="h-3.5 w-full animate-pulse rounded bg-[#111114]" />
            <div className="h-3.5 w-5/6 animate-pulse rounded bg-[#111114]" />
            <div className="h-32 w-full animate-pulse rounded bg-[#111114]" />
          </div>
        )}

        {!isReadmeLoading && readmeState.status === "error" && (
          <div className="rounded-md border border-[#1f1f23] bg-[#111114] p-4 text-xs text-[#71717a]">
            {readmeState.error}{" "}
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#10b981] underline"
            >
              Open on GitHub ↗
            </a>
          </div>
        )}

        {!isReadmeLoading && readmeState.status === "loaded" && (
          <article className="overflow-x-hidden rounded-md border border-[#1f1f23] bg-[#09090b] p-5">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw]}
              urlTransform={(url) =>
                rewriteMarkdownUrl(url, owner, name, activeBranch)
              }
              components={markdownComponents}
            >
              {readmeState.content}
            </ReactMarkdown>
          </article>
        )}
      </section>
    </div>
  );
}
