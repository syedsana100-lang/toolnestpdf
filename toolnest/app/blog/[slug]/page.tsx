import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { posts, SITE, SITE_NAME } from "@/lib/data";
import { getRichArticle } from "@/lib/blogArticles";
import { blogPostLd } from "@/lib/seo";
import BlogArticleStudio from "@/components/BlogArticleStudio";
import { PostGrid, JsonLd } from "@/components/ui";

type P = { params: Promise<{ slug: string }> };

export const dynamicParams = true;
export const generateStaticParams = () => posts.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const basePost = posts.find((x) => x.slug === slug);
  if (!basePost) return {};
  const rich = getRichArticle(slug);
  const canonicalUrl = `${SITE}/blog/${rich.slug}`;

  return {
    title: rich.title,
    description: rich.excerpt,
    keywords: rich.keywords,
    authors: [{ name: rich.author }],
    alternates: { canonical: `/blog/${rich.slug}` },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      siteName: SITE_NAME,
      title: rich.title,
      description: rich.excerpt,
      publishedTime: new Date(rich.date).toISOString(),
      modifiedTime: new Date(rich.updatedDate).toISOString(),
      images: [{ url: rich.coverImage, width: 1200, height: 630, alt: rich.coverAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: rich.title,
      description: rich.excerpt,
      images: [rich.coverImage],
    },
  };
}

export default async function Page({ params }: P) {
  const { slug } = await params;
  const basePost = posts.find((x) => x.slug === slug);
  if (!basePost) notFound();
  const rich = getRichArticle(slug);

  return (
    <>
      <JsonLd data={blogPostLd(rich)} />
      <section className="w sec" style={{ paddingTop: 12 }}>
        <BlogArticleStudio article={rich} />
      </section>
      <section className="w sec">
        <h2>More articles</h2>
        <PostGrid list={posts.filter((x) => x.slug !== slug)} />
      </section>
    </>
  );
}
