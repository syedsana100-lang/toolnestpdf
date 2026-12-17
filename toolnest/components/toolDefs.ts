export type Opt = { id: string; label: string; type: "number" | "select" | "text" | "range" | "password" | "sign"; def: string; choices?: string[]; min?: number; max?: number };
export type Out = { name: string; blob: Blob };
export type Def = {
  accept: string; multi?: boolean; capture?: boolean; min?: number; opts?: Opt[]; btn: string;
  run: (files: File[], o: Record<string, string>, say: (s: string) => void) => Promise<Out[]>;
};

const PDF = "application/pdf";
const IMG = "image/*";
const base = (n: string) => n.replace(/\.[^.]+$/, "");
const pdfOut = (u: Uint8Array, name: string): Out => ({ name, blob: new Blob([u as unknown as BlobPart], { type: PDF }) });
const load = async (f: File) => {
  const { PDFDocument } = await import("pdf-lib");
  return PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
};
const newDoc = async () => (await import("pdf-lib")).PDFDocument.create();

function range(s: string, total: number): number[] {
  const set = new Set<number>();
  if (!s.trim() || /^all$/i.test(s.trim())) { for (let i = 0; i < total; i++) set.add(i); return [...set]; }
  for (const part of s.split(",")) {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) throw new Error(`Invalid page range: "${part.trim()}". Use something like 1-3,5.`);
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= total) set.add(i - 1);
  }
  if (!set.size) throw new Error("No valid pages selected. This PDF has " + total + " pages.");
  return [...set].sort((x, y) => x - y);
}

const mkCanvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const toBlob = (c: HTMLCanvasElement, type = "image/jpeg", q = 0.92) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not create the image."))), type, q));
const bitmap = async (f: File) => {
  try { return await createImageBitmap(f); } catch { throw new Error(`Could not read "${f.name}". Please use a JPG, PNG or WebP image.`); }
};

type Extra = { page: { getTextContent: () => Promise<{ items: unknown[] }> }; vt: number[] };
async function renderPdf(file: File, scale: number, each: (c: HTMLCanvasElement, i: number, w: number, h: number, ex: Extra) => Promise<void>, say: (s: string) => void, password?: string) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), password }).promise;
  for (let i = 1; i <= doc.numPages; i++) {
    say(`Page ${i} of ${doc.numPages}…`);
    const p = await doc.getPage(i);
    const v1 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale });
    const c = mkCanvas(Math.ceil(v.width), Math.ceil(v.height));
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    await p.render({ canvasContext: ctx, viewport: v }).promise;
    await each(c, i, v1.width, v1.height, { page: p, vt: v.transform });
  }
}

const kind = (f: File): [string, string] => (/png/.test(f.type) ? ["image/png", "png"] : /webp/.test(f.type) ? ["image/webp", "webp"] : ["image/jpeg", "jpg"]);
async function eachImg(files: File[], say: (s: string) => void, fn: (b: ImageBitmap) => HTMLCanvasElement, sfx: string, q = 0.92, force?: [string, string]): Promise<Out[]> {
  const out: Out[] = [];
  for (const [i, f] of files.entries()) {
    say(`Processing ${i + 1} of ${files.length}…`);
    const [mime, ext] = force ?? kind(f);
    let c = fn(await bitmap(f));
    if (mime !== "image/png") { const w = mkCanvas(c.width, c.height), x = w.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, w.width, w.height); x.drawImage(c, 0, 0); c = w; }
    out.push({ name: `${base(f.name)}${sfx}.${ext}`, blob: await toBlob(c, mime, q) });
  }
  return out;
}
const plain = (b: ImageBitmap, w = b.width, h = b.height) => { const c = mkCanvas(w, h); c.getContext("2d")!.drawImage(b, 0, 0, w, h); return c; };

const dec = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const file = (name: string, data: BlobPart, type: string): Out => ({ name, blob: new Blob([data], { type }) });

/* ============================================================================
   1. PURE UNTAINTED CANVAS DOCUMENT RENDERER (Fixes Tainted Canvas Error!)
   Renders HTML (from DOCX mammoth, XLSX sheet_to_html, PPTX slides, HTML)
   directly onto 2D Canvas without SVG foreignObject so canvas.toBlob NEVER fails!
   ============================================================================ */
type RichBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "para"; text: string; bullet?: boolean }
  | { kind: "hr" }
  | { kind: "pageBreak" }
  | { kind: "table"; rows: { cells: string[]; isHeader: boolean }[] };

