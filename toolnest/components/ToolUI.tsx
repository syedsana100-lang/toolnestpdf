"use client";
import { useEffect, useRef, useState } from "react";
import qrcode from "qrcode-generator";
import FileTool from "./FileTool";
import { defs } from "./toolDefs";
import { tools } from "@/lib/data";

const fmtINR = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

function saveBlob(data: Blob, name: string) {
  const u = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}

interface CalcFieldCfg {
  label: string;
  defaultVal: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  isCurrency?: boolean;
  presets?: number[];
}

interface CalcResultData {
  primaryLabel: string;
  primaryValue: string;
  rows: [string, string][];
  barLeftLabel: string;
  barLeftPct: number;
  barRightLabel: string;
  barRightPct: number;
}

interface CalcConfig {
  heading: string;
  subtitle: string;
  formula: string;
  formulaNote: string;
  fields: CalcFieldCfg[];
  extraMode?: { label: string; options: string[] };
  compute: (vals: number[], modeIdx: number) => CalcResultData;
}

const CALC_CONFIGS: Record<string, CalcConfig> = {
  emi: {
    heading: "EMI Calculator",
    subtitle: "Calculate your monthly EMI, total interest, and total repayment in rupees.",
    formula: "EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1)",
    formulaNote: "Reducing-balance monthly amortization (r = annual rate ÷ 1200, n = years × 12).",
    fields: [
      {
        label: "Loan amount (₹)",
        defaultVal: 3500000,
        min: 10000,
        max: 20000000,
        step: 50000,
        isCurrency: true,
        presets: [1000000, 2500000, 3500000, 5000000],
      },
      {
        label: "Interest rate (% per year)",
        defaultVal: 11,
        min: 1,
        max: 24,
        step: 0.1,
        unit: "% p.a.",
        presets: [8.5, 9.5, 11, 13],
      },
      {
        label: "Tenure (years)",
        defaultVal: 20,
        min: 1,
        max: 30,
        step: 1,
        unit: " yrs",
        presets: [5, 10, 15, 20],
      },
    ],
    compute: ([p, rate, years]) => {
      const safeP = Math.max(0, p);
      const safeRate = Math.max(0, rate);
      const months = Math.max(0, Math.round(years * 12));
      const r = safeRate / 1200;
      const emi = months
        ? r
          ? (safeP * r * (1 + r) ** months) / ((1 + r) ** months - 1)
          : safeP / months
        : 0;
      const totalPayment = emi * months;
      const totalInterest = Math.max(0, totalPayment - safeP);
      const totalCombined = totalPayment > 0 ? totalPayment : 1;
      const pPct = Math.min(100, Math.max(0, Math.round((safeP / totalCombined) * 100)));
      const iPct = Math.max(0, 100 - pPct);

      return {
        primaryLabel: "Monthly EMI",
        primaryValue: fmtINR(emi),
        rows: [
          ["Principal loan amount", fmtINR(safeP)],
          [`Total interest (${months} months)`, fmtINR(totalInterest)],
          ["Total payment", fmtINR(totalPayment)],
        ],
        barLeftLabel: `Principal (${pPct}%)`,
        barLeftPct: pPct,
        barRightLabel: `Interest (${iPct}%)`,
        barRightPct: iPct,
      };
    },
  },
  sip: {
    heading: "SIP Calculator",
    subtitle: "Estimate your monthly SIP maturity value, invested amount, and wealth gains.",
    formula: "FV = P × [((1 + r)ⁿ − 1) ÷ r] × (1 + r)",
    formulaNote: "Estimated monthly compounding. Actual returns vary with market performance.",
    fields: [
      {
        label: "Monthly investment (₹)",
        defaultVal: 10000,
        min: 500,
        max: 500000,
        step: 500,
        isCurrency: true,
        presets: [5000, 10000, 25000, 50000],
      },
      {
        label: "Expected return (% per year)",
        defaultVal: 12,
        min: 1,
        max: 30,
        step: 0.5,
        unit: "% p.a.",
        presets: [10, 12, 15, 18],
      },
      {
        label: "Investment period (years)",
        defaultVal: 10,
        min: 1,
        max: 35,
        step: 1,
        unit: " yrs",
        presets: [5, 10, 15, 20],
      },
    ],
    compute: ([monthly, rate, years]) => {
      const safeP = Math.max(0, monthly);
      const safeRate = Math.max(0, rate);
      const months = Math.max(0, Math.round(years * 12));
      const r = safeRate / 1200;
      const invested = safeP * months;
      const fv = months
        ? r
          ? safeP * (((1 + r) ** months - 1) / r) * (1 + r)
          : invested
        : 0;
      const gains = Math.max(0, fv - invested);
      const totalVal = fv > 0 ? fv : 1;
      const invPct = Math.min(100, Math.max(0, Math.round((invested / totalVal) * 100)));
      const gainPct = Math.max(0, 100 - invPct);

      return {
        primaryLabel: "Estimated Future Value",
        primaryValue: fmtINR(fv),
        rows: [
          [`Amount invested (${months} months)`, fmtINR(invested)],
          ["Estimated gains", fmtINR(gains)],
          ["Total maturity value", fmtINR(fv)],
        ],
        barLeftLabel: `Invested (${invPct}%)`,
        barLeftPct: invPct,
        barRightLabel: `Gains (${gainPct}%)`,
        barRightPct: gainPct,
      };
    },
  },
  gst: {
    heading: "GST Calculator",
    subtitle: "Add or remove GST from any amount across 5%, 12%, 18%, and 28% slabs.",
    formula: "Add: GST = A × (r ÷ 100) · Remove: Base = A ÷ (1 + r ÷ 100)",
    formulaNote: "Supports standard Indian GST slabs (5%, 12%, 18%, 28%) as well as custom rates.",
    fields: [
      {
        label: "Amount (₹)",
        defaultVal: 10000,
        min: 0,
        max: 5000000,
        step: 500,
        isCurrency: true,
        presets: [1000, 5000, 10000, 50000],
      },
      {
        label: "GST rate (%)",
        defaultVal: 18,
        min: 0,
        max: 40,
        step: 1,
        unit: "%",
        presets: [5, 12, 18, 28],
      },
    ],
    extraMode: {
      label: "Mode",
      options: ["Add GST", "Remove GST"],
    },
    compute: ([amount, rate], modeIdx) => {
      const a = Math.max(0, amount);
      const r = Math.max(0, rate);
      const isRemove = modeIdx === 1;
      const netPrice = isRemove ? (1 + r / 100 > 0 ? a / (1 + r / 100) : a) : a;
      const gstAmt = isRemove ? Math.max(0, a - netPrice) : (a * r) / 100;
      const grossPrice = isRemove ? a : a + gstAmt;
      const baseRef = grossPrice > 0 ? grossPrice : 1;
      const netPct = Math.min(100, Math.max(0, Math.round((netPrice / baseRef) * 100)));
      const taxPct = Math.max(0, 100 - netPct);

      return {
        primaryLabel: isRemove ? "Price Before GST" : "Price With GST",
        primaryValue: fmtINR(isRemove ? netPrice : grossPrice),
        rows: [
          ["Price before GST", fmtINR(netPrice)],
          [`GST amount (${r}%)`, fmtINR(gstAmt)],
          ["Price with GST", fmtINR(grossPrice)],
        ],
        barLeftLabel: `Base (${netPct}%)`,
        barLeftPct: netPct,
        barRightLabel: `GST (${taxPct}%)`,
        barRightPct: taxPct,
      };
    },
  },
};

