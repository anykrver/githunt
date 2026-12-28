"use client";

import dynamic from "next/dynamic";
import { useRepos } from "@/components/RepoProvider";

const LeftDrawer = dynamic(() => import("@/components/LeftDrawer"));
const SettingsModal = dynamic(() => import("@/components/SettingsModal"));
const NewsletterModal = dynamic(() => import("@/components/NewsletterModal"));
const AuthModal = dynamic(() => import("@/components/AuthModal"));
const SubmitRepoModal = dynamic(() => import("@/components/SubmitRepoModal"));

export default function GlobalOverlays() {
  const {
    leftDrawerOpen,
    settingsOpen,
    newsletterOpen,
    authOpen,
    submitRepoOpen,
  } = useRepos();

  return (
    <>
      {leftDrawerOpen && <LeftDrawer />}
      {settingsOpen && <SettingsModal />}
      {newsletterOpen && <NewsletterModal />}
      {authOpen && <AuthModal />}
      {submitRepoOpen && <SubmitRepoModal />}
    </>
  );
}
