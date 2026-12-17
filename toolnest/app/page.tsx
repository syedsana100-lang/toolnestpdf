import type { Metadata } from "next";
import ToolFinder from "@/components/ToolFinder";
import HomeFaq from "@/components/HomeFaq";
import { PostGrid, JsonLd } from "@/components/ui";
import { SITE, SITE_NAME } from "@/lib/data";

export const metadata: Metadata = {
  title: { absolute: "ToolNest – Free Online PDF, Image and Calculator Tools" },
  description: "Merge, split, compress, convert, sign and protect PDFs, edit images and use EMI, SIP and GST calculators. Free, private and no signup.",
  alternates: { canonical: "/" },
  openGraph: { title: "ToolNest – Free Online PDF, Image and Calculator Tools", description: "All the PDF and image tools you need in one place. Free, private and no signup.", url: SITE, type: "website" },
};

const why = [
  ["Private by design", "PDF and image tools run inside your browser. Your files are never uploaded to a server."],
  ["Fast on any device", "Lightweight pages that work on phones, tablets and computers without installing anything."],
  ["Free, no signup", "Use every tool as often as you like. No account, no watermark and no daily limit."],
];

export default function Home() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE }} />
      <section className="w hero">
        <div className="bl" style={{ left: 0, top: 20, width: 110, height: 110, background: "var(--p2)" }} />
        <div className="bl" style={{ right: 0, top: 90, width: 90, height: 90, background: "var(--p1)" }} />
        <span className="tag">Free · No signup · Files never leave your device</span>
        <h1>All the PDF and image tools you need, in one place</h1>
        <p className="lead">Merge, split, compress, convert, sign and edit. Fast, private and easy to use on any phone or computer.</p>
      </section>
      <section className="w sec" style={{ paddingTop: 8 }}>
        <h2 className="sr">All online tools</h2>
        <ToolFinder />
      </section>
      <section className="w sec">
        <h2>Why use ToolNest?</h2>
        <div className="g g3">{why.map(([t, d]) => <div key={t} className="c"><h3 style={{ margin: 0, fontSize: 19 }}>{t}</h3><p>{d}</p></div>)}</div>
      </section>
      <HomeFaq />
      <section className="w sec"><h2>From the blog</h2><PostGrid /></section>
    </>
  );
}
