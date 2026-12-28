"use client";

import { useCallback, useId, useState } from "react";
import Button, { buttonClass } from "@/components/Button";
import { CloseIcon, GitHubIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
import { useRepos } from "@/components/RepoProvider";
import {
  readLocalStorageJson,
  STORAGE_KEYS,
  writeLocalStorageJson,
} from "@/lib/storage";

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
  const errorId = useId();

  const handleClose = useCallback(() => {
    setFormError("");
    setSubmittedSlug("");
    setSubmitRepoOpen(false);
  }, [setSubmitRepoOpen]);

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

    const existing = readLocalStorageJson(STORAGE_KEYS.submittedRepos, []);
    const next = Array.isArray(existing) ? [entry, ...existing] : [entry];
    writeLocalStorageJson(STORAGE_KEYS.submittedRepos, next);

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

  const fieldClass =
    "mt-1 w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 text-xs text-[#111827] placeholder:text-[#4b5563] focus:border-[#15803d] focus:bg-[#ffffff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-500 dark:focus-visible:outline-emerald-400";

  return (
    <Modal
      open={submitRepoOpen}
      onClose={handleClose}
      labelledBy="submit-repo-modal-title"
      panelClassName="max-w-md p-6"
    >
        <div className="flex items-start justify-between">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
          >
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
            <div
              role="status"
              className="rounded-xl border border-[#15803d]/30 bg-[#eef7f1] p-3.5 text-xs leading-relaxed text-[#15803d] dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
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
                <span>
                  Open GitHub Issue
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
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
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? errorId : undefined}
                value={repoInput}
                onChange={(e) => {
                  setRepoInput(e.target.value);
                  if (formError) setFormError("");
                }}
                placeholder="owner/repo or https://github.com/owner/repo"
                className={`${fieldClass} h-9`}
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
                className={`${fieldClass} h-9`}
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
                className={`${fieldClass} py-2`}
              />
            </div>

            {formError && (
              <p
                id={errorId}
                role="alert"
                className="text-xs text-rose-700 dark:text-rose-400"
              >
                {formError}
              </p>
            )}

            <Button type="submit" variant="primary" className="w-full">
              Submit repo
            </Button>
          </form>
        )}
    </Modal>
  );
}
