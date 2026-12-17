import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tools, catInfo, groupColor } from "@/lib/data";
import { toolTitle, toolDesc, faq, toolLd } from "@/lib/seo";
import { ToolGrid, Breadcrumb, JsonLd } from "@/components/ui";
import { ToolIcon } from "@/components/icons";
import ToolUI from "@/components/ToolUI";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = true;
export const generateStaticParams = () => tools.map((t) => ({ slug: t.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const t = tools.find((x) => x.slug === slug);
  if (!t) return {};
  return {
    title: toolTitle(t), description: toolDesc(t),
    alternates: { canonical: `/tools/${t.slug}` },
    openGraph: { title: toolTitle(t), description: toolDesc(t), url: `/tools/${t.slug}`, type: "website" },
    twitter: { card: "summary", title: toolTitle(t), description: toolDesc(t) },
  };
}
export default async function Page({ params }: P) {
  const { slug } = await params;
  const t = tools.find((x) => x.slug === slug);
  if (!t) notFound();
  const info = catInfo[t.cat];
  const color = t.color ?? groupColor[t.group] ?? "#5B4BD6";
  const isCalcOrQr = t.cat === "calc";
  const related = [...tools.filter((x) => x.group === t.group && x.slug !== slug), ...tools.filter((x) => x.cat === t.cat && x.group !== t.group)].slice(0, 6);
  return (
    <>
      <JsonLd data={toolLd(t)} />
      <section className="w tp">
        <Breadcrumb items={[["Home", "/"], [info.title, `/${info.slug}`], [t.name]]} />
        <div className="tn-studio-wrap">
          <ToolUI slug={t.slug} />
        </div>
      </section>
      {isCalcOrQr && (
        <>
          <section className="w sec">
            <div className="prose">
              <h2>Why use ToolNest {t.name}?</h2>
              <ul>
                <li>Free to use with no signup and no daily limits.</li>
                <li>Instant results that update as you type.</li>
                <li>Works on phones, tablets and computers.</li>
              </ul>
              <h2>Frequently asked questions</h2>
              {faq(t).map(([q, a]) => <div key={q}><h3>{q}</h3><p>{a}</p></div>)}
            </div>
          </section>
          <section className="w sec"><h2>More {info.label} you may like</h2><ToolGrid list={related} /></section>
        </>
      )}
    </>
  );
}
