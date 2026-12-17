"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

export interface VisualSlot {
  id: string;
  label: string;
  defaultImage: string;
  defaultCaption: string;
  defaultAlt: string;
}

export interface ArticleSection {
  h2: string;
  h3?: string;
  h4?: string;
  h5?: string;
  h6?: string;
  paragraphs: string[];
  bullets?: string[];
  visualSlot?: VisualSlot;
}

export interface BlogArticleData {
  slug: string;
  title: string;
  cat: string;
  date: string;
  updatedDate: string;
  readTime: string;
  author: string;
  role: string;
  excerpt: string;
  coverImage: string;
  coverAlt: string;
  keywords: string[];
  sections: ArticleSection[];
}

export default function BlogArticleStudio({ article }: { article: BlogArticleData }) {
  const [readProgress, setReadProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [customVisuals, setCustomVisuals] = useState<Record<string, { src: string; caption: string }>>({});
  const activeUploadSlotRef = useRef<VisualSlot | null>(null);
  const visualInputRef = useRef<HTMLInputElement>(null);

  const storageKey = `toolnest-blog-visuals-${article.slug}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setCustomVisuals(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  useEffect(() => {
    const onScroll = () => {
      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop || 0;
      const scrollHeight = docEl.scrollHeight - docEl.clientHeight;
      if (scrollHeight > 0) {
        setReadProgress(Math.min(100, Math.max(0, Math.round((scrollTop / scrollHeight) * 100))));
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const triggerSlotUpload = (slot: VisualSlot) => {
    activeUploadSlotRef.current = slot;
    visualInputRef.current?.click();
  };

  const handleVisualFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    const slot = activeUploadSlotRef.current;
    if (!f || !slot) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const next = {
        ...customVisuals,
        [slot.id]: {
          src: reader.result,
          caption: `${slot.label}: ${f.name}`,
        },
      };
      setCustomVisuals(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore quota limits for large files
      }
    };
    reader.readAsDataURL(f);
    e.target.value = "";
  };

  const resetSlotVisual = (slotId: string) => {
    const next = { ...customVisuals };
    delete next[slotId];
    setCustomVisuals(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const handleCopyShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="tn-blog-studio">
      {/* Top Reading Progress Bar */}
      <div className="tn-read-bar" aria-hidden="true">
        <div className="tn-read-bar-fill" style={{ width: `${readProgress}%` }} />
      </div>

      <input
        ref={visualInputRef}
        type="file"
        accept="image/*"
        className="sr"
        onChange={handleVisualFileChange}
      />

      {/* Breadcrumb + Category + Share */}
      <div className="tn-blog-topbar">
        <nav className="bc" aria-label="Breadcrumb">
          <Link href="/">Home</Link> / <Link href="/blog">Blog</Link> /{" "}
          <span aria-current="page">{article.title}</span>
        </nav>

        <button type="button" className="tn-share-chip" onClick={handleCopyShare}>
          {copied ? "✓ Link Copied" : "Share Article"}
        </button>
      </div>

      <article className="tn-article-card" itemScope itemType="https://schema.org/BlogPosting">
        <div className="tn-article-meta-top">
          <span className="tn-blog-cat-pill">{article.cat}</span>
          <span className="tn-blog-read-badge">{article.readTime}</span>
          <span className="tn-blog-read-badge">{readProgress}% read</span>
        </div>

        {/* H1 Post Title */}
        <h1 className="tn-article-h1" itemProp="headline">
          {article.title}
        </h1>

        <p className="tn-article-excerpt" itemProp="description">
          {article.excerpt}
        </p>

        {/* Author & 2026 Publish / Update Dates */}
        <div className="tn-author-strip">
          <div className="tn-author-avatar" aria-hidden="true">
            {article.author
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div className="tn-author-info">
            <strong itemProp="author">{article.author}</strong>
            <span>
              {article.role} · Published {article.date} · Updated {article.updatedDate}
            </span>
          </div>
        </div>

        {/* Hero Cover Image Directly Below Title */}
        <figure className="tn-hero-figure" itemProp="image">
          <img
            src={article.coverImage}
            alt={article.coverAlt}
            width={1200}
            height={630}
            className="tn-hero-img"
          />
          <figcaption className="tn-figcaption">{article.coverAlt}</figcaption>
        </figure>

        {/* Quick Table of Contents (H2 -> H6 Outline) */}
        <aside className="tn-toc-box" aria-label="Table of contents">
          <div className="tn-toc-title">Table of Contents</div>
          <ul className="tn-toc-list">
            {article.sections.map((sec, idx) => (
              <li key={sec.h2} className="tn-toc-item">
                <a href={`#sec-${idx + 1}`}>
                  <span>{sec.h2}</span>
                </a>
                {sec.h3 && (
                  <div className="tn-toc-sub">
                    <span>• {sec.h3}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </aside>

        {/* Rich Multi-Heading Body Content + 3 Mid-Article Visual Slots */}
        <div className="tn-article-body" itemProp="articleBody">
          {article.sections.map((sec, idx) => {
            const custom = sec.visualSlot ? customVisuals[sec.visualSlot.id] : undefined;
            const activeImg = custom?.src || sec.visualSlot?.defaultImage;
            const activeCaption = custom?.caption || sec.visualSlot?.defaultCaption;
            const activeAlt = sec.visualSlot?.defaultAlt || sec.h2;

            return (
              <section key={sec.h2} id={`sec-${idx + 1}`} className="tn-sec-block">
                <h2 className="tn-sec-h2">{sec.h2}</h2>

                {sec.paragraphs.map((p, pIdx) => (
                  <p key={pIdx} className="tn-body-p">
                    {p}
                  </p>
                ))}

                {sec.h3 && (
                  <h3 className="tn-sec-h3">{sec.h3}</h3>
                )}

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="tn-body-list">
                    {sec.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}

                {sec.h4 && (
                  <h4 className="tn-sec-h4">{sec.h4}</h4>
                )}

                {sec.h5 && (
                  <h5 className="tn-sec-h5">{sec.h5}</h5>
                )}

                {sec.h6 && (
                  <h6 className="tn-sec-h6">{sec.h6}</h6>
                )}

                {/* Mid-Article Visual Slot (Supports Custom Image Upload + Preview) */}
                {sec.visualSlot && (
                  <figure className="tn-mid-visual">
                    <div className="tn-mid-visual-top">
                      <span className="tn-visual-slot-badge">{sec.visualSlot.label}</span>
                      <div className="tn-visual-actions">
                        <button
                          type="button"
                          className="tn-visual-upload-btn"
                          onClick={() => triggerSlotUpload(sec.visualSlot!)}
                        >
                          + Add / Change Visual Image
                        </button>
                        {custom && (
                          <button
                            type="button"
                            className="tn-visual-reset-btn"
                            onClick={() => resetSlotVisual(sec.visualSlot!.id)}
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="tn-mid-visual-frame">
                      <img
                        src={activeImg}
                        alt={activeAlt}
                        width={1200}
                        height={630}
                        loading="lazy"
                        className="tn-mid-visual-img"
                      />
                    </div>

                    <figcaption className="tn-figcaption">{activeCaption}</figcaption>
                  </figure>
                )}
              </section>
            );
          })}
        </div>

        {/* Topic Tags + CTA Footer */}
        <div className="tn-article-tags">
          {article.keywords.map((kw) => (
            <span key={kw} className="tn-kw-pill">
              #{kw}
            </span>
          ))}
        </div>

        <div className="tn-article-cta-box">
          <div>
            <h3>Ready to apply these tips on your files?</h3>
            <p>Use ToolNest browser tools for free with zero signup and instant downloads.</p>
          </div>
          <Link href="/tools" className="btn">
            Explore All Tools →
          </Link>
        </div>
      </article>
    </div>
  );
}
