import { Geist, Geist_Mono } from "next/font/google";
import Header from "@/components/Header";
import { RepoProvider } from "@/components/RepoProvider";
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
  title:
    "Githunt — Open-source repos worth a look, gathered from across the web and refreshed every two days.",
  description:
    "Open-source repos worth a look, gathered from across the web and refreshed every two days.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#09090b] text-[#fafafa]">
        <RepoProvider>
          <Header />
          {children}
        </RepoProvider>
      </body>
    </html>
  );
}
