import Link from "next/link";
import { tools, posts, groupsOf, type Tool } from "@/lib/data";
import { ToolIcon } from "@/components/icons";

export const PageHead = ({ t, s }: { t: string; s: string }) => (
  <section className="w hero" style={{ paddingBottom: 8 }}><h1>{t}</h1><p className="lead">{s}</p></section>
);

export function Breadcrumb({ items }: { items: [string, string?][] }) {
  return (
    <nav className="bc" aria-label="Breadcrumb">
      {items.map(([label, href], i) => (
        <span key={label}>{i > 0 && " / "}{href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}</span>
      ))}
    </nav>
  );
}

export function ToolGrid({ list = tools }: { list?: Tool[] }) {
  return (
    <div className="g tn-square-grid">
      {list.map((t) => (
        <Link key={t.slug} href={`/tools/${t.slug}`} className="c tn-square-card" style={{ position: "relative" }}>
          {t.isNew && (
            <span className="tn-new-badge">
              New!
            </span>
          )}
          <div className="tn-card-icon-wrap">
            <ToolIcon slug={t.slug} size={48} />
          </div>
          <strong className="tn-card-heading">{t.name}</strong>
          <p className="tn-card-desc">{t.desc}</p>
        </Link>
      ))}
    </div>
  );
}

export function GroupedTools({ cat }: { cat: string }) {
  return (
    <>
      {groupsOf(cat).map((g) => (
        <section key={g.name} className="sec"><h2>{g.name}</h2><ToolGrid list={g.list} /></section>
      ))}
    </>
  );
}

export function PostGrid({ list = posts }: { list?: typeof posts }) {
  return (
    <div className="g pg">
      {list.map((p) => (
        <Link key={p.slug} href={`/blog/${p.slug}`} className="c pc">
          {p.image && <img src={p.image} alt={p.alt} className="pimg" width={1200} height={630} loading="lazy" />}
          <span className="pb">
            <span className="tag" style={{ alignSelf: "flex-start", fontSize: 13, padding: "5px 12px" }}>{p.cat}</span>
            <strong>{p.title}</strong><p>{p.excerpt}</p><p style={{ fontSize: 13 }}>{p.date}</p>
          </span>
        </Link>
      ))}
    </div>
  );
}

export function Prose({ title, paras }: { title: string; paras: string[] }) {
  return (
    <section className="w sec"><div className="prose">
      <h1 style={{ fontSize: "clamp(30px,5vw,44px)" }}>{title}</h1>
      {paras.map((p, i) => <p key={i}>{p}</p>)}
    </div></section>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
