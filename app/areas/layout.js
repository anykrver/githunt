import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Browse by Area",
  description:
    "Explore curated open-source repositories organized by software area and subarea.",
  path: "/areas",
  ogTitle: "Browse Open-Source Repos by Area — Githunt",
  imageAlt: "Browse repositories by area on Githunt",
});

export default function AreasLayout({ children }) {
  return children;
}
