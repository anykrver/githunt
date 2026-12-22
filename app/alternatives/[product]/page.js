import { Suspense } from "react";
import AlternativeDetailView from "@/components/alternatives/AlternativeDetailView";

export async function generateMetadata({ params }) {
  const { product } = await params;
  const decoded = decodeURIComponent(product);
  return {
    title: `Alternatives to ${decoded} — Githunt`,
    description: `Open-source GitHub alternatives to ${decoded}, ranked by momentum and stars.`,
  };
}

async function AlternativeProductContent({ params }) {
  const { product } = await params;
  return <AlternativeDetailView productName={decodeURIComponent(product)} />;
}

export default function AlternativeProductPage({ params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6">
          <div className="mb-4 h-6 w-40 rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
          <div className="h-64 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </main>
      }
    >
      <AlternativeProductContent params={params} />
    </Suspense>
  );
}
