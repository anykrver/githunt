"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  formatCompactNumber,
  formatNumber,
  formatRelativeTime,
  formatSlugTitle,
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

function formatCommentTimestamp(iso) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function RepoDrawer() {
  const {
    selectedRepo,
    closeRepo,
    isUpvoted,
    toggleUpvote,
    setSearchQuery,
    commentsByRepo,
    addComment,
    deleteComment,
  } = useRepos();

  const [methodSelection, setMethodSelection] = useState({
    repo: null,
    method: null,
  });
  const [copiedKey, setCopiedKey] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [readmeState, setReadmeState] = useState({
    repo: null,
    status: "idle",
    content: "",
    branch: "HEAD",
    error: "",
  });

  useEffect(() => {
    if (!selectedRepo) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeRepo();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedRepo, closeRepo]);

  useEffect(() => {
    if (!selectedRepo?.repo) return undefined;
    const { owner, name } = splitRepoName(selectedRepo.repo);
    if (!owner || !name) return undefined;

    const controller = new AbortController();
    const targetRepo = selectedRepo.repo;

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
  }, [selectedRepo]);

  const installMeta = useMemo(() => {
    if (!selectedRepo) return null;
    return getInstallCommands(selectedRepo.repo, selectedRepo.language);
  }, [selectedRepo]);

  const markdownComponents = useMemo(() => {
    if (!selectedRepo?.repo) return {};
    const { owner, name } = splitRepoName(selectedRepo.repo);
    const branch =
      readmeState.repo === selectedRepo.repo ? readmeState.branch : "HEAD";

    return {
      h1: ({ children }) => (
        <h1 className="mt-5 mb-3 border-b border-[#1f1f23] pb-2 text-lg font-semibold text-[#fafafa] first:mt-0">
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
        <p className="my-2.5 text-xs leading-6 text-[#a1a1aa] sm:text-[13px]">
          {children}
        </p>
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
        <ul className="my-2.5 list-disc space-y-1 pl-5 text-xs text-[#a1a1aa] sm:text-[13px]">
          {children}
        </ul>
      ),
      ol: ({ children }) => (
        <ol className="my-2.5 list-decimal space-y-1 pl-5 text-xs text-[#a1a1aa] sm:text-[13px]">
          {children}
        </ol>
      ),
      li: ({ children }) => <li className="leading-relaxed">{children}</li>,
      blockquote: ({ children }) => (
        <blockquote className="my-3 border-l-2 border-[#1f1f23] pl-3 text-xs italic text-[#71717a]">
          {children}
        </blockquote>
      ),
      pre: ({ children }) => (
        <pre className="my-3 overflow-x-auto rounded-md border border-[#1f1f23] bg-[#111114] p-3 font-mono text-[11px] leading-relaxed text-zinc-200">
          {children}
        </pre>
      ),
      code: ({ className, children }) => {
        const isBlock = Boolean(className);
        if (isBlock) {
          return <code className={className}>{children}</code>;
        }
        return (
          <code className="rounded border border-[#1f1f23] bg-[#111114] px-1 py-0.5 font-mono text-[11px] text-zinc-200">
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
        <th className="border border-[#1f1f23] bg-[#111114] px-2.5 py-1.5 font-medium text-zinc-200">
          {children}
        </th>
      ),
      td: ({ children }) => (
        <td className="border border-[#1f1f23] px-2.5 py-1.5">{children}</td>
      ),
      hr: () => <hr className="my-4 border-[#1f1f23]" />,
    };
  }, [selectedRepo, readmeState]);

  if (!selectedRepo || !installMeta) return null;

  const activeMethod =
    methodSelection.repo === selectedRepo.repo && methodSelection.method
      ? methodSelection.method
      : installMeta.recommended;

  const activeInstall =
    installMeta.commands[activeMethod] || installMeta.commands.git;
  const currentCopyToken = `${selectedRepo.repo}:${activeInstall.command}`;
  const isCopied = copiedKey === currentCopyToken;

  const upvoted = isUpvoted(selectedRepo.repo);
  const { owner, name } = splitRepoName(selectedRepo.repo);
  const areaMeta = selectedRepo.area ? getAreaMeta(selectedRepo.area) : null;
  const githubUrl = `https://github.com/${selectedRepo.repo}`;
  const comments = commentsByRepo[selectedRepo.repo] || [];
  const isReadmeLoading = readmeState.repo !== selectedRepo.repo;
  const activeBranch =
    readmeState.repo === selectedRepo.repo ? readmeState.branch : "HEAD";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeInstall.command);
      setCopiedKey(currentCopyToken);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === currentCopyToken ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked or unavailable.
    }
  };

  const handleTopicClick = (topic) => {
    setSearchQuery(topic);
    closeRepo();
  };

  const handleCommentSubmit = (event) => {
    event.preventDefault();
    if (!commentText.trim()) return;
    addComment(selectedRepo.repo, commentText);
    setCommentText("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="repo-drawer-title"
      onClick={closeRepo}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[580px] flex-col overflow-y-auto border-l border-[#1f1f23] bg-[#09090b] text-zinc-100"
      >
        {/* Sticky Drawer Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#1f1f23] bg-[#09090b]/95 px-5 py-4 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-3">
            <OwnerAvatar owner={owner} size={48} />
            <div className="min-w-0">
              {areaMeta && (
                <div className="flex items-center gap-1 text-[11px] text-[#71717a]">
                  <Link
                    href={`/area/${encodeURIComponent(selectedRepo.area)}`}
                    onClick={closeRepo}
                    className="inline-flex items-center gap-1 hover:text-zinc-200"
                  >
                    <span aria-hidden="true">{areaMeta.emoji}</span>
                    <span>{areaMeta.label}</span>
                  </Link>
                  {selectedRepo.subarea && (
                    <>
                      <span aria-hidden="true">›</span>
                      <span>{formatSlugTitle(selectedRepo.subarea)}</span>
                    </>
                  )}
                </div>
              )}
              <h2
                id="repo-drawer-title"
                className="truncate font-mono text-base font-semibold tracking-tight text-[#fafafa]"
              >
                {owner ? (
                  <>
                    <span className="font-normal text-[#71717a]">{owner}/</span>
                    <span>{name}</span>
                  </>
                ) : (
                  selectedRepo.repo
                )}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => toggleUpvote(selectedRepo.repo)}
              aria-pressed={upvoted}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                upvoted
                  ? "border-[#10b981]/60 bg-[#10b981]/10 text-[#10b981]"
                  : "border-[#1f1f23] bg-[#111114] text-[#a1a1aa] hover:border-zinc-700 hover:text-zinc-100"
              }`}
            >
              <span aria-hidden="true" className="text-[10px]">
                ▲
              </span>
              <span>{upvoted ? "1" : "Upvote"}</span>
            </button>

            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-md border border-[#1f1f23] bg-[#111114] px-2.5 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-700 sm:inline-flex"
            >
              Open on GitHub ↗
            </a>

            <button
              type="button"
              onClick={closeRepo}
              aria-label="Close drawer"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#1f1f23] bg-[#111114] text-xs text-[#a1a1aa] transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-5 px-5 py-5">
          {/* Mobile GitHub button */}
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-between rounded-md border border-[#1f1f23] bg-[#111114] px-3 py-2 text-xs font-medium text-zinc-100 sm:hidden"
          >
            <span className="truncate font-mono text-[#a1a1aa]">
              {selectedRepo.repo}
            </span>
            <span>Open on GitHub ↗</span>
          </a>

          {/* Description & Topics */}
          <section>
            <p className="text-sm leading-relaxed text-[#a1a1aa]">
              {selectedRepo.description || "No description provided."}
            </p>

            {selectedRepo.topics?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selectedRepo.topics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => handleTopicClick(topic)}
                    className="rounded border border-[#1f1f23] bg-[#111114] px-2 py-0.5 font-mono text-[11px] text-[#71717a] transition-colors hover:border-zinc-700 hover:text-zinc-200"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Install Snippet */}
          <section className="rounded-md border border-[#1f1f23] bg-[#111114]">
            <div className="flex items-center justify-between border-b border-[#1f1f23] px-3 py-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#71717a]">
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
                        setMethodSelection({
                          repo: selectedRepo.repo,
                          method: item.id,
                        })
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

            <div className="flex items-center justify-between gap-2 px-3 py-2.5">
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

          {/* Stats Bar */}
          <section className="grid grid-cols-3 border-t border-l border-[#1f1f23]">
            <div className="border-r border-b border-[#1f1f23] p-2.5">
              <div className="text-[11px] text-[#71717a]">Stars</div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-[#fafafa] tabular-nums">
                ⭐ {formatCompactNumber(selectedRepo.stars)}
              </div>
            </div>
            <div className="border-r border-b border-[#1f1f23] p-2.5">
              <div className="text-[11px] text-[#71717a]">Weekly Gain</div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-[#fafafa] tabular-nums">
                {selectedRepo.stars_week >= 0 ? "+" : ""}
                {formatNumber(selectedRepo.stars_week)}/wk
              </div>
            </div>
            <div className="border-r border-b border-[#1f1f23] p-2.5">
              <div className="text-[11px] text-[#71717a]">Heat Score</div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-[#fafafa] tabular-nums">
                {selectedRepo.heat.toFixed(2)}
              </div>
            </div>
            <div className="border-r border-b border-[#1f1f23] p-2.5">
              <div className="text-[11px] text-[#71717a]">Forks</div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-200 tabular-nums">
                {formatNumber(selectedRepo.forks)}
              </div>
            </div>
            <div className="border-r border-b border-[#1f1f23] p-2.5">
              <div className="text-[11px] text-[#71717a]">License</div>
              <div className="mt-0.5 truncate font-mono text-xs font-semibold text-zinc-200">
                {selectedRepo.license || "—"}
              </div>
            </div>
            <div className="border-r border-b border-[#1f1f23] p-2.5">
              <div className="text-[11px] text-[#71717a]">Language</div>
              <div className="mt-0.5 truncate font-mono text-xs font-semibold text-zinc-200">
                {selectedRepo.language || "—"}
              </div>
            </div>
          </section>

          <div className="text-[11px] text-[#71717a]">
            Updated{" "}
            {formatRelativeTime(
              selectedRepo.pushed_at || selectedRepo.picked_at
            )}{" "}
            {selectedRepo.picked_at ? `· Tracked since ${selectedRepo.picked_at}` : ""}
          </div>

          {/* Full Rendered GitHub README */}
          <section className="border-t border-[#1f1f23] pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-200">
                README.md
              </h3>
              <span className="font-mono text-[11px] text-[#71717a]">
                {activeBranch}
              </span>
            </div>

            {isReadmeLoading && (
              <div className="space-y-2.5 py-2">
                <div className="h-4 w-1/2 animate-pulse rounded bg-[#111114]" />
                <div className="h-3 w-full animate-pulse rounded bg-[#111114]" />
                <div className="h-3 w-5/6 animate-pulse rounded bg-[#111114]" />
                <div className="h-24 w-full animate-pulse rounded bg-[#111114]" />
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
                  View on GitHub ↗
                </a>
              </div>
            )}

            {!isReadmeLoading && readmeState.status === "loaded" && (
              <div className="overflow-x-hidden">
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
              </div>
            )}
          </section>

          {/* Minimal Comment Thread */}
          <section className="border-t border-[#1f1f23] pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#71717a]">
                Notes ({comments.length})
              </h3>
            </div>

            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a note on this repository..."
                aria-label="Add comment"
                className="h-8 flex-1 rounded-md border border-[#1f1f23] bg-[#111114] px-3 text-xs text-zinc-100 placeholder:text-[#71717a] focus:border-zinc-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="h-8 shrink-0 rounded-md border border-[#1f1f23] bg-[#111114] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Post
              </button>
            </form>

            {comments.length > 0 && (
              <ul className="mt-3 divide-y divide-[#1f1f23] border-t border-[#1f1f23]">
                {comments.map((comment) => (
                  <li
                    key={comment.id}
                    className="flex items-start justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs leading-relaxed text-zinc-200">
                        {comment.text}
                      </p>
                      <span className="mt-1 block font-mono text-[10px] text-[#71717a]">
                        {formatCommentTimestamp(comment.createdAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        deleteComment(selectedRepo.repo, comment.id)
                      }
                      className="shrink-0 text-[11px] text-[#71717a] hover:text-zinc-300"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
