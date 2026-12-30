"use client";

import { useCallback } from "react";
import Button from "@/components/Button";
import { CloseIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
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

  const closeSettings = useCallback(
    () => setSettingsOpen(false),
    [setSettingsOpen]
  );

  return (
    <Modal
      open={settingsOpen}
      onClose={closeSettings}
      labelledBy="settings-modal-title"
      panelClassName="max-h-[90vh] max-w-md overflow-y-auto rounded-lg p-5"
    >
        <div className="flex items-start justify-between border-b border-[#E0E0E0] pb-3 dark:border-[#2d2d2a]">
          <div>
            <h2 id="settings-modal-title" className="text-base font-bold">
              Settings
            </h2>
            <p className="text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
              Saved in this browser
            </p>
          </div>
          <Button
            variant="ghost"
            icon
            onClick={closeSettings}
            aria-label="Close settings"
          >
            <CloseIcon size={16} />
          </Button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Sidebar Shows */}
          <div>
            <label
              htmlFor="settings-sidebar-shows"
              className="block font-medium text-[#141414] dark:text-[#f5f5f4]"
            >
              Sidebar shows
            </label>
            <select
              id="settings-sidebar-shows"
              value={settings.sidebarShows}
              onChange={(e) => updateSettings({ sidebarShows: e.target.value })}
              className="mt-1.5 h-9 w-full rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#121211] dark:focus-visible:outline-[#34d399]"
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
              className="block font-medium text-[#141414] dark:text-[#f5f5f4]"
            >
              Default sort
            </label>
            <select
              id="settings-default-sort"
              value={settings.defaultSort}
              onChange={(e) => updateSettings({ defaultSort: e.target.value })}
              className="mt-1.5 h-9 w-full rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#121211] dark:focus-visible:outline-[#34d399]"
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
            <div
              id="settings-theme-label"
              className="font-medium text-[#141414] dark:text-[#f5f5f4]"
            >
              Theme
            </div>
            <div
              role="group"
              aria-labelledby="settings-theme-label"
              className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] p-1 dark:border-[#2d2d2a] dark:bg-[#121211]"
            >
              {[
                { id: "system", label: "System" },
                { id: "light", label: "Light" },
                { id: "dark", label: "Dark" },
              ].map((opt) => (
                <Button
                  key={opt.id}
                  variant="ghost"
                  active={theme === opt.id}
                  aria-pressed={theme === opt.id}
                  onClick={() => setTheme(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Checkboxes */}
          <div className="space-y-2.5 border-t border-[#E0E0E0] pt-3 dark:border-[#2d2d2a]">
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
                className="flex min-h-6 cursor-pointer items-center gap-2.5 text-xs text-[#141414] dark:text-[#f5f5f4]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(settings[item.key])}
                  onChange={(e) =>
                    updateSettings({ [item.key]: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#E0E0E0] pt-3 dark:border-[#2d2d2a]">
          <Button variant="secondary" onClick={resetSettings}>
            Reset to defaults
          </Button>
          <Button variant="primary" onClick={closeSettings}>
            Done
          </Button>
        </div>
    </Modal>
  );
}
