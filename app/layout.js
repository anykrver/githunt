import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import LeftDrawer from "@/components/LeftDrawer";
import Navbar from "@/components/Navbar";
import NewsletterModal from "@/components/NewsletterModal";
import { RepoProvider } from "@/components/RepoProvider";
import SettingsModal from "@/components/SettingsModal";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Githunt — Open-source repos worth a look",
  description:
    "Open-source repos worth a look, gathered from across the web and refreshed every two days.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f4f5f6] text-[#111827] dark:bg-[#0f1112] dark:text-[#f3f4f6]">
        <RepoProvider>
          <Navbar />
          {children}
          <LeftDrawer />
          <SettingsModal />
          <NewsletterModal />
        </RepoProvider>
        <Script
          id="gtm-script"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-WJH234NN"
          strategy="afterInteractive"
        />
        <Script id="gtm-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
      </body>
    </html>
  );
}
