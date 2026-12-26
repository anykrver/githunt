import { Geist, Geist_Mono } from "next/font/google";
import AlternativesSearchBand from "@/components/AlternativesSearchBand";
import AuthModal from "@/components/AuthModal";
import FooterWordmark from "@/components/FooterWordmark";
import LeftDrawer from "@/components/LeftDrawer";
import Navbar from "@/components/Navbar";
import NewsletterModal from "@/components/NewsletterModal";
import { RepoProvider } from "@/components/RepoProvider";
import SettingsModal from "@/components/SettingsModal";
import SubmitRepoModal from "@/components/SubmitRepoModal";
import "./globals.css";

import {
  DEFAULT_OG_IMAGE_ALT,
  DEFAULT_OG_IMAGE_PATH,
  SITE_NAME,
  SITE_URL,
  buildOgImage,
} from "@/lib/seo";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Githunt — Trending Open-Source Repos & SaaS Alternatives",
    template: "%s | Githunt",
  },
  description:
    "Discover fast-growing GitHub repositories, weekly open-source releases, and self-hosted alternatives to paid SaaS tools. Curated daily for developers.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Githunt — Open-source repos ranked by real momentum",
    description:
      "Skip the noise. Browse trending GitHub projects, new weekly launches, and open-source replacements for paid software.",
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
    images: [buildOgImage(DEFAULT_OG_IMAGE_ALT)],
  },
  twitter: {
    card: "summary_large_image",
    title: "Githunt — Open-source repos ranked by real momentum",
    description:
      "Skip the noise. Browse trending GitHub projects, new weekly launches, and open-source replacements for paid software.",
    images: [DEFAULT_OG_IMAGE_PATH],
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          async
          src="https://www.googletagmanager.com/gtm.js?id=GTM-TJNB9P56"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#f4f5f6] text-[#111827] dark:bg-[#0f1112] dark:text-[#f3f4f6]">
        <RepoProvider>
          <Navbar />
          {children}
          <AlternativesSearchBand />
          <FooterWordmark />
          <LeftDrawer />
          <SettingsModal />
          <NewsletterModal />
          <AuthModal />
          <SubmitRepoModal />
        </RepoProvider>
      </body>
    </html>
  );
}
