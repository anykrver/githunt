import DirectoryView from "@/components/DirectoryView";

export const metadata = {
  title: "Alternatives — Githunt",
  description: "Open-source alternatives to proprietary software and tools.",
};

export default function AlternativesPage() {
  return <DirectoryView mode="alternatives" />;
}
