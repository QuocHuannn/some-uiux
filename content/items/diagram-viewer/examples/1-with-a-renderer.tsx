"use client";

import { useState } from "react";
import { DiagramViewer } from "@/components/ui/some-uiux/diagram-viewer/diagram-viewer";

export const title = "With a renderer";

const SOURCE = `Signup -> Verify email
Verify email -> Create workspace
Create workspace -> Invite team: optional
Create workspace -> Connect repo
Invite team -> First run
Connect repo -> First run`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * A small stand-in for Mermaid: reads lines of "A -> B" (an optional ": label" names the edge), puts each node in the
 * column of its longest path from a start, and returns SVG markup. With Mermaid you would pass
 * `(src) => mermaid.render(id, src).then((r) => r.svg)` instead.
 */
async function drawArrows(source: string, signal: AbortSignal): Promise<string> {
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, 450);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
  const edges: { a: string; b: string; label?: string }[] = [];
  source.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const m = line.match(/^(.+?)\s*->\s*([^:]+?)\s*(?::\s*(.+))?$/);
    if (!m) throw new Error(`Line ${i + 1} has no arrow: "${line}". Write it as A -> B.`);
    edges.push({ a: m[1].trim(), b: m[2].trim(), label: m[3]?.trim() });
  });
  if (!edges.length) throw new Error("Nothing to draw: write a line such as A -> B.");
  const names = [...new Set(edges.flatMap((e) => [e.a, e.b]))];
  const col = new Map(names.map((n) => [n, 0]));
  for (let pass = 0; pass < names.length; pass++) for (const e of edges) col.set(e.b, Math.max(col.get(e.b)!, col.get(e.a)! + 1));
  const rows = new Map<number, string[]>();
  for (const n of names) rows.set(col.get(n)!, [...(rows.get(col.get(n)!) ?? []), n]);
  const W = 132, H = 36, GX = 56, GY = 18;
  const tallest = Math.max(...[...rows.values()].map((r) => r.length));
  const pos = new Map<string, { x: number; y: number }>();
  for (const [c, list] of rows) list.forEach((n, i) => pos.set(n, { x: 2 + c * (W + GX), y: 2 + ((tallest - list.length) * (H + GY)) / 2 + i * (H + GY) }));
  const width = 4 + rows.size * W + (rows.size - 1) * GX;
  const height = 4 + tallest * H + (tallest - 1) * GY;
  const lines = edges.map((e) => {
    const a = pos.get(e.a)!, b = pos.get(e.b)!;
    const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x - 1, y2 = b.y + H / 2, mx = (x1 + x2) / 2;
    const tag = e.label ? `<text x="${mx}" y="${(y1 + y2) / 2 - 5}" text-anchor="middle" font-size="10" fill="var(--muted-foreground)">${esc(e.label)}</text>` : "";
    return `<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="var(--muted-foreground)" stroke-width="1.2" marker-end="url(#su-dv-arrow)"/>${tag}`;
  });
  const boxes = names.map((n) => {
    const p = pos.get(n)!;
    return `<g transform="translate(${p.x} ${p.y})"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="7" fill="var(--card)" stroke="var(--border)"/><text x="${W / 2}" y="${H / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--foreground)">${esc(n)}</text></g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="system-ui, sans-serif"><defs><marker id="su-dv-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0.5 7.5 4 0 7.5Z" fill="var(--muted-foreground)"/></marker></defs>${lines.join("")}${boxes.join("")}</svg>`;
}

export default function WithARendererExample() {
  const [source, setSource] = useState(SOURCE);
  return (
    <div className="mx-auto grid w-full max-w-[680px] gap-4 py-6 sm:grid-cols-[240px_minmax(0,1fr)]">
      <label className="grid gap-1.5">
        <span className="sr-only">Diagram source</span>
        <textarea
          value={source}
          onChange={(e) => setSource(e.target.value)}
          spellCheck={false}
          rows={9}
          className="min-h-48 w-full resize-y rounded-xl border bg-card px-3 py-2.5 font-mono text-[12.5px] leading-[1.45] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
      <div className="min-w-0 sm:pt-0">
        <DiagramViewer label="Onboarding flow" source={source} renderer={drawArrows} />
      </div>
    </div>
  );
}
