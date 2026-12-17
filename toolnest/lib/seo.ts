import { SITE, SITE_NAME, catInfo, type Tool } from "@/lib/data";

export const toolTitle = (t: Tool) => (t.cat === "calc" ? `${t.name} – Free Online Tool` : `${t.name} Online – Free, Fast and Private`);
export const toolDesc = (t: Tool) =>
  t.cat === "calc"
    ? `${t.desc} Free online ${t.name} with instant results. No signup needed.`
    : `${t.desc} Free online ${t.name}: no signup, no upload, works in your browser.`;

export function faq(t: Tool): [string, string][] {
  const file = t.cat !== "calc" || t.slug === "qr" ? t.slug !== "qr" : false;
  return [
    [`Is ${t.name} free?`, `Yes. ${t.name} on ${SITE_NAME} is free to use, with no signup and no daily limits.`],
    [file ? "Are my files safe?" : "Is my data stored?", file ? "Yes. Your files are processed inside your browser and are never uploaded to our servers." : "No. Everything is calculated in your browser and nothing is stored."],
    [`Does ${t.name} work on mobile?`, "Yes. It works on phones, tablets and computers in any modern browser."],
    ...(t.note ? ([[`Any limits when using ${t.name}?`, t.note]] as [string, string][]) : []),
  ];
}

export function toolLd(t: Tool) {
  const info = catInfo[t.cat];
  const url = `${SITE}/tools/${t.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebApplication", name: t.name, url, description: toolDesc(t), applicationCategory: "UtilitiesApplication", operatingSystem: "Any", browserRequirements: "Requires JavaScript", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "FAQPage", mainEntity: faq(t).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE },
        { "@type": "ListItem", position: 2, name: info.title, item: `${SITE}/${info.slug}` },
        { "@type": "ListItem", position: 3, name: t.name, item: url },
      ] },
    ],
  };
}

function safeIsoDate(raw: string | undefined): string {
  if (!raw) return "2026-12-09";
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? "2026-12-09" : parsed.toISOString().slice(0, 10);
}

export function blogPostLd(p: {
  slug: string;
  title: string;
  excerpt: string;
  image?: string;
  coverImage?: string;
  date?: string;
  updatedDate?: string;
  author?: string;
  keywords?: string[];
}) {
  const url = `${SITE}/blog/${p.slug}`;
  const rawImg = p.image || p.coverImage || "/blog/reduce-file-size.svg";
  const imgUrl = rawImg.startsWith("http") ? rawImg : `${SITE}${rawImg.startsWith("/") ? "" : "/"}${rawImg}`;
  const authorName = p.author || SITE_NAME;
  const kwList = Array.isArray(p.keywords) ? p.keywords.join(", ") : "";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: p.title,
        description: p.excerpt,
        image: imgUrl,
        datePublished: safeIsoDate(p.date),
        dateModified: safeIsoDate(p.updatedDate || p.date),
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        keywords: kwList,
        author: { "@type": "Person", name: authorName },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          logo: { "@type": "ImageObject", url: `${SITE}/blog/reduce-file-size.svg` },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
          { "@type": "ListItem", position: 3, name: p.title, item: url },
        ],
      },
    ],
  };
}
