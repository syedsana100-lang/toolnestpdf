"use client";
import { useState } from "react";

const HOME_FAQS = [
  {
    q: "What is ToolNest, and how do the online PDF and image tools work?",
    a: "ToolNest is a free, all-in-one browser-based utility suite offering 40+ PDF, image, AI document, and calculator tools. Every tool runs directly inside your web browser—simply select or drop your file, preview the live output in the workspace, and your processed file downloads automatically without installing any software.",
  },
  {
    q: "Are my PDFs, resumes, and personal documents safe and private on ToolNest?",
    a: "Yes. Your files are processed locally inside your browser using client-side technology and are never uploaded or stored on external servers. Once you close or refresh the page, your document data stays completely private on your device.",
  },
  {
    q: "How do I convert PDF to Word, Excel, or PowerPoint without losing formatting?",
    a: "Open PDF to Word, PDF to Excel, or PDF to PowerPoint from the home page, upload your PDF, inspect the formatted preview in the workspace, and click Convert. ToolNest preserves headings, bold text, bullet points, section dividers, and multi-column tables cleanly.",
  },
  {
    q: "What are the new PDF Intelligence tools (AI Summarizer, Translate PDF, PDF to Markdown)?",
    a: "Under the PDF Intelligence tab, AI Summarizer extracts key bullet points and executive takeaways from long PDFs; Translate PDF translates documents into Hindi, English, Spanish, French, German, Arabic, or Japanese while keeping layout intact; and PDF to Markdown converts PDFs into clean Markdown for notes and LLMs.",
  },
  {
    q: "How can I lock, unlock, sign, or redact sensitive information in a PDF?",
    a: "Select the PDF Security tab on the home page to access Protect PDF (add password encryption), Unlock PDF (remove password from PDFs you own), Sign PDF (draw and place your electronic signature), Redact PDF (permanently black out confidential text), and Compare PDF.",
  },
  {
    q: "Can I compress PDFs or resize and edit images in bulk?",
    a: "Yes. Compress PDF lets you choose Extreme, Recommended, or Less compression with live size estimation. Our Image Tools also support batch compressing, resizing, upscaling (2x–4x), cropping, rotating, watermarking, and converting between JPG, PNG, and WebP.",
  },
  {
    q: "Is ToolNest completely free, and does it work on mobile phones?",
    a: "Yes. ToolNest is 100% free with no signup, no watermarks, and no daily file limits, and works smoothly across Android, iOS, Windows, macOS, and all modern browsers.",
  },
];

export default function HomeFaq() {
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const toggle = (idx: number) => {
    setPinnedIdx((prev) => (prev === idx ? null : idx));
  };

  return (
    <section className="w sec tn-faq-sec" aria-labelledby="home-faq-heading">
      <div className="tn-faq-head">
        <span className="tn-faq-pill">Got Questions?</span>
        <h2 id="home-faq-heading">
          Frequently Asked Questions About ToolNest PDF &amp; File Tools
        </h2>
        <p>
          Hover over or click any question below to explore how our PDF, image, AI intelligence, and calculator tools work.
        </p>
      </div>

      <div className="tn-faq-list">
        {HOME_FAQS.map((item, idx) => {
          const isOpen = pinnedIdx === idx || hoveredIdx === idx;
          return (
            <div
              key={item.q}
              className={`tn-faq-item ${isOpen ? "open" : ""}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <button
                type="button"
                className="tn-faq-btn"
                aria-expanded={isOpen}
                onClick={() => toggle(idx)}
              >
                <span className="tn-faq-qwrap">
                  <span className="tn-faq-num">0{idx + 1}</span>
                  <span>{item.q}</span>
                </span>
                <span className="tn-faq-chev-box">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="tn-faq-chev"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </span>
              </button>
              <div className={`tn-faq-collapse ${isOpen ? "expanded" : ""}`}>
                <div className="tn-faq-collapse-inner">
                  <div className="tn-faq-ans">{item.a}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
