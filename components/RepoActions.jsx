"use client";

import Button, { buttonClass } from "@/components/Button";
import { BookmarkIcon, GitHubIcon } from "@/components/Icons";

/**
 * Reusable bookmark + external GitHub icon buttons for repository cards.
 */
export default function RepoActions({ repoSlug, saved, onToggleSave }) {
  const githubUrl = `https://github.com/${repoSlug}`;

  return (
    <>
      <Button
        variant="secondary"
        active={saved}
        icon
        title={saved ? `Unsave ${repoSlug}` : `Save ${repoSlug}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggleSave(repoSlug);
        }}
        onKeyDown={(e) => e.stopPropagation()}
        aria-pressed={saved}
        aria-label={saved ? `Unsave ${repoSlug}` : `Save ${repoSlug}`}
        className="max-sm:h-10 max-sm:w-10"
      >
        <BookmarkIcon size={14} filled={saved} />
      </Button>

      <a
        href={githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`Open ${repoSlug} on GitHub`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        aria-label={`Open ${repoSlug} on GitHub (opens in a new tab)`}
        className={buttonClass({
          variant: "secondary",
          icon: true,
          className:
            "max-sm:h-10 max-sm:w-10 hover:border-[#141414]/25 hover:text-[#141414] dark:hover:border-[#4C4C4C] dark:hover:text-[#f5f5f4]",
        })}
      >
        <GitHubIcon size={15} />
      </a>
    </>
  );
}