function parseHtmlToRichBlocks(html: string): RichBlock[] {
  const host = document.createElement("div");
  host.innerHTML = html;
  const blocks: RichBlock[] = [];

  const cleanText = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ").trim();

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      if (t) blocks.push({ kind: "para", text: t });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (el.dataset?.pageBreak === "true") {
      blocks.push({ kind: "pageBreak" });
    }

    if (tag === "SCRIPT" || tag === "STYLE") return;
    if (tag === "HR") {
      blocks.push({ kind: "hr" });
      return;
    }
    if (tag === "H1" || tag === "H2" || tag === "H3" || tag === "H4") {
      const t = cleanText(el);
      if (t) blocks.push({ kind: "heading", level: tag === "H1" ? 1 : tag === "H2" ? 2 : 3, text: t });
      return;
    }
    if (tag === "P" || tag === "BLOCKQUOTE" || tag === "PRE") {
      const t = cleanText(el);
      if (t) blocks.push({ kind: "para", text: t });
      return;
    }
    if (tag === "LI") {
      const t = cleanText(el);
      if (t) blocks.push({ kind: "para", text: t, bullet: true });
      return;
    }
    if (tag === "TABLE") {
      const trs = Array.from(el.querySelectorAll("tr"));
      const rowsData: { cells: string[]; isHeader: boolean }[] = [];
      trs.forEach((tr, rIdx) => {
        const cellEls = Array.from(tr.querySelectorAll("th, td"));
        if (!cellEls.length) return;
        const isHeader = rIdx === 0 || cellEls.some((c) => c.tagName.toUpperCase() === "TH");
        rowsData.push({
          cells: cellEls.map((c) => cleanText(c)),
          isHeader,
        });
      });
      if (rowsData.length) blocks.push({ kind: "table", rows: rowsData });
      return;
    }

    // Container elements (DIV, SECTION, UL, OL, TBODY, etc.)
    Array.from(el.childNodes).forEach(walk);
  };

  Array.from(host.childNodes).forEach(walk);
  return blocks;
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function renderRichHtmlToPdf(htmlBody: string, landscape = false): Promise<Uint8Array> {
  const blocks = parseHtmlToRichBlocks(htmlBody);
  const out = await newDoc();

  const pageW = landscape ? 842 : 595;
  const pageH = landscape ? 595 : 842;
  const scale = 2; // crisp 144 DPI untainted canvas
  const cw = pageW * scale;
  const ch = pageH * scale;
  const margin = 48 * scale;
  const maxW = cw - margin * 2;

  const canvases: HTMLCanvasElement[] = [];
  let canvas = mkCanvas(cw, ch);
  let ctx = canvas.getContext("2d")!;

  const initPage = () => {
    canvas = mkCanvas(cw, ch);
    ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cw, ch);
    canvases.push(canvas);
    return margin;
  };

  let y = initPage();

  const ensureSpace = (needed: number) => {
    if (y + needed > ch - margin) {
      y = initPage();
    }
  };

  for (const blk of blocks) {
    if (blk.kind === "pageBreak") {
      if (y > margin + 10) y = initPage();
      continue;
    }

    if (blk.kind === "hr") {
      ensureSpace(18 * scale);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.moveTo(margin, y + 8 * scale);
      ctx.lineTo(cw - margin, y + 8 * scale);
      ctx.stroke();
      y += 18 * scale;
      continue;
    }

    if (blk.kind === "heading") {
      const fontSize = (blk.level === 1 ? 19 : blk.level === 2 ? 15 : 12.5) * scale;
      const lineH = fontSize * 1.32;
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, Segoe UI, Arial, sans-serif`;
      ctx.fillStyle = "#111827";
      const lines = wrapCanvasText(ctx, blk.text, maxW);
      ensureSpace(lines.length * lineH + 10 * scale);
      y += 6 * scale;
      for (const ln of lines) {
        ctx.fillText(ln, margin, y + fontSize);
        y += lineH;
      }
      y += 6 * scale;
      continue;
    }

    if (blk.kind === "para") {
      const fontSize = 10.8 * scale;
      const lineH = fontSize * 1.48;
      ctx.font = `400 ${fontSize}px system-ui, -apple-system, Segoe UI, Arial, sans-serif`;
      ctx.fillStyle = "#1f2937";
      const indent = blk.bullet ? 16 * scale : 0;
      const lines = wrapCanvasText(ctx, blk.text, maxW - indent);
      for (let i = 0; i < lines.length; i++) {
        ensureSpace(lineH);
        if (blk.bullet && i === 0) {
          ctx.fillText("•", margin + 4 * scale, y + fontSize);
        }
        ctx.fillText(lines[i], margin + indent, y + fontSize);
        y += lineH;
      }
      y += 5 * scale;
      continue;
    }

    if (blk.kind === "table") {
      const colCount = Math.max(1, ...blk.rows.map((r) => r.cells.length));
      const colW = maxW / colCount;
      const cellFontSize = 9.5 * scale;
      const cellLineH = cellFontSize * 1.35;
      const padX = 6 * scale;
      const padY = 5 * scale;

      for (const row of blk.rows) {
        ctx.font = `${row.isHeader ? "700" : "400"} ${cellFontSize}px system-ui, -apple-system, Segoe UI, Arial, sans-serif`;
        const wrappedCells = Array.from({ length: colCount }, (_, cIdx) =>
          wrapCanvasText(ctx, row.cells[cIdx] ?? "", Math.max(20 * scale, colW - padX * 2))
        );
        const maxLines = Math.max(1, ...wrappedCells.map((wc) => wc.length));
        const rowH = maxLines * cellLineH + padY * 2;

        ensureSpace(rowH);

        for (let cIdx = 0; cIdx < colCount; cIdx++) {
          const cx = margin + cIdx * colW;
          ctx.fillStyle = row.isHeader ? "#e5e7eb" : "#ffffff";
          ctx.fillRect(cx, y, colW, rowH);
          ctx.strokeStyle = "#9ca3af";
          ctx.lineWidth = 0.8 * scale;
          ctx.strokeRect(cx, y, colW, rowH);

          ctx.fillStyle = "#111827";
          const cellLines = wrappedCells[cIdx];
          for (let lIdx = 0; lIdx < cellLines.length; lIdx++) {
            ctx.fillText(cellLines[lIdx], cx + padX, y + padY + cellFontSize + lIdx * cellLineH);
          }
        }
        y += rowH;
      }
      y += 8 * scale;
    }
  }

  for (const pgCanvas of canvases) {
    const jpgBytes = await (await toBlob(pgCanvas, "image/jpeg", 0.92)).arrayBuffer();
    const embedded = await out.embedJpg(jpgBytes);
    out.addPage([pageW, pageH]).drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
  }

  return out.save();
}

/* ============================================================================
   2. HIGH-PRECISION PDF -> DOCX EXTRACTOR (EXACT VISUAL RESUME & TABLE LAYOUT)
   Extracts text items + exact font sizes + bold/italic/color + vector horizontal
   rules/bars from PDF operator list + column-aligned tables + right tab-stops!
   ============================================================================ */
type TI = {
  s: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bold: boolean;
  italic: boolean;
  isLink: boolean;
};

type HRule = { y: number; x1: number; x2: number; thickness: number };

type PageExtract = {
  items: TI[];
  rules: HRule[];
  pageWidth: number;
  pageHeight: number;
};

async function pdfItems(f: File, say: (s: string) => void): Promise<PageExtract[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
  const OPS = pdfjs.OPS;
  const out: PageExtract[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    say(`Reading page ${i} of ${doc.numPages}…`);
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    const styles = (tc as unknown as { styles?: Record<string, { fontFamily?: string }> }).styles ?? {};

    // 1. Extract vector horizontal lines & thin horizontal bars (like resume header bars & section dividers)
    const rules: HRule[] = [];
    try {
      const opList = await page.getOperatorList();
      const ctmStack: number[][] = [[1, 0, 0, 1, 0, 0]];
      let ctm = [1, 0, 0, 1, 0, 0];
      const mul = (m1: number[], m2: number[]) => [
        m1[0] * m2[0] + m1[2] * m2[1],
        m1[1] * m2[0] + m1[3] * m2[1],
        m1[0] * m2[2] + m1[2] * m2[3],
        m1[1] * m2[2] + m1[3] * m2[3],
        m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
        m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
      ];
      const pt = (x: number, y: number) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]];

      let pathPts: [number, number][] = [];
      let lineWidth = 1;

      for (let k = 0; k < opList.fnArray.length; k++) {
        const fn = opList.fnArray[k];
        const args = opList.argsArray[k];
        if (fn === OPS.save) {
          ctmStack.push([...ctm]);
        } else if (fn === OPS.restore) {
          ctm = ctmStack.pop() ?? [1, 0, 0, 1, 0, 0];
        } else if (fn === OPS.transform) {
          ctm = mul(ctm, args as number[]);
        } else if (fn === OPS.setLineWidth) {
          lineWidth = Number(args[0]) || 1;
        } else if (fn === OPS.moveTo) {
          pathPts = [pt(args[0], args[1]) as [number, number]];
        } else if (fn === OPS.lineTo) {
          pathPts.push(pt(args[0], args[1]) as [number, number]);
        } else if (fn === OPS.rectangle) {
          const [rx, ry, rw, rh] = args as number[];
          const [x1, y1] = pt(rx, ry);
          const [x2, y2] = pt(rx + rw, ry + rh);
          const w = Math.abs(x2 - x1);
          const h = Math.abs(y2 - y1);
          if (w > vp.width * 0.45 && h > 0.2 && h <= 14) {
            rules.push({ y: (y1 + y2) / 2, x1: Math.min(x1, x2), x2: Math.max(x1, x2), thickness: h });
          }
        } else if (fn === OPS.stroke || fn === OPS.closePathStroke || fn === OPS.fill || fn === OPS.eoFill) {
          if (pathPts.length >= 2) {
            for (let pIdx = 1; pIdx < pathPts.length; pIdx++) {
              const [x1, y1] = pathPts[pIdx - 1];
              const [x2, y2] = pathPts[pIdx];
              if (Math.abs(y1 - y2) < 1.5 && Math.abs(x2 - x1) > vp.width * 0.45) {
                rules.push({ y: (y1 + y2) / 2, x1: Math.min(x1, x2), x2: Math.max(x1, x2), thickness: Math.max(0.8, lineWidth) });
              }
            }
          }
          pathPts = [];
        }
      }
    } catch {
      // Operator list optional fallback
    }

    // Deduplicate overlapping rules
    const dedupRules: HRule[] = [];
    for (const rl of rules.sort((a, b) => b.y - a.y)) {
      if (!dedupRules.some((ex) => Math.abs(ex.y - rl.y) < 3)) {
        dedupRules.push(rl);
      }
    }

    // 2. Extract text runs with exact coordinates, size, bold, italic & links
    const items: TI[] = [];
    for (const raw of tc.items) {
      if (!("str" in raw) || !raw.str.trim()) continue;
      const fn =
        ("fontName" in raw ? String(raw.fontName) : "") +
        " " +
        (styles["fontName" in raw ? String(raw.fontName) : ""]?.fontFamily ?? "");
      const s = raw.str;
      items.push({
        s,
        x: raw.transform[4],
        y: raw.transform[5],
        w: raw.width || s.length * 5,
        h: raw.height || Math.abs(raw.transform[3]) || 11,
        bold: /bold|black|heavy|semibold|demi/i.test(fn),
        italic: /italic|oblique/i.test(fn),
        isLink: /@|\bhttps?:\/\/|www\./i.test(s),
      });
    }

    out.push({ items, rules: dedupRules, pageWidth: vp.width, pageHeight: vp.height });
  }
  return out;
}

type StyledRun = { text: string; bold: boolean; italic: boolean; link?: boolean };
type CellSegment = { x: number; maxX: number; text: string; runs: StyledRun[] };
type Row = {
  y: number;
  h: number;
  minX: number;
  maxX: number;
  items: TI[];
  segments: CellSegment[];
  text: string;
  isBold: boolean;
  isBullet: boolean;
};

function rows(items: TI[]): Row[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const r: Row[] = [];
  for (const it of sorted) {
    const last = r[r.length - 1];
    const tol = Math.max(3.5, Math.min(it.h, last?.h ?? it.h) * 0.42);
    if (last && Math.abs(last.y - it.y) <= tol) {
      last.items.push(it);
    } else {
      r.push({ y: it.y, h: it.h, minX: it.x, maxX: it.x + it.w, items: [it], segments: [], text: "", isBold: false, isBullet: false });
    }
  }

  r.forEach((row) => {
    row.items.sort((a, b) => a.x - b.x);
    row.h = Math.max(...row.items.map((i) => i.h));
    row.minX = Math.min(...row.items.map((i) => i.x));
    row.maxX = Math.max(...row.items.map((i) => i.x + i.w));

    const segs: CellSegment[] = [];
    for (let k = 0; k < row.items.length; k++) {
      const cur = row.items[k];
      if (k === 0) {
        segs.push({
          x: cur.x,
          maxX: cur.x + cur.w,
          text: cur.s,
          runs: [{ text: cur.s, bold: cur.bold, italic: cur.italic, link: cur.isLink }],
        });
      } else {
        const prev = row.items[k - 1];
        const gap = cur.x - (prev.x + prev.w);
        const curSeg = segs[segs.length - 1];
        // Column boundary detection: wide gap between table cells or left-title / right-date
        if (gap > Math.max(15, cur.h * 1.55)) {
          segs.push({
            x: cur.x,
            maxX: cur.x + cur.w,
            text: cur.s,
            runs: [{ text: cur.s, bold: cur.bold, italic: cur.italic, link: cur.isLink }],
          });
        } else {
          const needsSpace = gap > cur.h * 0.14 && !curSeg.text.endsWith(" ") && !cur.s.startsWith(" ");
          const added = (needsSpace ? " " : "") + cur.s;
          curSeg.text += added;
          curSeg.maxX = Math.max(curSeg.maxX, cur.x + cur.w);
          const lastRun = curSeg.runs[curSeg.runs.length - 1];
          if (lastRun && lastRun.bold === cur.bold && lastRun.italic === cur.italic && Boolean(lastRun.link) === cur.isLink) {
            lastRun.text += added;
          } else {
            curSeg.runs.push({ text: added, bold: cur.bold, italic: cur.italic, link: cur.isLink });
          }
        }
      }
    }

    row.segments = segs.map((s) => ({ ...s, text: s.text.trim() })).filter((s) => s.text.length > 0);
    row.text = row.segments.map((s) => s.text).join("   ");
    const boldChars = row.items.filter((i) => i.bold).reduce((a, b) => a + b.s.length, 0);
    const totalChars = row.items.reduce((a, b) => a + b.s.length, 0) || 1;
    row.isBold = boldChars / totalChars >= 0.65;
    row.isBullet = /^[•●▪◦\-\*]\s*/.test(row.text);
  });

  return r;
}

type DocElement =
  | {
      type: "paragraph";
      runs: StyledRun[];
      rightRuns?: StyledRun[];
      heading: 0 | 1 | 2;
      bullet: boolean;
      align: "left" | "center" | "right";
      topRule?: { thick: boolean };
      bottomRule?: { thick: boolean };
      spaceBefore: number;
      spaceAfter: number;
    }
  | {
      type: "table";
      rows: { cells: { runs: StyledRun[]; text: string; bold: boolean }[]; isHeader: boolean }[];
    };

function buildPageElements(items: TI[], pageWidth: number, rules: HRule[] = []): DocElement[] {
  const lineRows = rows(items);
  if (!lineRows.length) return [];
  const heights = lineRows.map((r) => r.h).sort((a, b) => a - b);
  const bodyH = heights[Math.floor(heights.length / 2)] || 11;

  // Helper to check if a vector horizontal rule sits right above or below a row
  const findRuleBetween = (yTop: number, yBottom: number): HRule | undefined =>
    rules.find((rl) => rl.y <= yTop + 4 && rl.y >= yBottom - 4);

  const elements: DocElement[] = [];
  let i = 0;

  while (i < lineRows.length) {
    const cur = lineRows[i];
    const prev = i > 0 ? lineRows[i - 1] : null;
    const next = i + 1 < lineRows.length ? lineRows[i + 1] : null;

    // 1. Multi-column Table Detection (3+ columns aligned across 2+ rows, e.g., Education table)
    if (cur.segments.length >= 3) {
      const tableGroup: Row[] = [cur];
      let j = i + 1;
      while (
        j < lineRows.length &&
        lineRows[j].segments.length >= 3 &&
        lineRows[j - 1].y - lineRows[j].y < cur.h * 3.0
      ) {
        tableGroup.push(lineRows[j]);
        j++;
      }
      if (tableGroup.length >= 2) {
        const colCount = Math.max(...tableGroup.map((r) => r.segments.length));
        elements.push({
          type: "table",
          rows: tableGroup.map((tr, rIdx) => ({
            isHeader: rIdx === 0 || tr.isBold,
            cells: Array.from({ length: colCount }, (_, cIdx) => {
              const seg = tr.segments[cIdx];
              return {
                text: seg?.text ?? "",
                bold: rIdx === 0 || tr.isBold,
                runs: seg?.runs ?? [{ text: "", bold: rIdx === 0, italic: false }],
              };
            }),
          })),
        });
        i = j;
        continue;
      }
    }

    const centerMid = (cur.minX + cur.maxX) / 2;
    const isCentered =
      Math.abs(centerMid - pageWidth / 2) < pageWidth * 0.09 &&
      cur.maxX - cur.minX < pageWidth * 0.78 &&
      (i <= 2 || cur.h >= bodyH * 1.25);
    const isRight = cur.segments.length === 1 && cur.minX > pageWidth * 0.58 && cur.maxX > pageWidth * 0.82;
    const align: "left" | "center" | "right" = isCentered ? "center" : isRight ? "right" : "left";

    const heading: 0 | 1 | 2 = cur.h >= bodyH * 1.38 ? 1 : cur.h >= bodyH * 1.14 && cur.isBold ? 2 : 0;
    const isAllCapsSection =
      heading === 0 &&
      cur.isBold &&
      cur.segments.length === 1 &&
      cur.text.length >= 4 &&
      cur.text.length <= 52 &&
      cur.text === cur.text.toUpperCase() &&
      /[A-Z]/.test(cur.text);

    // Check vector horizontal lines above/below this row
    const ruleAbove = prev ? findRuleBetween(prev.y, cur.y) : findRuleBetween(cur.y + 30, cur.y);
    const ruleBelow = next ? findRuleBetween(cur.y, next.y) : findRuleBetween(cur.y, cur.y - 30);

    const gapY = prev ? prev.y - cur.y : 0;
    const normalLineStep = cur.h * 1.48;

    // 2. Two-column single row with right-aligned date/location (e.g., "RELIANCE INDUSTRIES | MANAGER ...   Jun 22 - Present")
    if (cur.segments.length === 2 && cur.segments[1].x > pageWidth * 0.58 && !isCentered) {
      elements.push({
        type: "paragraph",
        runs: cur.segments[0].runs,
        rightRuns: cur.segments[1].runs,
        heading: heading || (isAllCapsSection ? 2 : 0),
        bullet: false,
        align: "left",
        topRule: ruleAbove ? { thick: ruleAbove.thickness >= 2.2 } : undefined,
        bottomRule: ruleBelow ? { thick: ruleBelow.thickness >= 2.2 } : undefined,
        spaceBefore: ruleAbove ? 100 : 40,
        spaceAfter: 40,
      });
      i++;
      continue;
    }

    const prevEl = elements[elements.length - 1];
    const canMergeWithPrev =
      prev &&
      prevEl &&
      prevEl.type === "paragraph" &&
      !prevEl.rightRuns &&
      !prevEl.bottomRule &&
      !ruleAbove &&
      heading === 0 &&
      !isAllCapsSection &&
      prevEl.heading === 0 &&
      !cur.isBullet &&
      !isCentered &&
      !isRight &&
      prevEl.align === "left" &&
      gapY > 0 &&
      gapY <= normalLineStep &&
      !/[:\.\?\!]$/.test(prev.text) &&
      prev.maxX > pageWidth * 0.62;

    const cleanRuns: StyledRun[] = cur.segments
      .flatMap((s, idx) => (idx > 0 ? [{ text: "  |  ", bold: false, italic: false }, ...s.runs] : s.runs))
      .map((r, rIdx) =>
        rIdx === 0 && cur.isBullet ? { ...r, text: r.text.replace(/^[•●▪◦\-\*]\s*/, "") } : r
      );

    if (canMergeWithPrev && prevEl.type === "paragraph") {
      const lastRun = prevEl.runs[prevEl.runs.length - 1];
      if (lastRun && lastRun.text.endsWith("-")) {
        lastRun.text = lastRun.text.slice(0, -1);
      } else {
        prevEl.runs.push({ text: " ", bold: false, italic: false });
      }
      prevEl.runs.push(...cleanRuns);
      if (ruleBelow) prevEl.bottomRule = { thick: ruleBelow.thickness >= 2.2 };
    } else {
      elements.push({
        type: "paragraph",
        runs: cleanRuns,
        heading: heading || (isAllCapsSection ? 2 : 0),
        bullet: cur.isBullet,
        align,
        topRule: ruleAbove ? { thick: ruleAbove.thickness >= 2.2 } : undefined,
        bottomRule:
          ruleBelow
            ? { thick: ruleBelow.thickness >= 2.2 }
            : isAllCapsSection && !ruleAbove
            ? { thick: false }
            : undefined,
        spaceBefore: isAllCapsSection || ruleAbove ? 110 : 0,
        spaceAfter: ruleBelow ? 110 : gapY > normalLineStep * 1.3 ? 120 : 55,
      });
    }

    i++;
  }

  return elements;
}

export const defs: Record<string, Def> = {
  "merge-pdf": {
    accept: PDF, multi: true, min: 2, btn: "Merge PDF",
    run: async (fs, _o, say) => {
      const out = await newDoc();
      for (const [i, f] of fs.entries()) { say(`Adding file ${i + 1} of ${fs.length}…`); const d = await load(f); (await out.copyPages(d, d.getPageIndices())).forEach((p) => out.addPage(p)); }
      return [pdfOut(await out.save(), "merged.pdf")];
    },
  },
  "split-pdf": {
    accept: PDF, btn: "Split PDF",
    opts: [
      { id: "mode", label: "Mode", type: "select", def: "Extract a page range", choices: ["Extract a page range", "Split every page"] },
      { id: "pages", label: "Pages to extract (for example 1-3,5)", type: "text", def: "1" },
    ],
    run: async (fs, o) => {
      const d = await load(fs[0]), n = d.getPageCount(), name = base(fs[0].name);
      const pick = async (idx: number[], file: string) => { const x = await newDoc(); (await x.copyPages(d, idx)).forEach((p) => x.addPage(p)); return pdfOut(await x.save(), file); };
      if (o.mode === "Split every page") { const r: Out[] = []; for (let i = 0; i < n; i++) r.push(await pick([i], `${name}-page-${i + 1}.pdf`)); return r; }
      return [await pick(range(o.pages, n), `${name}-pages.pdf`)];
    },
  },
  "remove-pages": {
    accept: PDF, btn: "Remove pages",
    opts: [{ id: "pages", label: "Pages to remove (for example 2,4-5)", type: "text", def: "1" }],
    run: async (fs, o) => {
      const d = await load(fs[0]), n = d.getPageCount(), del = new Set(range(o.pages, n));
      const keep = [...Array(n).keys()].filter((i) => !del.has(i));
      if (!keep.length) throw new Error("You cannot remove every page.");
      const x = await newDoc(); (await x.copyPages(d, keep)).forEach((p) => x.addPage(p));
      return [pdfOut(await x.save(), `${base(fs[0].name)}-edited.pdf`)];
    },
  },
  "rotate-pdf": {
    accept: PDF, btn: "Rotate PDF",
    opts: [
      { id: "a", label: "Rotation", type: "select", def: "90° clockwise", choices: ["90° clockwise", "180°", "90° counter-clockwise"] },
      { id: "pages", label: "Pages (all, or for example 1-3,5)", type: "text", def: "all" },
    ],
    run: async (fs, o) => {
      const { degrees } = await import("pdf-lib");
      const d = await load(fs[0]), set = new Set(range(o.pages, d.getPageCount()));
      const add = o.a.startsWith("180") ? 180 : o.a.includes("counter") ? 270 : 90;
      d.getPages().forEach((p, i) => { if (set.has(i)) p.setRotation(degrees((p.getRotation().angle + add) % 360)); });
      return [pdfOut(await d.save(), `${base(fs[0].name)}-rotated.pdf`)];
    },
  },
  "page-numbers": {
    accept: PDF, btn: "Add page numbers",
    opts: [
      { id: "pos", label: "Position", type: "select", def: "Bottom center", choices: ["Bottom center", "Bottom right", "Top right"] },
      { id: "start", label: "Start from number", type: "number", def: "1" },
    ],
    run: async (fs, o) => {
      const { StandardFonts, rgb } = await import("pdf-lib");
      const d = await load(fs[0]), font = await d.embedFont(StandardFonts.Helvetica), st = Math.floor(+o.start || 1);
      d.getPages().forEach((p, i) => {
        const { width: w, height: h } = p.getSize(), t = String(st + i), tw = font.widthOfTextAtSize(t, 11);
        const x = o.pos === "Bottom center" ? (w - tw) / 2 : w - tw - 32, y = o.pos === "Top right" ? h - 32 : 24;
        p.drawText(t, { x, y, size: 11, font, color: rgb(0.2, 0.2, 0.2) });
      });
      return [pdfOut(await d.save(), `${base(fs[0].name)}-numbered.pdf`)];
    },
  },
  "watermark-pdf": {
    accept: PDF, btn: "Add watermark",
    opts: [
      { id: "text", label: "Watermark text", type: "text", def: "CONFIDENTIAL" },
      { id: "size", label: "Font size", type: "number", def: "60" },
      { id: "op", label: "Opacity (%)", type: "range", def: "25", min: 5, max: 100 },
    ],
    run: async (fs, o) => {
      const { StandardFonts, rgb, degrees } = await import("pdf-lib");
      const d = await load(fs[0]), font = await d.embedFont(StandardFonts.HelveticaBold), size = +o.size || 60, t = o.text || "CONFIDENTIAL";
      let tw: number;
      try { tw = font.widthOfTextAtSize(t, size); } catch { throw new Error("Please use English letters and numbers for the watermark text."); }
      const k = Math.SQRT1_2;
      d.getPages().forEach((p) => {
        const { width: w, height: h } = p.getSize();
        p.drawText(t, { x: w / 2 - (tw / 2) * k + size * 0.35 * k, y: h / 2 - (tw / 2) * k - size * 0.35 * k, size, font, color: rgb(0.5, 0.5, 0.5), opacity: (+o.op || 25) / 100, rotate: degrees(45) });
      });
      return [pdfOut(await d.save(), `${base(fs[0].name)}-watermarked.pdf`)];
    },
  },
  "compress-pdf": {
    accept: PDF, btn: "Compress PDF",
    opts: [{ id: "lv", label: "Compression level", type: "select", def: "Recommended", choices: ["Extreme", "Recommended", "Less"] }],
    run: async (fs, o, say) => {
      const scale = o.lv === "Extreme" ? 1 : o.lv === "Less" ? 2.1 : 1.5;
      const qual = o.lv === "Extreme" ? 0.45 : o.lv === "Less" ? 0.88 : 0.7;
      const out = await newDoc();
      await renderPdf(fs[0], scale, async (c, _i, w, h) => {
        const img = await out.embedJpg(await (await toBlob(c, "image/jpeg", qual)).arrayBuffer());
        out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
      }, say);
      return [pdfOut(await out.save(), `${base(fs[0].name)}-compressed.pdf`)];
    },
  },
  "jpg-to-pdf": {
    accept: IMG, multi: true, btn: "Create PDF",
    opts: [{ id: "sz", label: "Page size", type: "select", def: "Fit to image", choices: ["Fit to image", "A4"] }],
    run: async (fs, o, say) => {
      const out = await newDoc();
      for (const [i, f] of fs.entries()) {
        say(`Adding image ${i + 1} of ${fs.length}…`);
        const b = await bitmap(f), c = mkCanvas(b.width, b.height), x = c.getContext("2d")!;
        x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0);
        const img = await out.embedJpg(await (await toBlob(c, "image/jpeg", 0.92)).arrayBuffer());
        if (o.sz === "A4") {
          const s = Math.min(595 / b.width, 842 / b.height), w = b.width * s, h = b.height * s;
          out.addPage([595, 842]).drawImage(img, { x: (595 - w) / 2, y: (842 - h) / 2, width: w, height: h });
        } else {
          const w = b.width * 0.75, h = b.height * 0.75;
          out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
        }
      }
      return [pdfOut(await out.save(), "images.pdf")];
    },
  },
  "pdf-to-jpg": {
    accept: PDF, btn: "Convert to JPG",
    opts: [{ id: "q", label: "Quality", type: "select", def: "Good (150 DPI)", choices: ["Good (150 DPI)", "High (200 DPI)"] }],
    run: async (fs, o, say) => {
      const r: Out[] = [], name = base(fs[0].name);
      await renderPdf(fs[0], o.q.startsWith("High") ? 2.78 : 2.08, async (c, i) => { r.push({ name: `${name}-page-${i}.jpg`, blob: await toBlob(c, "image/jpeg", 0.92) }); }, say);
      return r;
    },
  },
  "compress-image": {
    accept: IMG, multi: true, btn: "Compress images",
    opts: [{ id: "q", label: "Quality", type: "range", def: "70", min: 10, max: 100 }],
    run: (fs, o, say) => eachImg(fs, say, (b) => plain(b), "-compressed", (+o.q || 70) / 100, ["image/jpeg", "jpg"]),
  },
  "resize-image": {
    accept: IMG, multi: true, btn: "Resize images",
    opts: [
      { id: "w", label: "Width (px)", type: "number", def: "800" },
      { id: "h", label: "Height (px, optional)", type: "number", def: "" },
    ],
    run: (fs, o, say) => {
      let w = Math.round(+o.w || 0), h = Math.round(+o.h || 0);
      if (!w && !h) throw new Error("Enter a width or a height.");
      return eachImg(fs, say, (b) => {
        const tw = w || Math.round((b.width * h) / b.height), th = h || Math.round((b.height * w) / b.width);
        return plain(b, Math.max(1, tw), Math.max(1, th));
      }, "-resized");
    },
  },
  "crop-image": {
    accept: IMG, multi: true, btn: "Crop images",
    opts: [{ id: "r", label: "Aspect ratio", type: "select", def: "1:1", choices: ["1:1", "4:3", "3:4", "16:9", "9:16"] }],
    run: (fs, o, say) => {
      const [a, b2] = o.r.split(":").map(Number), r = a / b2;
      return eachImg(fs, say, (b) => {
        const cw = b.width / b.height > r ? b.height * r : b.width, ch = b.width / b.height > r ? b.height : b.width / r;
        const c = mkCanvas(Math.round(cw), Math.round(ch));
        c.getContext("2d")!.drawImage(b, (b.width - cw) / 2, (b.height - ch) / 2, cw, ch, 0, 0, c.width, c.height);
        return c;
      }, "-cropped");
    },
  },
  "convert-image": {
    accept: IMG, multi: true, btn: "Convert images",
    opts: [{ id: "f", label: "Convert to", type: "select", def: "JPG", choices: ["JPG", "PNG", "WebP"] }],
    run: (fs, o, say) => eachImg(fs, say, (b) => plain(b), "-converted", 0.92, o.f === "PNG" ? ["image/png", "png"] : o.f === "WebP" ? ["image/webp", "webp"] : ["image/jpeg", "jpg"]),
  },
  "rotate-image": {
    accept: IMG, multi: true, btn: "Apply",
    opts: [{ id: "m", label: "Action", type: "select", def: "Rotate 90° right", choices: ["Rotate 90° right", "Rotate 90° left", "Rotate 180°", "Flip horizontal", "Flip vertical"] }],
    run: (fs, o, say) => eachImg(fs, say, (b) => {
      const sw = o.m.startsWith("Rotate 90"), c = mkCanvas(sw ? b.height : b.width, sw ? b.width : b.height), x = c.getContext("2d")!;
      x.translate(c.width / 2, c.height / 2);
      if (o.m === "Rotate 90° right") x.rotate(Math.PI / 2);
      else if (o.m === "Rotate 90° left") x.rotate(-Math.PI / 2);
      else if (o.m === "Rotate 180°") x.rotate(Math.PI);
      else if (o.m === "Flip horizontal") x.scale(-1, 1);
      else x.scale(1, -1);
      x.drawImage(b, -b.width / 2, -b.height / 2);
      return c;
    }, "-edited"),
  },
  "watermark-image": {
    accept: IMG, multi: true, btn: "Add watermark",
    opts: [
      { id: "t", label: "Watermark text", type: "text", def: "ToolNest" },
      { id: "s", label: "Text size (% of width)", type: "number", def: "6" },
      { id: "p", label: "Position", type: "select", def: "Bottom right", choices: ["Bottom right", "Bottom left", "Center", "Top right", "Top left"] },
      { id: "op", label: "Opacity (%)", type: "range", def: "70", min: 10, max: 100 },
    ],
    run: (fs, o, say) => eachImg(fs, say, (b) => {
      const c = plain(b), x = c.getContext("2d")!, px = Math.max(10, (c.width * (+o.s || 6)) / 100), m = px * 0.6, a = (+o.op || 70) / 100;
      x.font = `bold ${px}px sans-serif`; x.textBaseline = "middle";
      const tw = x.measureText(o.t || "ToolNest").width;
      const left = o.p.includes("left"), top = o.p.includes("Top");
      const cx = o.p === "Center" ? (c.width - tw) / 2 : left ? m : c.width - tw - m;
      const cy = o.p === "Center" ? c.height / 2 : top ? m + px / 2 : c.height - m - px / 2;
      x.lineWidth = px / 10; x.strokeStyle = `rgba(0,0,0,${a * 0.6})`; x.fillStyle = `rgba(255,255,255,${a})`;
      x.strokeText(o.t || "ToolNest", cx, cy); x.fillText(o.t || "ToolNest", cx, cy);
      return c;
    }, "-watermarked"),
  },
  "extract-pages": {
    accept: PDF, btn: "Extract pages",
    opts: [{ id: "pages", label: "Pages to extract (for example 1-3,5)", type: "text", def: "1" }],
    run: async (fs, o) => {
      const d = await load(fs[0]), x = await newDoc();
      (await x.copyPages(d, range(o.pages, d.getPageCount()))).forEach((p) => x.addPage(p));
      return [pdfOut(await x.save(), `${base(fs[0].name)}-extracted.pdf`)];
    },
  },
  "organize-pdf": {
    accept: PDF, btn: "Organize PDF",
    opts: [
      { id: "m", label: "Action", type: "select", def: "Custom order", choices: ["Custom order", "Reverse all pages"] },
      { id: "order", label: "New order (for example 3,1,2). Pages not listed go last.", type: "text", def: "" },
    ],
    run: async (fs, o) => {
      const d = await load(fs[0]), n = d.getPageCount();
      let idx: number[];
      if (o.m === "Reverse all pages") idx = [...Array(n).keys()].reverse();
      else {
        const seen = new Set<number>();
        for (const part of o.order.split(",")) {
          const t = part.trim();
          if (!t) continue;
          if (!/^\d+$/.test(t)) throw new Error(`Use page numbers like 3,1,2. Problem: "${t}"`);
          const p = +t - 1;
          if (p >= 0 && p < n) seen.add(p);
        }
        if (!seen.size) throw new Error("Enter the new page order.");
        for (let i = 0; i < n; i++) seen.add(i);
        idx = [...seen];
      }
      const x = await newDoc();
      (await x.copyPages(d, idx)).forEach((p) => x.addPage(p));
      return [pdfOut(await x.save(), `${base(fs[0].name)}-organized.pdf`)];
    },
  },
  "repair-pdf": {
    accept: PDF, btn: "Repair PDF",
    run: async (fs, _o, say) => {
      const name = `${base(fs[0].name)}-repaired.pdf`;
      try {
        const d = await load(fs[0]), x = await newDoc();
        (await x.copyPages(d, d.getPageIndices())).forEach((p) => x.addPage(p));
        return [pdfOut(await x.save(), name)];
      } catch {
        const out = await newDoc();
        await renderPdf(fs[0], 1.5, async (c, _i, w, h) => {
          const img = await out.embedJpg(await (await toBlob(c, "image/jpeg", 0.85)).arrayBuffer());
          out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
        }, say);
        return [pdfOut(await out.save(), name)];
      }
    },
  },
  "ocr-pdf": {
    accept: "application/pdf,image/*", btn: "Extract text",
    opts: [{ id: "lang", label: "Language", type: "select", def: "English", choices: ["English", "Hindi", "English + Hindi"] }],
    run: async (fs, o, say) => {
      const { createWorker } = await import("tesseract.js");
      say("Loading language data…");
      const w = await createWorker(o.lang === "Hindi" ? "hin" : o.lang === "English" ? "eng" : "eng+hin");
      try {
        const f = fs[0];
        let text = "";
        if (f.type === PDF) {
          await renderPdf(f, 2, async (c, i) => { say(`Reading page ${i}…`); const r = await w.recognize(c); text += `--- Page ${i} ---\n${r.data.text}\n`; }, say);
        } else { say("Reading image…"); text = (await w.recognize(f)).data.text; }
        return [file(`${base(f.name)}.txt`, text, "text/plain")];
      } finally { await w.terminate(); }
    },
  },
  "word-to-pdf": {
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document", btn: "Convert to PDF",
    run: async (fs, _o, say) => {
      say("Converting DOCX to PDF…");
      const mod = await import("mammoth");
      const m = mod.default ?? mod;
      const { value: html } = await m.convertToHtml({ arrayBuffer: await fs[0].arrayBuffer() });
      if (!html.trim()) throw new Error("No readable content found in this DOCX file.");
      return [pdfOut(await renderRichHtmlToPdf(html, false), `${base(fs[0].name)}.pdf`)];
    },
  },
  "powerpoint-to-pdf": {
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation", btn: "Convert to PDF",
    run: async (fs, _o, say) => {
      say("Rendering presentation slides…");
      const J = (await import("jszip")).default;
      const z = await J.loadAsync(await fs[0].arrayBuffer());
      const names = Object.keys(z.files)
        .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
        .sort((a, b) => parseInt(a.replace(/\D/g, "")) - parseInt(b.replace(/\D/g, "")));
      if (!names.length) throw new Error("This does not look like a valid .pptx file.");
      const slideHtmlParts: string[] = [];
      for (const [i, n] of names.entries()) {
        const xml = await z.files[n].async("string");
        const paras = [...xml.matchAll(/<a:p>[\s\S]*?<\/a:p>/g)]
          .map((pm) => dec([...pm[0].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((t) => t[1]).join("")))
          .filter((t) => t.trim());
        const title = paras[0] ?? `Slide ${i + 1}`;
        const bullets = paras.slice(1).map((b) => `<li>${b}</li>`).join("");
        slideHtmlParts.push(
          `<div data-page-break="true">
            <p>Slide ${i + 1} of ${names.length}</p>
            <h1>${title}</h1>
            <hr />
            ${bullets ? `<ul>${bullets}</ul>` : ""}
          </div>`
        );
      }
      return [pdfOut(await renderRichHtmlToPdf(slideHtmlParts.join(""), true), `${base(fs[0].name)}.pdf`)];
    },
  },
  "excel-to-pdf": {
    accept: ".xlsx,.xls,.csv", btn: "Convert to PDF",
    run: async (fs, _o, say) => {
      say("Formatting spreadsheet tables…");
      const X = await import("xlsx");
      const wb = X.read(await fs[0].arrayBuffer(), { type: "array" });
      const htmlSheets = wb.SheetNames.map((n, idx) => {
        const tableHtml = X.utils.sheet_to_html(wb.Sheets[n], { editable: false });
        return `<div data-page-break="${idx > 0 ? "true" : "false"}"><h2>${n}</h2>${tableHtml}</div>`;
      }).join("");
      return [pdfOut(await renderRichHtmlToPdf(htmlSheets, true), `${base(fs[0].name)}.pdf`)];
    },
  },
  "html-to-pdf": {
    accept: ".html,.htm,text/html", btn: "Convert to PDF",
    run: async (fs, _o, say) => {
      say("Rendering HTML document…");
      const html = await fs[0].text();
      const cleaned = html.replace(/<script[\s\S]*?<\/script>/gi, "");
      if (!cleaned.trim()) throw new Error("No content found in this HTML file.");
      return [pdfOut(await renderRichHtmlToPdf(cleaned, false), `${base(fs[0].name)}.pdf`)];
    },
  },
  "pdf-to-word": {
    accept: PDF, btn: "Convert to Word",
    run: async (fs, _o, say) => {
      const pages = await pdfItems(fs[0], say);
      const {
        Document,
        Packer,
        Paragraph,
        TextRun,
        HeadingLevel,
        AlignmentType,
        Table,
        TableRow,
        TableCell,
        WidthType,
        BorderStyle,
        ShadingType,
        TabStopType,
        UnderlineType,
      } = await import("docx");

      const docChildren: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = [];

      pages.forEach((p, pageIdx) => {
        const elems = buildPageElements(p.items, p.pageWidth, p.rules);
        elems.forEach((el, elIdx) => {
          if (el.type === "table") {
            const colCount = Math.max(1, ...el.rows.map((r) => r.cells.length));
            const colPct = Math.floor(100 / colCount);
            const tableRows = el.rows.map(
              (r) =>
                new TableRow({
                  tableHeader: r.isHeader,
                  children: r.cells.map(
                    (c) =>
                      new TableCell({
                        width: { size: colPct, type: WidthType.PERCENTAGE },
                        shading: r.isHeader
                          ? { fill: "CCCCCC", type: ShadingType.CLEAR, color: "auto" }
                          : undefined,
                        margins: { top: 70, bottom: 70, left: 110, right: 110 },
                        borders: {
                          top: { style: BorderStyle.SINGLE, size: 4, color: "888888" },
                          bottom: { style: BorderStyle.SINGLE, size: 4, color: "888888" },
                          left: { style: BorderStyle.SINGLE, size: 4, color: "888888" },
                          right: { style: BorderStyle.SINGLE, size: 4, color: "888888" },
                        },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.CENTER,
                            children: c.runs.map(
                              (rn) =>
                                new TextRun({
                                  text: rn.text,
                                  bold: rn.bold || c.bold || r.isHeader,
                                  italics: rn.italic,
                                  font: "Georgia",
                                  size: 20,
                                  color: "111827",
                                })
                            ),
                          }),
                        ],
                      })
                  ),
                })
            );

            docChildren.push(
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: tableRows,
              })
            );
            docChildren.push(new Paragraph({ spacing: { after: 90 }, children: [] }));
            return;
          }

          const alignment =
            el.align === "center"
              ? AlignmentType.CENTER
              : el.align === "right"
              ? AlignmentType.RIGHT
              : AlignmentType.LEFT;

          const fontSize = el.heading === 1 ? 34 : el.heading === 2 ? 25 : 21;
          const textRuns = el.runs.map(
            (r) =>
              new TextRun({
                text: r.text,
                bold: r.bold || el.heading > 0,
                italics: r.italic,
                underline: r.link ? { type: UnderlineType.SINGLE, color: "0563C1" } : undefined,
                font: "Georgia",
                size: fontSize,
                color: r.link ? "0563C1" : "111827",
              })
          );

          if (el.rightRuns && el.rightRuns.length > 0) {
            textRuns.push(new TextRun({ text: "\t", font: "Georgia", size: fontSize }));
            el.rightRuns.forEach((rr) => {
              textRuns.push(
                new TextRun({
                  text: rr.text,
                  bold: rr.bold,
                  italics: rr.italic,
                  font: "Georgia",
                  size: fontSize,
                  color: "111827",
                })
              );
            });
          }

          const borderConfig: Record<string, { style: typeof BorderStyle.SINGLE; size: number; color: string; space: number }> = {};
          if (el.topRule) {
            borderConfig.top = {
              style: BorderStyle.SINGLE,
              size: el.topRule.thick ? 36 : 6,
              color: el.topRule.thick ? "000000" : "6B7280",
              space: 6,
            };
          }
          if (el.bottomRule) {
            borderConfig.bottom = {
              style: BorderStyle.SINGLE,
              size: el.bottomRule.thick ? 36 : 6,
              color: el.bottomRule.thick ? "000000" : "6B7280",
              space: 6,
            };
          }

          docChildren.push(
            new Paragraph({
              pageBreakBefore: pageIdx > 0 && elIdx === 0,
              heading:
                el.heading === 1
                  ? HeadingLevel.HEADING_1
                  : el.heading === 2
                  ? HeadingLevel.HEADING_2
                  : undefined,
              bullet: el.bullet ? { level: 0 } : undefined,
              alignment,
              tabStops: el.rightRuns
                ? [{ type: TabStopType.RIGHT, position: 9800 }]
                : undefined,
              border: Object.keys(borderConfig).length ? borderConfig : undefined,
              spacing: {
                before: el.spaceBefore,
                after: el.spaceAfter,
                line: 260,
              },
              children: textRuns,
            })
          );
        });
      });

      if (!docChildren.length) throw new Error("No selectable text found. If this is a scanned PDF, run OCR PDF first.");
      const doc = new Document({
        sections: [
          {
            properties: {
              page: {
                margin: { top: 820, bottom: 820, left: 920, right: 920 },
              },
            },
            children: docChildren,
          },
        ],
      });
      const blob = await Packer.toBlob(doc);
      return [{ name: `${base(fs[0].name)}.docx`, blob }];
    },
  },
  "pdf-to-powerpoint": {
    accept: PDF, btn: "Convert to PowerPoint",
    run: async (fs, _o, say) => {
      const Pptx = (await import("pptxgenjs")).default;
      const p = new Pptx();
      p.layout = "LAYOUT_WIDE";
      await renderPdf(fs[0], 1.8, async (c, _i, w, h) => {
        const s = Math.min(13.33 / w, 7.5 / h), iw = w * s, ih = h * s;
        p.addSlide().addImage({ data: c.toDataURL("image/jpeg", 0.9), x: (13.33 - iw) / 2, y: (7.5 - ih) / 2, w: iw, h: ih });
      }, say);
      const blob = (await p.write({ outputType: "blob" })) as Blob;
      return [{ name: `${base(fs[0].name)}.pptx`, blob }];
    },
  },
  "pdf-to-excel": {
    accept: PDF, btn: "Convert to Excel",
    run: async (fs, _o, say) => {
      const pages = await pdfItems(fs[0], say);
      if (!pages.some((p) => p.items.length)) throw new Error("No text found. If this is a scanned PDF, run OCR PDF first.");
      const X = await import("xlsx");
      const wb = X.utils.book_new();
      pages.forEach((p, i) => {
        const sheetRows = rows(p.items).map((r) => r.segments.map((s) => s.text));
        const ws = X.utils.aoa_to_sheet(sheetRows);
        ws["!cols"] = Array.from({ length: 12 }, () => ({ wch: 24 }));
        X.utils.book_append_sheet(wb, ws, `Page ${i + 1}`);
      });
      const buf = X.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
      return [file(`${base(fs[0].name)}.xlsx`, buf, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")];
    },
  },
  "ai-summarizer": {
    accept: PDF, btn: "Summarize PDF",
    opts: [
      { id: "len", label: "Summary style", type: "select", def: "Key Bullet Points", choices: ["Key Bullet Points", "Executive Paragraph", "Detailed Study Notes"] },
    ],
    run: async (fs, o, say) => {
      const pages = await pdfItems(fs[0], say);
      const allBlocks = pages.flatMap((p) => buildPageElements(p.items, p.pageWidth, p.rules));
      const allSentences: string[] = [];
      const headings: string[] = [];

      for (const el of allBlocks) {
        if (el.type === "paragraph") {
          const txt = el.runs.map((r) => r.text).join("").trim();
          if (!txt) continue;
          if (el.heading > 0 && txt.length < 90) {
            headings.push(txt);
          } else if (txt.length > 35) {
            txt.split(/(?<=[.!?])\s+/).forEach((s) => {
              const clean = s.trim();
              if (clean.length >= 30 && clean.length <= 360) allSentences.push(clean);
            });
          }
        }
      }

      if (!allSentences.length) {
        // Fallback: gather any text lines from the PDF so bullet/short-line documents also summarize cleanly
        for (const el of allBlocks) {
          if (el.type === "paragraph") {
            const line = el.runs.map((r) => r.text).join("").trim();
            if (line.length >= 12) allSentences.push(line);
          }
        }
      }
      if (!allSentences.length && !headings.length) {
        throw new Error("No readable text found in this PDF. Try OCR PDF first for scanned documents.");
      }

      // Score sentences by keyword frequency & structural significance
      const freq = new Map<string, number>();
      const words = allSentences.join(" ").toLowerCase().match(/[a-z]{4,}/g) ?? [];
      for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);

      const scored = allSentences.map((s, idx) => {
        const ws = s.toLowerCase().match(/[a-z]{4,}/g) ?? [];
        const score = ws.reduce((acc, w) => acc + (freq.get(w) ?? 0), 0) / Math.max(4, ws.length);
        return { s, idx, score };
      });

      const count = o.len === "Executive Paragraph" ? 5 : o.len === "Detailed Study Notes" ? 12 : 8;
      const top = scored
        .sort((a, b) => b.score - a.score)
        .slice(0, count)
        .sort((a, b) => a.idx - b.idx)
        .map((x) => x.s);

      const docTitle = headings[0] || base(fs[0].name);
      let summaryHtml = `<h1>AI Summary: ${docTitle}</h1><p><strong>Pages analyzed:</strong> ${pages.length}</p><hr />`;
      if (headings.length > 1) {
        summaryHtml += `<h2>Document Sections</h2><ul>${headings.slice(0, 8).map((h) => `<li>${h}</li>`).join("")}</ul>`;
      }
      if (o.len === "Executive Paragraph") {
        summaryHtml += `<h2>Executive Summary</h2><p>${top.join(" ")}</p>`;
      } else {
        summaryHtml += `<h2>Key Takeaways & Summary Points</h2><ul>${top.map((pt) => `<li>${pt}</li>`).join("")}</ul>`;
      }

      return [pdfOut(await renderRichHtmlToPdf(summaryHtml, false), `${base(fs[0].name)}-summary.pdf`)];
    },
  },
  "translate-pdf": {
    accept: PDF, btn: "Translate PDF",
    opts: [
      { id: "lang", label: "Translate to", type: "select", def: "Hindi", choices: ["Hindi", "Spanish", "French", "German", "Arabic", "Japanese", "English"] },
    ],
    run: async (fs, o, say) => {
      const langMap: Record<string, string> = {
        Hindi: "hi",
        Spanish: "es",
        French: "fr",
        German: "de",
        Arabic: "ar",
        Japanese: "ja",
        English: "en",
      };
      const target = langMap[o.lang] ?? "hi";
      const pages = await pdfItems(fs[0], say);
      if (!pages.some((p) => p.items.length)) {
        throw new Error("No selectable text found in this PDF. Run OCR PDF first for scanned files.");
      }

      const translateChunk = async (text: string): Promise<string> => {
        const clean = text.trim();
        if (!clean || clean.length < 2) return clean;
        try {
          const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${target}&dt=t&q=${encodeURIComponent(clean.slice(0, 1200))}`;
          const res = await fetch(url);
          if (!res.ok) return clean;
          const data = await res.json();
          if (Array.isArray(data?.[0])) {
            return data[0].map((seg: unknown[]) => (Array.isArray(seg) ? String(seg[0] ?? "") : "")).join("");
          }
          return clean;
        } catch {
          return clean;
        }
      };

      const htmlParts: string[] = [];
      for (let pIdx = 0; pIdx < pages.length; pIdx++) {
        say(`Translating page ${pIdx + 1} of ${pages.length} into ${o.lang}…`);
        if (pIdx > 0) htmlParts.push(`<div data-page-break="true"></div>`);
        const elems = buildPageElements(pages[pIdx].items, pages[pIdx].pageWidth, pages[pIdx].rules);

        for (const el of elems) {
          if (el.type === "table") {
            const trHtml: string[] = [];
            for (const r of el.rows) {
              const cellsTranslated: string[] = [];
              for (const c of r.cells) {
                cellsTranslated.push(await translateChunk(c.text));
              }
              const tag = r.isHeader ? "th" : "td";
              trHtml.push(`<tr>${cellsTranslated.map((ct) => `<${tag}>${ct}</${tag}>`).join("")}</tr>`);
            }
            htmlParts.push(`<table>${trHtml.join("")}</table>`);
          } else {
            const rawText = el.runs.map((r) => r.text).join("").trim();
            if (!rawText) continue;
            const translated = await translateChunk(rawText);
            if (el.heading === 1) htmlParts.push(`<h1>${translated}</h1>`);
            else if (el.heading === 2) htmlParts.push(`<h2>${translated}</h2>`);
            else if (el.bullet) htmlParts.push(`<ul><li>${translated}</li></ul>`);
            else htmlParts.push(`<p>${translated}</p>`);
          }
        }
      }

      const pdfBytes = await renderRichHtmlToPdf(htmlParts.join(""), false);
      return [pdfOut(pdfBytes, `${base(fs[0].name)}-${target}.pdf`)];
    },
  },
  "pdf-to-markdown": {
    accept: PDF, btn: "Convert to Markdown",
    run: async (fs, _o, say) => {
      const pages = await pdfItems(fs[0], say);
      if (!pages.some((p) => p.items.length)) throw new Error("No text found. If this is a scanned PDF, run OCR PDF first.");
      const md = pages
        .map((p) =>
          buildPageElements(p.items, p.pageWidth, p.rules)
            .map((el) => {
              if (el.type === "table") {
                return el.rows
                  .map((r, rIdx) => {
                    const line = "| " + r.cells.map((c) => c.text).join(" | ") + " |";
                    if (rIdx === 0) {
                      return line + "\n| " + r.cells.map(() => "---").join(" | ") + " |";
                    }
                    return line;
                  })
                  .join("\n");
              }
              const txt = el.runs.map((r) => (r.bold ? `**${r.text}**` : r.text)).join("");
              return el.heading === 1 ? `# ${txt}` : el.heading === 2 ? `## ${txt}` : el.bullet ? `- ${txt}` : txt;
            })
            .join("\n\n")
        )
        .join("\n\n---\n\n");
      return [file(`${base(fs[0].name)}.md`, md, "text/markdown")];
    },
  },
  "crop-pdf": {
    accept: PDF, btn: "Crop PDF",
    opts: [
      { id: "t", label: "Trim top (mm)", type: "number", def: "10" },
      { id: "b", label: "Trim bottom (mm)", type: "number", def: "10" },
      { id: "l", label: "Trim left (mm)", type: "number", def: "10" },
      { id: "r", label: "Trim right (mm)", type: "number", def: "10" },
    ],
    run: async (fs, o) => {
      const d = await load(fs[0]), k = 2.835;
      const t = (+o.t || 0) * k, b = (+o.b || 0) * k, l = (+o.l || 0) * k, r = (+o.r || 0) * k;
      d.getPages().forEach((p) => {
        const { width: w, height: h } = p.getSize();
        if (w - l - r < 40 || h - t - b < 40) throw new Error("The margins are too large for this page.");
        p.setCropBox(l, b, w - l - r, h - t - b);
      });
      return [pdfOut(await d.save(), `${base(fs[0].name)}-cropped.pdf`)];
    },
  },
  "edit-pdf": {
    accept: PDF, btn: "Add text",
    opts: [
      { id: "text", label: "Text to add", type: "text", def: "Hello" },
      { id: "pages", label: "Pages (all, or for example 1,3)", type: "text", def: "1" },
      { id: "pos", label: "Position", type: "select", def: "Top left", choices: ["Top left", "Top center", "Top right", "Center", "Bottom left", "Bottom center", "Bottom right"] },
      { id: "size", label: "Font size", type: "number", def: "18" },
      { id: "col", label: "Color", type: "select", def: "Black", choices: ["Black", "Red", "Blue"] },
    ],
    run: async (fs, o) => {
      const { StandardFonts, rgb } = await import("pdf-lib");
      const d = await load(fs[0]), font = await d.embedFont(StandardFonts.Helvetica), set = new Set(range(o.pages, d.getPageCount()));
      const size = +o.size || 18, t = o.text || " ";
      let tw: number;
      try { tw = font.widthOfTextAtSize(t, size); } catch { throw new Error("Please use English letters and numbers."); }
      const color = o.col === "Red" ? rgb(0.8, 0.1, 0.1) : o.col === "Blue" ? rgb(0.1, 0.2, 0.8) : rgb(0, 0, 0);
      d.getPages().forEach((p, i) => {
        if (!set.has(i)) return;
        const { width: w, height: h } = p.getSize();
        const x = o.pos.includes("left") ? 40 : o.pos.includes("right") ? w - tw - 40 : (w - tw) / 2;
        const y = o.pos.startsWith("Top") ? h - 40 - size : o.pos.startsWith("Bottom") ? 40 : h / 2;
        p.drawText(t, { x, y, size, font, color });
      });
      return [pdfOut(await d.save(), `${base(fs[0].name)}-edited.pdf`)];
    },
  },
  "flatten-pdf": {
    accept: PDF, btn: "Flatten form",
    run: async (fs) => {
      const d = await load(fs[0]);
      d.getForm().flatten();
      return [pdfOut(await d.save(), `${base(fs[0].name)}-flattened.pdf`)];
    },
  },
  "unlock-pdf": {
    accept: PDF, btn: "Unlock PDF",
    opts: [{ id: "pw", label: "PDF password", type: "password", def: "" }],
    run: async (fs, o, say) => {
      const out = await newDoc();
      try {
        await renderPdf(fs[0], 2, async (c, _i, w, h) => {
          const img = await out.embedJpg(await (await toBlob(c, "image/jpeg", 0.88)).arrayBuffer());
          out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
        }, say, o.pw);
      } catch (e) {
        if (e instanceof Error && e.name === "PasswordException") throw new Error("Wrong or missing password.");
        throw e;
      }
      return [pdfOut(await out.save(), `${base(fs[0].name)}-unlocked.pdf`)];
    },
  },
  "protect-pdf": {
    accept: PDF, btn: "Protect PDF",
    opts: [{ id: "pw", label: "Choose a password", type: "password", def: "" }],
    run: async (fs, o) => {
      if (!o.pw) throw new Error("Enter a password.");
      const { PDFDocument } = await import("pdf-lib-with-encrypt");
      const d = await PDFDocument.load(await fs[0].arrayBuffer(), { ignoreEncryption: true });
      d.encrypt({ userPassword: o.pw, ownerPassword: o.pw, permissions: { printing: "highResolution", modifying: false, copying: false, annotating: false, fillingForms: true, contentAccessibility: true, documentAssembly: false } });
      return [pdfOut(await d.save(), `${base(fs[0].name)}-protected.pdf`)];
    },
  },
  "sign-pdf": {
    accept: PDF, btn: "Sign PDF",
    opts: [
      { id: "sig", label: "Draw your signature", type: "sign", def: "" },
      { id: "pg", label: "Pages", type: "select", def: "Last page", choices: ["Last page", "First page", "All pages"] },
      { id: "pos", label: "Position", type: "select", def: "Bottom right", choices: ["Bottom right", "Bottom left", "Bottom center"] },
      { id: "w", label: "Signature width (points)", type: "number", def: "150" },
    ],
    run: async (fs, o) => {
      if (!o.sig) throw new Error("Draw your signature first.");
      const d = await load(fs[0]);
      const bin = atob(o.sig.split(",")[1]), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const img = await d.embedPng(u), pages = d.getPages();
      const targets = o.pg === "All pages" ? pages : [o.pg === "First page" ? pages[0] : pages[pages.length - 1]];
      const w = Math.max(30, +o.w || 150), h = (w * img.height) / img.width;
      for (const p of targets) {
        const pw = p.getSize().width;
        p.drawImage(img, { x: o.pos === "Bottom left" ? 40 : o.pos === "Bottom center" ? (pw - w) / 2 : pw - w - 40, y: 40, width: w, height: h });
      }
      return [pdfOut(await d.save(), `${base(fs[0].name)}-signed.pdf`)];
    },
  },
  "redact-pdf": {
    accept: PDF, btn: "Redact PDF",
    opts: [{ id: "w", label: "Words to redact (separate with commas)", type: "text", def: "" }],
    run: async (fs, o, say) => {
      const terms = o.w.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
      if (!terms.length) throw new Error("Enter at least one word to redact.");
      const { Util } = await import("pdfjs-dist");
      const out = await newDoc(), sc = 2;
      let hits = 0;
      await renderPdf(fs[0], sc, async (c, _i, w, h, { page, vt }) => {
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#000";
        const tc = await page.getTextContent();
        for (const it of tc.items as unknown as { str?: string; transform?: number[]; width?: number }[]) {
          if (!it.str || !it.transform || !terms.some((t) => it.str!.toLowerCase().includes(t))) continue;
          const m = Util.transform(vt, it.transform), fh = Math.hypot(m[2], m[3]);
          ctx.fillRect(m[4] - 2, m[5] - fh * 0.85, (it.width ?? 0) * sc + 4, fh * 1.1);
          hits++;
        }
        const img = await out.embedJpg(await (await toBlob(c, "image/jpeg", 0.85)).arrayBuffer());
        out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
      }, say);
      if (!hits) throw new Error("None of those words were found in the PDF text.");
      return [pdfOut(await out.save(), `${base(fs[0].name)}-redacted.pdf`)];
    },
  },
  "compare-pdf": {
    accept: PDF, multi: true, min: 2, btn: "Compare PDFs",
    run: async (fs, _o, say) => {
      const get = async (f: File) => (await pdfItems(f, say)).flatMap((p) => rows(p.items).map((r) => r.text));
      const a = await get(fs[0]), b = await get(fs[1]), n = a.length, m = b.length;
      if (n * m > 4e6) throw new Error("These files are too large to compare in the browser.");
      const W = m + 1, dp = new Uint32Array((n + 1) * W);
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i * W + j] = a[i] === b[j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
      const res: string[] = [];
      let i = 0, j = 0;
      while (i < n && j < m) { if (a[i] === b[j]) { i++; j++; } else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) res.push("- " + a[i++]); else res.push("+ " + b[j++]); }
      while (i < n) res.push("- " + a[i++]);
      while (j < m) res.push("+ " + b[j++]);
      const head = `Comparison of "${fs[0].name}" (lines starting with -) and "${fs[1].name}" (lines starting with +)\n${res.length ? `${res.length} differing lines found.` : "No text differences found."}\n\n`;
      return [file("pdf-comparison.txt", head + res.join("\n"), "text/plain")];
    },
  },
  "upscale-image": {
    accept: IMG, multi: true, btn: "Upscale images",
    opts: [{ id: "k", label: "Enlarge by", type: "select", def: "2x", choices: ["2x", "3x", "4x"] }],
    run: (fs, o, say) => eachImg(fs, say, (b) => {
      const k = parseInt(o.k);
      if (b.width * k > 8000 || b.height * k > 8000) throw new Error("The result would be too large for your browser. Choose a smaller size.");
      const c = mkCanvas(b.width * k, b.height * k), x = c.getContext("2d")!;
      x.imageSmoothingQuality = "high";
      x.drawImage(b, 0, 0, c.width, c.height);
      return c;
    }, "-upscaled"),
  },
  "photo-editor": {
    accept: IMG, multi: true, btn: "Apply edits",
    opts: [
      { id: "b", label: "Brightness", type: "range", def: "100", min: 50, max: 150 },
      { id: "c", label: "Contrast", type: "range", def: "100", min: 50, max: 150 },
      { id: "s", label: "Saturation", type: "range", def: "100", min: 0, max: 200 },
      { id: "f", label: "Filter", type: "select", def: "None", choices: ["None", "Black and white", "Sepia"] },
    ],
    run: (fs, o, say) => eachImg(fs, say, (b) => {
      const c = plain(b), x = c.getContext("2d")!, im = x.getImageData(0, 0, c.width, c.height), d = im.data;
      const bf = +o.b / 100, cf = +o.c / 100, sf = +o.s / 100;
      for (let i = 0; i < d.length; i += 4) {
        let r = (d[i] * bf - 128) * cf + 128, g = (d[i + 1] * bf - 128) * cf + 128, bl = (d[i + 2] * bf - 128) * cf + 128;
        const gr = 0.299 * r + 0.587 * g + 0.114 * bl;
        r = gr + (r - gr) * sf; g = gr + (g - gr) * sf; bl = gr + (bl - gr) * sf;
        if (o.f === "Black and white") { r = g = bl = gr; }
        else if (o.f === "Sepia") { const nr = 0.393 * r + 0.769 * g + 0.189 * bl, ng = 0.349 * r + 0.686 * g + 0.168 * bl, nb = 0.272 * r + 0.534 * g + 0.131 * bl; r = nr; g = ng; bl = nb; }
        d[i] = r; d[i + 1] = g; d[i + 2] = bl;
      }
      x.putImageData(im, 0, 0);
      return c;
    }, "-edited"),
  },
};

defs["scan-to-pdf"] = { ...defs["jpg-to-pdf"], capture: true };
