"use client";

import { useEffect } from "react";
import { useRepos } from "@/components/RepoProvider";
import { SORT_OPTIONS } from "@/lib/repos";

export default function SettingsModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    settings,
    updateSettings,
    resetSettings,
    theme,
    setTheme,
  } = useRepos();

  useEffect(() => {
    if (!settingsOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  if (!settingsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-5 text-[#111827] shadow-xl dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        <div className="flex items-start justify-between border-b border-[#e5e7eb] pb-3 dark:border-[#26292e]">
          <div>
            <h2 id="settings-modal-title" className="text-base font-bold">
              Settings
            </h2>
            <p className="text-xs text-[#6b7280] dark:text-[#9ca3af]">
              Saved in this browser
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-xs text-[#6b7280] hover:bg-[#f4f5f6] dark:text-[#9ca3af] dark:hover:bg-[#26292e]"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Sidebar Shows */}
          <div>
            <label
              htmlFor="settings-sidebar-shows"
              className="block font-medium text-[#111827] dark:text-[#f3f4f6]"
            >
              Sidebar shows
            </label>
            <select
              id="settings-sidebar-shows"
              value={settings.sidebarShows}
              onChange={(e) => updateSettings({ sidebarShows: e.target.value })}
              className="mt-1.5 h-9 w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 text-xs dark:border-[#26292e] dark:bg-[#0f1112]"
            >
              <option value="areas">Areas</option>
              <option value="forms">Forms</option>
              <option value="worksWith">Works with</option>
            </select>
          </div>

          {/* Default Sort */}
          <div>
            <label
              htmlFor="settings-default-sort"
              className="block font-medium text-[#111827] dark:text-[#f3f4f6]"
            >
              Default sort
            </label>
            <select
              id="settings-default-sort"
              value={settings.defaultSort}
              onChange={(e) => updateSettings({ defaultSort: e.target.value })}
              className="mt-1.5 h-9 w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 text-xs dark:border-[#26292e] dark:bg-[#0f1112]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Theme Segmented Control */}
          <div>
            <div className="font-medium text-[#111827] dark:text-[#f3f4f6]">
              Theme
            </div>
            <div className="mt-1.5 grid grid-cols-3 rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] p-1 dark:border-[#26292e] dark:bg-[#0f1112]">
              {[
                { id: "system", label: "System" },
                { id: "light", label: "Light" },
                { id: "dark", label: "Dark" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    theme === opt.id
                      ? "bg-[#ffffff] text-[#111827] shadow-xs dark:bg-[#26292e] dark:text-[#f3f4f6]"
                      : "text-[#6b7280] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Checkboxes */}
          <div className="space-y-2.5 border-t border-[#e5e7eb] pt-3 dark:border-[#26292e]">
            {[
              { key: "hideAi", label: "Hide AI repos" },
              { key: "showTopics", label: "Topics" },
              { key: "showStarsGained", label: "Stars gained" },
              {
                key: "showPicksCount",
                label: "How many times it was picked",
              },
              {
                key: "showGithubListCard",
                label: "Show the card linking to the list on GitHub",
              },
              {
                key: "showDiscoveryCards",
                label: "Right bar and in-list cards",
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center gap-2.5 text-xs text-[#111827] dark:text-[#f3f4f6]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(settings[item.key])}
                  onChange={(e) =>
                    updateSettings({ [item.key]: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[#15803d]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#e5e7eb] pt-3 dark:border-[#26292e]">
          <button
            type="button"
            onClick={resetSettings}
            className="rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-xs font-medium text-[#6b7280] hover:bg-[#f4f5f6] hover:text-[#111827] dark:border-[#26292e] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
          >
            Reset to defaults
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg bg-[#15803d] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
