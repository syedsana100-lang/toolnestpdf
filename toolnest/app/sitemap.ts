import type { MetadataRoute } from "next";
import { SITE, tools, posts } from "@/lib/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const top = [["", 1], ["/tools", 0.9], ["/pdf-tools", 0.9], ["/image-tools", 0.9], ["/calculators", 0.8], ["/blog", 0.7], ["/about", 0.4], ["/contact", 0.4], ["/privacy", 0.2], ["/terms", 0.2]] as const;
  return [
    ...top.map(([p, priority]) => ({ url: SITE + p, lastModified: now, changeFrequency: "weekly" as const, priority })),
    ...tools.map((t) => ({ url: `${SITE}/tools/${t.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...posts.map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