function CalcStudio({ id }: { id: string }) {
  const cfg = CALC_CONFIGS[id];
  const [vals, setVals] = useState<number[]>(() => cfg.fields.map((f) => f.defaultVal));
  const [modeIdx, setModeIdx] = useState<number>(0);

  const setFieldVal = (idx: number, raw: string) => {
    const num = parseFloat(raw);
    setVals((prev) => prev.map((v, i) => (i === idx ? (Number.isNaN(num) ? 0 : Math.max(0, num)) : v)));
  };

  const handleReset = () => {
    setVals(cfg.fields.map((f) => f.defaultVal));
    setModeIdx(0);
  };

  const res = cfg.compute(vals, modeIdx);

  return (
    <div className="tn-calc-studio">
      <div className="tn-calc-grid">
        {/* Single Left Blue/Lavender Info & Formula Panel */}
        <aside className="tn-calc-left-card">
          <div className="tn-calc-badge-lg">{id === "gst" ? "%" : id === "sip" ? "📈" : "₹"}</div>
          <h1 className="tn-calc-h1">{cfg.heading}</h1>
          <p className="tn-calc-desc">{cfg.subtitle}</p>

          <div className="tn-calc-formula-box">
            <span className="tn-calc-formula-kicker">Formula</span>
            <code className="tn-calc-formula-code">{cfg.formula}</code>
            <p className="tn-calc-formula-note">{cfg.formulaNote}</p>
          </div>

          <button type="button" className="tn-calc-reset-btn" onClick={handleReset}>
            Reset Default Values
          </button>
        </aside>

        {/* Right Interactive Inputs & Result Panel */}
        <div className="tn-calc-right-card">
          {cfg.extraMode && (
            <div className="tn-calc-field-block">
              <div className="tn-calc-field-head">
                <label className="f" htmlFor="tn-calc-mode">
                  {cfg.extraMode.label}
                </label>
              </div>
              <select
                id="tn-calc-mode"
                className="in tn-calc-select"
                value={modeIdx}
                onChange={(e) => setModeIdx(Number(e.target.value))}
              >
                {cfg.extraMode.options.map((opt, idx) => (
                  <option key={opt} value={idx}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}

          {cfg.fields.map((fItem, idx) => {
            const curVal = vals[idx] ?? 0;
            const pillText = fItem.isCurrency
              ? fmtINR(curVal)
              : `${curVal}${fItem.unit ?? ""}${
                  fItem.label.toLowerCase().includes("year")
                    ? ` (${Math.round(curVal * 12)} mos)`
                    : ""
                }`;

            return (
              <div key={fItem.label} className="tn-calc-field-block">
                <div className="tn-calc-field-head">
                  <label className="f" htmlFor={`tn-cf-${idx}`}>
                    {fItem.label}
                  </label>
                  <span className="tn-calc-live-pill">{pillText}</span>
                </div>

                <input
                  id={`tn-cf-${idx}`}
                  className="in tn-calc-num-input"
                  type="number"
                  min={0}
                  step={fItem.step}
                  value={curVal}
                  onChange={(e) => setFieldVal(idx, e.target.value)}
                />

                <input
                  type="range"
                  aria-label={`${fItem.label} slider`}
                  className="tn-calc-range"
                  min={fItem.min}
                  max={fItem.max}
                  step={fItem.step}
                  value={Math.min(fItem.max, Math.max(fItem.min, curVal))}
                  onChange={(e) => setFieldVal(idx, e.target.value)}
                />

                {fItem.presets && (
                  <div className="tn-calc-presets">
                    {fItem.presets.map((pVal) => (
                      <button
                        key={pVal}
                        type="button"
                        className={`tn-calc-chip ${curVal === pVal ? "active" : ""}`}
                        onClick={() => setFieldVal(idx, String(pVal))}
                      >
                        {fItem.isCurrency ? fmtINR(pVal) : `${pVal}${fItem.unit ?? ""}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div className="tn-calc-result-panel" role="status">
            <span className="tn-calc-res-kicker">{res.primaryLabel}</span>
            <strong className="tn-calc-res-hero">{res.primaryValue}</strong>

            <div className="tn-calc-split-bar" aria-hidden="true">
              <div
                className="tn-calc-split-left"
                style={{ width: `${res.barLeftPct}%` }}
              />
              <div
                className="tn-calc-split-right"
                style={{ width: `${res.barRightPct}%` }}
              />
            </div>

            <div className="tn-calc-split-legend">
              <span>● {res.barLeftLabel}</span>
              <span>● {res.barRightLabel}</span>
            </div>

            <div className="tn-calc-rows">
              {res.rows.map(([k, v]) => (
                <div key={k} className="tn-calc-row">
                  <span>{k}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QrStudio() {
  const cv = useRef<HTMLCanvasElement>(null);
  const [text, setText] = useState("https://toolnest.app");

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const q = qrcode(0, "M");
    q.addData(text || " ");
    q.make();
    const n = q.getModuleCount();
    const s = 8;
    const m = 16;
    c.width = c.height = n * s + m * 2;
    const x = c.getContext("2d")!;
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#1f1c33";
    for (let r = 0; r < n; r++) {
      for (let k = 0; k < n; k++) {
        if (q.isDark(r, k)) x.fillRect(m + k * s, m + r * s, s, s);
      }
    }
  }, [text]);

  return (
    <div className="tn-calc-studio">
      <div className="tn-calc-grid">
        <aside className="tn-calc-left-card">
          <div className="tn-calc-badge-lg">QR</div>
          <h1 className="tn-calc-h1">QR Code Generator</h1>
          <p className="tn-calc-desc">
            Create crisp, scannable QR codes for links, UPI payment strings, or text with instant PNG download.
          </p>
          <div className="tn-calc-presets" style={{ marginTop: 12 }}>
            {[
              { label: "Website URL", val: "https://toolnest.app" },
              { label: "UPI Payment", val: "upi://pay?pa=example@okaxis&pn=ToolNest&cu=INR" },
              { label: "Hello Text", val: "Hello from ToolNest!" },
            ].map((pr) => (
              <button
                key={pr.label}
                type="button"
                className={`tn-calc-chip ${text === pr.val ? "active" : ""}`}
                onClick={() => setText(pr.val)}
              >
                {pr.label}
              </button>
            ))}
          </div>
        </aside>

        <div className="tn-calc-right-card">
          <div className="tn-calc-field-block">
            <label className="f" htmlFor="tn-qr-input">
              Link, UPI ID, or Text
            </label>
            <textarea
              id="tn-qr-input"
              className="in tn-calc-num-input"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          <div className="tn-qr-preview-box">
            <canvas ref={cv} className="tn-qr-canvas" />
          </div>

          <div style={{ marginTop: 16 }}>
            <button
              type="button"
              className="btn"
              onClick={() => cv.current?.toBlob((b) => b && saveBlob(b, "toolnest-qr-code.png"))}
            >
              Download PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ToolUI({ slug }: { slug: string }) {
  const cleanSlug = decodeURIComponent(slug || "").trim().toLowerCase();
  if (CALC_CONFIGS[cleanSlug]) return <CalcStudio id={cleanSlug} />;
  if (cleanSlug === "qr") return <QrStudio />;
  const meta = tools.find((x) => x.slug === cleanSlug);
  const d = defs[cleanSlug] ?? defs["compress-pdf"];
  return <FileTool def={d} slug={cleanSlug} title={meta?.name ?? d.btn} description={meta?.desc} />;
}
