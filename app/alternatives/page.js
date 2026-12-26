import AlternativesDirectory from "@/components/alternatives/AlternativesDirectory";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Open-Source Alternatives",
  description:
    "Browse commercial software products mapped to open-source GitHub alternatives.",
  path: "/alternatives",
  ogTitle: "Open-Source Alternatives — Githunt",
  imageAlt: "Open-Source Alternatives on Githunt",
});

export default function AlternativesPage() {
  return <AlternativesDirectory />;
}
