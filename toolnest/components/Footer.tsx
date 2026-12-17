import Link from "next/link";
import { tools, social } from "@/lib/data";
import SocialIcon from "@/components/SocialIcon";

const pick = (slugs: string[]) => slugs.map((s) => tools.find((t) => t.slug === s)!);
const pdf = pick(["merge-pdf", "split-pdf", "compress-pdf", "pdf-to-jpg", "jpg-to-pdf", "pdf-to-word", "rotate-pdf", "sign-pdf", "unlock-pdf", "protect-pdf"]);
const img = tools.filter((t) => t.cat === "image");
const calc = tools.filter((t) => t.cat === "calc");
const col = (title: string, list: typeof tools, all: [string, string]) => (
  <div>
    <p className="fh">{title}</p>
    {list.map((t) => <Link key={t.slug} href={`/tools/${t.slug}`}>{t.name}</Link>)}
    <Link href={all[0]} style={{ color: "var(--acc)" }}>{all[1]}</Link>
  </div>
);

export default function Footer() {
  return (
    <footer className="w">
      <div className="ftb">
        <div className="ftg">
          <div><p className="fh" style={{ fontSize: 24 }}>ToolNest</p><p>Free PDF, image and calculator tools that are fast, private and simple.</p></div>
          {col("PDF Tools", pdf, ["/pdf-tools", "All PDF tools →"])}
          {col("Image Tools", img, ["/image-tools", "All image tools →"])}
          {col("Calculators", calc, ["/calculators", "All calculators →"])}
          <div>
            <p className="fh">Company</p>
            <Link href="/tools">All tools</Link><Link href="/about">About</Link><Link href="/blog">Blog</Link>
            <Link href="/contact">Contact</Link><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms</Link>
          </div>
        </div>
        <div className="cp">
          <span>© {new Date().getFullYear()} ToolNest. All rights reserved.</span>
          <div className="soc">
            {social.map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name} title={s.name}><SocialIcon name={s.name} /></a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
