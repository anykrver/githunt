"use client";

import { useEffect, useState } from "react";
import { useRepos } from "@/components/RepoProvider";

export default function SubmitRepoModal() {
  const { areas, submitModalOpen, setSubmitModalOpen, submitRepo } = useRepos();
  const [repoSlug, setRepoSlug] = useState("");
  const [description, setDescription] = useState("");
  const [area, setArea] = useState("dev");
  const [language, setLanguage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!submitModalOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setSubmitModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitModalOpen, setSubmitModalOpen]);

  if (!submitModalOpen) return null;

  const handleClose = () => {
    setError("");
    setSubmitModalOpen(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = submitRepo({
      repo: repoSlug,
      description,
      area,
      language,
    });
    if (!result.ok) {
      setError(result.error || "Invalid repository.");
      return;
    }
    setRepoSlug("");
    setDescription("");
    setLanguage("");
    setError("");
    setSubmitModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-repo-title"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-md border border-[#1f1f23] bg-[#09090b] p-5 text-zinc-100"
      >
        <div className="flex items-center justify-between border-b border-[#1f1f23] pb-3">
          <div>
            <h2
              id="submit-repo-title"
              className="text-sm font-semibold text-zinc-100"
            >
              Submit Repository
            </h2>
            <p className="mt-0.5 text-xs text-[#71717a]">
              Add an open-source GitHub repository to your local directory.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close submit modal"
            className="flex h-7 w-7 items-center justify-center rounded border border-[#1f1f23] bg-[#111114] text-xs text-[#a1a1aa] hover:text-zinc-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="submit-repo-slug"
              className="block text-xs font-medium text-zinc-300"
            >
              GitHub Repository
            </label>
            <input
              id="submit-repo-slug"
              type="text"
              required
              value={repoSlug}
              onChange={(e) => setRepoSlug(e.target.value)}
              placeholder="owner/repo or https://github.com/owner/repo"
              className="mt-1.5 h-9 w-full rounded-md border border-[#1f1f23] bg-[#111114] px-3 font-mono text-xs text-zinc-100 placeholder:text-[#71717a] focus:border-zinc-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="submit-repo-desc"
              className="block text-xs font-medium text-zinc-300"
            >
              One-line Description
            </label>
            <input
              id="submit-repo-desc"
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary of what it does"
              className="mt-1.5 h-9 w-full rounded-md border border-[#1f1f23] bg-[#111114] px-3 text-xs text-zinc-100 placeholder:text-[#71717a] focus:border-zinc-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="submit-repo-area"
                className="block text-xs font-medium text-zinc-300"
              >
                Category
              </label>
              <select
                id="submit-repo-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-[#1f1f23] bg-[#111114] px-2.5 text-xs text-zinc-100 focus:border-zinc-600 focus:outline-none"
              >
                {(areas.length > 0
                  ? areas
                  : [{ slug: "dev", label: "Developer Tools" }]
                ).map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="submit-repo-lang"
                className="block text-xs font-medium text-zinc-300"
              >
                Language
              </label>
              <input
                id="submit-repo-lang"
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="TypeScript, Rust..."
                className="mt-1.5 h-9 w-full rounded-md border border-[#1f1f23] bg-[#111114] px-3 text-xs text-zinc-100 placeholder:text-[#71717a] focus:border-zinc-600 focus:outline-none"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-[#1f1f23] pt-3">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-md border border-[#1f1f23] bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#a1a1aa] hover:text-zinc-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md border border-[#10b981]/60 bg-[#10b981]/15 px-3 py-1.5 text-xs font-medium text-[#10b981] transition-colors hover:bg-[#10b981]/25"
            >
              Add to Directory
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
