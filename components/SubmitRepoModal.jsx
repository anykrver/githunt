"use client";

import { useEffect, useState } from "react";
import Button, { buttonClass } from "@/components/Button";
import { CloseIcon, GitHubIcon } from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";

const SUBMISSIONS_KEY = "githunt:submitted_repos:v1";

function parseGitHubRepo(input) {
  const trimmed = String(input || "").trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(
    /^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git|\/.*)?$/i
  );
  if (urlMatch) {
    return `${urlMatch[1]}/${urlMatch[2]}`;
  }

  const slugMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (slugMatch) {
    return `${slugMatch[1]}/${slugMatch[2]}`;
  }

  return null;
}

export default function SubmitRepoModal() {
  const { submitRepoOpen, setSubmitRepoOpen } = useRepos();
  const [repoInput, setRepoInput] = useState("");
  const [alternativeTo, setAlternativeTo] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");
  const [submittedSlug, setSubmittedSlug] = useState("");

  useEffect(() => {
    if (!submitRepoOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setSubmitRepoOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitRepoOpen, setSubmitRepoOpen]);

  if (!submitRepoOpen) return null;

  const handleClose = () => {
    setFormError("");
    setSubmittedSlug("");
    setSubmitRepoOpen(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const parsed = parseGitHubRepo(repoInput);
    if (!parsed) {
      setFormError(
        "Enter a valid GitHub URL (https://github.com/owner/repo) or owner/repo slug."
      );
      return;
    }

    const entry = {
      repo: parsed,
      alternativeTo: alternativeTo.trim(),
      note: note.trim(),
      submittedAt: new Date().toISOString(),
    };

    try {
      const existing = JSON.parse(
        window.localStorage.getItem(SUBMISSIONS_KEY) || "[]"
      );
      const next = Array.isArray(existing) ? [entry, ...existing] : [entry];
      window.localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }

    setFormError("");
    setSubmittedSlug(parsed);
  };

  const handleReset = () => {
    setRepoInput("");
    setAlternativeTo("");
    setNote("");
    setFormError("");
    setSubmittedSlug("");
  };

  const issueBody = encodeURIComponent(
    [
      `Repository: https://github.com/${submittedSlug}`,
      alternativeTo.trim() ? `Alternative to: ${alternativeTo.trim()}` : null,
      note.trim() ? `Why it's worth a look: ${note.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  );
  const githubIssueUrl = `https://github.com/boffti/starwire/issues/new?title=${encodeURIComponent(
    `Submit repo: ${submittedSlug}`
  )}&body=${issueBody}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-repo-modal-title"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-6 text-[#111827] shadow-xl dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        <div className="flex items-start justify-between">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400">
            <GitHubIcon size={17} />
          </span>
          <Button
            variant="ghost"
            icon
            onClick={handleClose}
            aria-label="Close submit repo modal"
          >
            <CloseIcon size={14} />
          </Button>
        </div>

        <h2
          id="submit-repo-modal-title"
          className="mt-4 text-lg font-semibold tracking-tight"
        >
          Submit a Repo
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
          Share a fast-growing open-source project or self-hosted alternative to
          a paid SaaS tool.
        </p>

        {submittedSlug ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-[#15803d]/30 bg-[#eef7f1] p-3.5 text-xs leading-relaxed text-[#15803d] dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              Saved draft for <strong className="font-mono">{submittedSlug}</strong>
              . Open a quick GitHub issue to send it directly to the curation
              queue.
            </div>
            <div className="flex gap-2">
              <a
                href={githubIssueUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({
                  variant: "primary",
                  className: "flex-1",
                })}
              >
                <GitHubIcon size={14} />
                <span>Open GitHub Issue</span>
              </a>
              <Button variant="secondary" onClick={handleReset}>
                Submit another
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="submit-repo-input"
                className="block text-xs font-medium text-[#111827] dark:text-[#f3f4f6]"
              >
                GitHub repository URL or slug
              </label>
              <input
                id="submit-repo-input"
                type="text"
                required
                value={repoInput}
                onChange={(e) => {
                  setRepoInput(e.target.value);
                  if (formError) setFormError("");
                }}
                placeholder="owner/repo or https://github.com/owner/repo"
                className="mt-1 h-9 w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 text-xs text-[#111827] placeholder:text-[#6b7280] focus:border-[#15803d]/50 focus:bg-[#ffffff] focus:outline-none dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="submit-repo-alt"
                className="block text-xs font-medium text-[#111827] dark:text-[#f3f4f6]"
              >
                SaaS alternative to{" "}
                <span className="font-normal text-[#6b7280] dark:text-[#9ca3af]">
                  (optional)
                </span>
              </label>
              <input
                id="submit-repo-alt"
                type="text"
                value={alternativeTo}
                onChange={(e) => setAlternativeTo(e.target.value)}
                placeholder="e.g. Notion, Linear, Slack"
                className="mt-1 h-9 w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 text-xs text-[#111827] placeholder:text-[#6b7280] focus:border-[#15803d]/50 focus:bg-[#ffffff] focus:outline-none dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="submit-repo-note"
                className="block text-xs font-medium text-[#111827] dark:text-[#f3f4f6]"
              >
                Short note{" "}
                <span className="font-normal text-[#6b7280] dark:text-[#9ca3af]">
                  (optional)
                </span>
              </label>
              <textarea
                id="submit-repo-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What makes this project stand out?"
                className="mt-1 w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 text-xs text-[#111827] placeholder:text-[#6b7280] focus:border-[#15803d]/50 focus:bg-[#ffffff] focus:outline-none dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-700"
              />
            </div>

            {formError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <Button type="submit" variant="primary" className="w-full">
              Submit repo
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
