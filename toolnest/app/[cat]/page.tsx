import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catInfo } from "@/lib/data";
import { PageHead, GroupedTools, Breadcrumb } from "@/components/ui";

const entries = Object.entries(catInfo).map(([cat, i]) => ({ cat, ...i }));
type P = { params: Promise<{ cat: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => entries.map((e) => ({ cat: e.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { cat } = await params;
  const e = entries.find((x) => x.slug === cat);
  return e ? { title: e.title, description: e.desc, alternates: { canonical: `/${e.slug}` }, openGraph: { title: e.title, description: e.desc, url: `/${e.slug}` } } : {};
}
export default async function Page({ params }: P) {
  const { cat } = await params;
  const e = entries.find((x) => x.slug === cat);
  if (!e) notFound();
  return (
    <>
      <section className="w hero" style={{ paddingBottom: 8 }}>
        <Breadcrumb items={[["Home", "/"], [e.title]]} />
        <h1>{e.title}</h1><p className="lead">{e.desc}</p>
      </section>
      <div className="w"><GroupedTools cat={e.cat} /></div>
    </>
  );
}
