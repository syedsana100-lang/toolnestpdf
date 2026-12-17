"use client";
import { useState } from "react";
import { cats, tools } from "@/lib/data";
import { ToolGrid } from "@/components/ui";

export default function ToolFinder({ initial = "all" }: { initial?: string }) {
  const [cat, setCat] = useState(initial);
  const list = tools.filter((t) => {
    if (cat === "all") return true;
    if (cat === "PDF Security" || cat === "PDF Intelligence") return t.group === cat;
    return t.cat === cat;
  });
  return (
    <>
      <div className="tabs" role="tablist">
        {cats.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={cat === k}
            className={cat === k ? "on" : ""}
            onClick={() => setCat(k)}
          >
            {label}
          </button>
        ))}
      </div>
      {list.length ? <ToolGrid list={list} /> : <p className="lead">No tools in this category yet.</p>}
    </>
  );
}
