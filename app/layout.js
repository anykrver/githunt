import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import AlternativesSearchBand from "@/components/AlternativesSearchBand";
import FooterWordmark from "@/components/FooterWordmark";
import GlobalOverlays from "@/components/GlobalOverlays";
import Navbar from "@/components/Navbar";
import { RepoProvider } from "@/components/RepoProvider";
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

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0F0E" },
  ],
};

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
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      {
        url: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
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
      <body className="min-h-full flex flex-col bg-[#f4f5f6] text-[#111827] dark:bg-[#0f1112] dark:text-[#f3f4f6]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:inline-flex focus:items-center focus:rounded-lg focus:bg-[#15803d] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-[#15803d] dark:focus:bg-emerald-400 dark:focus:text-[#09120c] dark:focus:outline-emerald-300"
        >
          Skip to main content
        </a>
        <Script
          id="gtm-init"
          strategy="afterInteractive"
        >{`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}</Script>
        <Script
          id="gtm-loader"
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-TJNB9P56"
        />
        <RepoProvider>
          <Navbar />
          {children}
          <footer>
            <AlternativesSearchBand />
            <FooterWordmark />
          </footer>
          <GlobalOverlays />
        </RepoProvider>
      </body>
    </html>
  );
}
