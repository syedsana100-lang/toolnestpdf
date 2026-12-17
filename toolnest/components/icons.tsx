import type { ReactNode } from "react";
import { tools, groupColor } from "@/lib/data";

const P = (d: string) => <path d={d} />;
const L = (ch: string, x: number, y: number, sz = 11) => (
  <text x={x} y={y} fontSize={sz} fontWeight="800" textAnchor="middle" fill="#ffffff" stroke="none">
    {ch}
  </text>
);

const G: Record<string, ReactNode> = {
  merge: (
    <>
      <rect x="2" y="3" width="8" height="10" rx="1.8" fill="#ffffff" fillOpacity="0.28" />
      <rect x="14" y="11" width="8" height="10" rx="1.8" fill="#ffffff" fillOpacity="0.28" />
      {P("M4 6h4M4 9h3M16 14h4M16 17h3M11 7l3 3-3 3M13 10H9")}
    </>
  ),
  split: (
    <>
      <rect x="2" y="4" width="7" height="16" rx="1.5" fill="#ffffff" fillOpacity="0.24" />
      <rect x="15" y="4" width="7" height="16" rx="1.5" fill="#ffffff" fillOpacity="0.24" />
      {P("M12 3v18M8 12H4M20 12h-4M6 10l-2 2 2 2M18 10l2 2-2 2")}
    </>
  ),
  trash: (
    <>
      <path d="M5 4h10l4 4v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V5.5A1.5 1.5 0 0 1 5.5 4z" fill="#ffffff" fillOpacity="0.22" />
      {P("M9 10l6 6M15 10l-6 6")}
    </>
  ),
  extract: (
    <>
      <rect x="3" y="7" width="12" height="14" rx="2" fill="#ffffff" fillOpacity="0.22" />
      {P("M13 3h8v8M21 3l-9 9M7 13h4M7 16h6")}
    </>
  ),
  organize: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" fill="#ffffff" fillOpacity="0.32" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" fill="#ffffff" fillOpacity="0.32" />
      {P("M14 5h4a2 2 0 0 1 2 2v3M10 19H6a2 2 0 0 1-2-2v-3M16 3l-2 2 2 2M8 21l2-2-2-2")}
    </>
  ),
  scan: (
    <>
      <rect x="5" y="5" width="14" height="14" rx="2" fill="#ffffff" fillOpacity="0.22" />
      {P("M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M3 12h18")}
    </>
  ),
  compress: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2.5" fill="#ffffff" fillOpacity="0.28" />
      {P("M3 3l5 5M8 4v4H4M21 3l-5 5M16 4v4h4M3 21l5-5M8 20v-4H4M21 21l-5-5M16 20v-4h4")}
    </>
  ),
  repair: (
    <>
      <circle cx="12" cy="12" r="8.5" fill="#ffffff" fillOpacity="0.2" />
      {P("M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l2.8-2.8a5 5 0 0 1-6.6 6.6l-6.2 6.2a1.8 1.8 0 0 1-2.5-2.5l6.2-6.2a5 5 0 0 1 6.6-6.6l-3.3 3.3z")}
    </>
  ),
  ocr: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#ffffff" fillOpacity="0.2" />
      {P("M7 8V6h10v2M12 6v12M9.5 18h5M5 12h14")}
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" fill="#ffffff" fillOpacity="0.24" />
      <circle cx="8.5" cy="9" r="1.5" fill="#ffffff" />
      {P("M3 16l5-5 4 4 3-3 6 6")}
    </>
  ),
  "image-out": (
    <>
      <rect x="3" y="6" width="13" height="14" rx="2" fill="#ffffff" fillOpacity="0.26" />
      <circle cx="7.5" cy="10.5" r="1.3" fill="#ffffff" />
      {P("M3 17l4-4 3 3 2-2 4 4M16 3h5v5M21 3l-6 6")}
    </>
  ),
  "word-in": (
    <>
      <rect x="3" y="4" width="13" height="16" rx="2" fill="#ffffff" fillOpacity="0.26" />
      {L("W", 9.5, 15.5, 11)}
      {P("M17 14l4 4m0-3.5V18h-3.5")}
    </>
  ),
  "ppt-in": (
    <>
      <rect x="3" y="4" width="13" height="16" rx="2" fill="#ffffff" fillOpacity="0.26" />
      {L("P", 9.5, 15.5, 11)}
      {P("M17 14l4 4m0-3.5V18h-3.5")}
    </>
  ),
  "excel-in": (
    <>
      <rect x="3" y="4" width="13" height="16" rx="2" fill="#ffffff" fillOpacity="0.26" />
      {L("X", 9.5, 15.5, 11)}
      {P("M17 14l4 4m0-3.5V18h-3.5")}
    </>
  ),
  "word-out": (
    <>
      <rect x="8" y="4" width="13" height="16" rx="2" fill="#ffffff" fillOpacity="0.26" />
      {L("W", 14.5, 15.5, 11)}
      {P("M7 8L3 4m0 3.5V4h3.5")}
    </>
  ),
  "ppt-out": (
    <>
      <rect x="8" y="4" width="13" height="16" rx="2" fill="#ffffff" fillOpacity="0.26" />
      {L("P", 14.5, 15.5, 11)}
      {P("M7 8L3 4m0 3.5V4h3.5")}
    </>
  ),
  "excel-out": (
    <>
      <rect x="8" y="4" width="13" height="16" rx="2" fill="#ffffff" fillOpacity="0.26" />
      {L("X", 14.5, 15.5, 11)}
      {P("M7 8L3 4m0 3.5V4h3.5")}
    </>
  ),
  html: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" fill="#ffffff" fillOpacity="0.22" />
      {P("M8 9l-3 3 3 3M16 9l3 3-3 3M13.5 7.5l-3 9")}
    </>
  ),
  markdown: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" fill="#ffffff" fillOpacity="0.24" />
      {L("{#}", 12, 15.5, 10)}
    </>
  ),
  rotate: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" fill="#ffffff" fillOpacity="0.24" />
      {P("M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5")}
    </>
  ),
  numbers: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" fill="#ffffff" fillOpacity="0.24" />
      {L("#123", 12, 15, 9)}
    </>
  ),
  stamp: (
    <>
      <rect x="4" y="15" width="16" height="4" rx="1.5" fill="#ffffff" fillOpacity="0.3" />
      {P("M9.5 11V6.5a2.5 2.5 0 0 1 5 0V11M6 15a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2H6zM4 20h16")}
    </>
  ),
  crop: (
    <>
      <rect x="6" y="6" width="12" height="12" fill="#ffffff" fillOpacity="0.22" />
      {P("M6 3v13a2 2 0 0 0 2 2h13M3 6h13a2 2 0 0 1 2 2v13")}
    </>
  ),
  edit: (
    <>
      <rect x="3" y="4" width="14" height="16" rx="2" fill="#ffffff" fillOpacity="0.22" />
      {P("M11 20l1-4L19 9a2.1 2.1 0 0 1 3 3l-7 7-4 1zM17 11l3 3M6 9h5M6 13h3")}
    </>
  ),
  forms: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" fill="#ffffff" fillOpacity="0.24" />
      {P("M8.5 8h7M8.5 12h7M8.5 16h4")}
      <circle cx="16.5" cy="16" r="1.5" fill="#ffffff" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" fill="#ffffff" fillOpacity="0.26" />
      {P("M5 11h14v9H5zM8.5 11V8a3.5 3.5 0 0 1 6.7-1.2")}
      <circle cx="12" cy="15.5" r="1.3" fill="#ffffff" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" fill="#ffffff" fillOpacity="0.26" />
      {P("M5 11h14v9H5zM8.5 11V8a3.5 3.5 0 0 1 7 0v3")}
      <circle cx="12" cy="15.5" r="1.3" fill="#ffffff" />
    </>
  ),
  sign: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" fill="#ffffff" fillOpacity="0.2" />
      {P("M4 16c2-4.5 3-7 4.8-7s1 5.5 2.8 5.5 2-3.5 3.8-3.5c1.1 0 1.4 1.8 2.8 1.8M4 19h16")}
    </>
  ),
  redact: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" fill="#ffffff" fillOpacity="0.2" />
      {P("M6 8h12M6 16h12")}
      <rect x="6" y="10.5" width="12" height="3" rx="0.8" fill="#ffffff" />
    </>
  ),
  compare: (
    <>
      <rect x="3" y="4" width="8" height="16" rx="1.5" fill="#ffffff" fillOpacity="0.26" />
      <rect x="13" y="4" width="8" height="16" rx="1.5" fill="#ffffff" fillOpacity="0.26" />
      {P("M5.5 9h3M5.5 13h3M15.5 9h3M15.5 13h3M15.5 17h2")}
    </>
  ),
  "compress-img": (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2.5" fill="#ffffff" fillOpacity="0.24" />
      {P("M9 9L4 4M4 8V4h4M15 9l5-5M16 4h4v4M9 15l-5 5M4 16v4h4M15 15l5 5M20 16v4h-4")}
    </>
  ),
  resize: (
    <>
      <rect x="5" y="5" width="14" height="14" rx="2" fill="#ffffff" fillOpacity="0.24" />
      {P("M4 10V4h6M20 14v6h-6M4 4l6 6M20 20l-6-6")}
    </>
  ),
  upscale: (
    <>
      <rect x="4" y="11" width="9" height="9" rx="1.5" fill="#ffffff" fillOpacity="0.32" />
      {P("M13 4h7v7M20 4l-7 7M4 11h9v9H4z")}
    </>
  ),
  "crop-img": (
    <>
      <rect x="6" y="6" width="12" height="12" rx="1" fill="#ffffff" fillOpacity="0.26" />
      {P("M6 3v13a2 2 0 0 0 2 2h13M3 6h13a2 2 0 0 1 2 2v13")}
    </>
  ),
  "rotate-img": (
    <>
      <rect x="5" y="5" width="14" height="14" rx="2.5" fill="#ffffff" fillOpacity="0.24" />
      {P("M19 12a7 7 0 1 1-2.2-5.1M19 4v4.5h-4.5")}
    </>
  ),
  convert: (
    <>
      <circle cx="12" cy="12" r="8.5" fill="#ffffff" fillOpacity="0.22" />
      {P("M5 9h12l-3.5-3.5M19 15H7l3.5 3.5")}
    </>
  ),
  photo: (
    <>
      <circle cx="12" cy="12" r="4.5" fill="#ffffff" fillOpacity="0.32" />
      {P("M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8")}
    </>
  ),
  "stamp-img": (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" fill="#ffffff" fillOpacity="0.24" />
      {L("©", 12, 15.5, 11)}
    </>
  ),
  rupee: (
    <>
      <circle cx="12" cy="12" r="9" fill="#ffffff" fillOpacity="0.22" />
      {P("M8 6h8M8 10h8M8 6h2c3.5 0 5.5 1.8 5.5 4s-2 4-5.5 4H8l7 6")}
    </>
  ),
  chart: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2.5" fill="#ffffff" fillOpacity="0.2" />
      {P("M6 17V13M10 17V10M14 17V12M18 17V7M6 11l4-3 4 2 4-4")}
    </>
  ),
  percent: (
    <>
      <circle cx="12" cy="12" r="9" fill="#ffffff" fillOpacity="0.22" />
      <circle cx="8" cy="8" r="2" fill="#ffffff" />
      <circle cx="16" cy="16" r="2" fill="#ffffff" />
      {P("M18 6L6 18")}
    </>
  ),
  qr: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" fill="#ffffff" fillOpacity="0.32" />
      <rect x="14" y="4" width="6" height="6" rx="1" fill="#ffffff" fillOpacity="0.32" />
      <rect x="4" y="14" width="6" height="6" rx="1" fill="#ffffff" fillOpacity="0.32" />
      {P("M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM18.5 14H20v2.5M14 18.5h2.5V20M18.5 18.5H20V20")}
    </>
  ),
  summarize: (
    <>
      <circle cx="6.5" cy="8" r="1.2" fill="#ffffff" />
      <circle cx="6.5" cy="12.5" r="1.2" fill="#ffffff" />
      <circle cx="6.5" cy="17" r="1.2" fill="#ffffff" />
      {P("M10 8h6M10 12.5h8M10 17h6M19 3l.8 1.8 1.8.8-1.8.8L19 8.2l-.8-1.8-1.8-.8 1.8-.8L19 3z")}
    </>
  ),
  translate: (
    <>
      {P("M4 7h8M8 5v2M10.5 7c-.5 3.5-2.8 6-5.5 7.5M6 10.5c1.3 1.7 3 3 5 3.8M13.5 19l3.2-7.5L20 19M14.5 16.8h4.5M18.5 3l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4z")}
    </>
  ),
};

export function ToolIcon({ slug, size = 48 }: { slug: string; size?: number }) {
  const t = tools.find((x) => x.slug === slug);
  const color = t?.color ?? groupColor[t?.group ?? ""] ?? "#5B4BD6";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      aria-hidden="true"
      focusable="false"
      style={{ width: size, height: size, display: "block", flexShrink: 0, overflow: "visible" }}
    >
      <rect x="0" y="0" width="18" height="18" rx="5" fill={color} fillOpacity="0.22" />
      <rect x="4" y="4" width="22" height="22" rx="6" fill={color} />
      <g
        transform="translate(7.2 7.2) scale(.65)"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {G[t?.icon ?? ""]}
      </g>
    </svg>
  );
}
