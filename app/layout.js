import { Inter, Geist_Mono } from "next/font/google";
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

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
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
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      {
        url: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      { url: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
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
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFFFF] text-[#141414] dark:bg-[#121211] dark:text-[#f5f5f4]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:inline-flex focus:items-center focus:rounded-md focus:bg-[#15803D] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-[#15803D] dark:focus:bg-[#34d399] dark:focus:text-[#09120c] dark:focus:outline-[#34d399]"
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
