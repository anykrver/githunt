import DirectoryView from "@/components/DirectoryView";

export const metadata = {
  title: "Trending — Githunt",
  description: "Open-source repositories ranked by weekly star momentum.",
};

export default function TrendingPage() {
  return <DirectoryView mode="trending" />;
}
