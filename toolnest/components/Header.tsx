"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { groupsOf } from "@/lib/data";
import { ToolIcon } from "@/components/icons";

const NAV = [
  { cat: "pdf", href: "/pdf-tools", label: "All PDF Tools", mega: true },
  { cat: "image", href: "/image-tools", label: "All Image Tools", mega: false },
  { cat: "calc", href: "/calculators", label: "All Calculators", mega: false },
];
const CH = <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginLeft: 4 }}><path d="M6 9l6 6 6-6" /></svg>;

export default function Header() {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState("");
  const path = usePathname();
  useEffect(() => { setOpen(false); setSub(""); }, [path]);
  const mobile = () => window.matchMedia("(max-width:1024px)").matches;
  return (
    <header className="hdr">
      <div className={`pill${open ? " open" : ""}`}>
        <Link href="/" className="logo"><span className="lg">T</span>ToolNest</Link>
        <button className="burger" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <nav className="menu" aria-label="Main">
          {NAV.map((n) => (
            <div key={n.cat} className={`has-sub${n.mega ? " mega" : ""}${sub === n.cat ? " show" : ""}`}>
              <Link href={n.href} onClick={(e) => { if (mobile()) { e.preventDefault(); setSub(sub === n.cat ? "" : n.cat); } }}>{n.label}{CH}</Link>
              <div className="sub">
                <div className={`sub-in${n.mega ? " mg" : ""}`} style={{ "--n": groupsOf(n.cat).length } as React.CSSProperties}>
                  {groupsOf(n.cat).map((g) => (
                    <div className="sg" key={g.name}>
                      <span className="sh">{g.name}</span>
                      {g.list.map((t) => (
                        <Link key={t.slug} href={`/tools/${t.slug}`} className="si"><ToolIcon slug={t.slug} size={24} />{t.name}</Link>
                      ))}
                    </div>
                  ))}
                  <Link href={n.href} className="all">View {n.label} →</Link>
                </div>
              </div>
            </div>
          ))}
          <Link href="/blog">Blog</Link>
          <Link href="/contact" className="cta">Contact</Link>
        </nav>
      </div>
    </header>
  );
}
