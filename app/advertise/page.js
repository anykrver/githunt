import AdvertiseView from "@/components/AdvertiseView";
import Breadcrumb from "@/components/Breadcrumb";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import {
  getAlternativesCatalogCached,
  getAreasWithSubareasCached,
} from "@/lib/serverRepos";

export const metadata = buildPageMetadata({
  title: "Advertise on Githunt",
  description:
    "Promote your developer tool or open-source product on Githunt and reach developers comparing software and trending GitHub repositories.",
  path: "/advertise",
  ogTitle: "Advertise on Githunt",
  imageAlt: "Sponsor placements on Githunt",
});

const FAQS = [
  {
    question: "How does the ad rotation work?",
    answer:
      "Every active sponsor rotates through the ad slots across the site. Each tier rotates twice as often as the one below it, keeping placements balanced and unobtrusive.",
  },
  {
    question: "What do I need to provide?",
    answer:
      "Your product name, destination URL, and a concise one-line description. For Gold and Platinum placements, we also format your logo for the homepage sponsor grid.",
  },
  {
    question: "How fast does my ad go live?",
    answer:
      "We review every placement before it goes live, usually within one business day. If we cannot approve a submission, we refund your payment in full.",
  },
  {
    question: "Can I cancel anytime?",
    answer:
      "Yes. Plans renew only while active and there is no minimum commitment. Email us at hello@githunt.tech to pause or cancel before your next billing cycle.",
  },
  {
    question: "Do you send invoices?",
    answer:
      "Yes. You receive an itemized invoice for every billing period.",
  },
  {
    question: "What products are not accepted?",
    answer:
      "We do not accept programmatic banner networks, crypto promotions, intrusive pop-ups, or third-party behavioral tracking pixels.",
  },
];

export default async function AdvertisePage() {
  const [areas, alternatives] = await Promise.all([
    getAreasWithSubareasCached(),
    getAlternativesCatalogCached(),
  ]);

  const totalRepos = areas.reduce((sum, area) => sum + (area.count || 0), 0);
  const topAreas = [...areas]
    .sort((a, b) => (b.count || 0) - (a.count || 0))
    .slice(0, 5)
    .map(({ value, label, count }) => ({ value, label, count }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "Advertise on Githunt",
        url: `${SITE_URL}/advertise`,
        description:
          "Promote your developer tool or open-source product on Githunt.",
      },
      buildBreadcrumbJsonLd([
        { name: "Home", url: "/" },
        { name: "Advertise", url: "/advertise" },
      ]),
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pt-12 focus:outline-none"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      <Breadcrumb
        backHref="/"
        backLabel="Back"
        items={[
          { label: "Home", href: "/" },
          { label: "Advertise" },
        ]}
        className="mb-10"
      />

      <AdvertiseView
        totalRepos={totalRepos}
        areasCount={areas.length}
        alternativesCount={alternatives.length}
        topAreas={topAreas}
        faqs={FAQS}
      />
    </main>
  );
}
