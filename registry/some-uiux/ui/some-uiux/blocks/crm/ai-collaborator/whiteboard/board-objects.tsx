"use client";

import { createElement, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { parseLatex, type MathNode } from "./math";
import { connectorPoints, isConnector, midPoint, pointsToPath, type BoardObject, type ConnectorObject, type NoteColor } from "./whiteboard-model";

/** Full class strings, so Tailwind sees every one. */
export const NOTE_CLASS: Record<NoteColor, string> = {
  yellow: "bg-amber-200 text-amber-950 dark:bg-amber-300/90",
  green: "bg-emerald-200 text-emerald-950 dark:bg-emerald-300/90",
  blue: "bg-sky-200 text-sky-950 dark:bg-sky-300/90",
  pink: "bg-pink-200 text-pink-950 dark:bg-pink-300/90",
  violet: "bg-violet-200 text-violet-950 dark:bg-violet-300/90",
  gray: "bg-zinc-200 text-zinc-900 dark:bg-zinc-300/90",
};
export const SWATCH_CLASS: Record<NoteColor, string> = {
  yellow: "bg-amber-300",
  green: "bg-emerald-300",
  blue: "bg-sky-300",
  pink: "bg-pink-300",
  violet: "bg-violet-300",
  gray: "bg-zinc-300",
};

const h = createElement as (type: string, props: Record<string, unknown> | null, ...children: ReactNode[]) => ReactElement;

function mathElement(n: MathNode, key?: number): ReactElement {
  const k = { key };
  switch (n.t) {
    case "row":
      return h("mrow", k, ...n.c.map((c, i) => mathElement(c, i)));
    case "mi":
      return h("mi", { ...k, mathvariant: n.normal || n.v.length > 1 ? "normal" : undefined }, n.v);
    case "mn":
    case "mo":
    case "mtext":
      return h(n.t, k, n.v);
    case "frac":
      return h("mfrac", k, mathElement(n.n), mathElement(n.d));
    case "sqrt":
      return n.i ? h("mroot", k, mathElement(n.b), mathElement(n.i)) : h("msqrt", k, mathElement(n.b));
    case "sup":
      return h("msup", k, mathElement(n.b), mathElement(n.s));
    case "sub":
      return h("msub", k, mathElement(n.b), mathElement(n.s));
    case "subsup":
      return h("msubsup", k, mathElement(n.b), mathElement(n.sub), mathElement(n.sup));
    case "space":
      return h("mspace", { ...k, width: `${n.em}em` });
  }
}

/** A formula as MathML. Source that does not parse shows as plain text. */
export function MathView({ src, label }: { src: string; label?: string }) {
  const tree = parseLatex(src);
  if (!tree) return <span data-math-fallback="" className="font-mono text-[0.85em] break-words">{src}</span>;
  return (
    <span data-math="" role="math" aria-label={label ?? src} className="inline-block max-w-full">
      {h("math", { display: "block", "aria-hidden": true }, mathElement(tree))}
    </span>
  );
}

/** The small "Made by AI" mark on an object an AI made or changed. */
export function AiBadge() {
  return (
    <span
      aria-label="AI"
      title="Made by AI"
      className="pointer-events-none absolute -right-1.5 -top-1.5 z-[1] inline-flex size-[18px] items-center justify-center rounded-md bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_16%,var(--card))] text-[10px] leading-none font-semibold tracking-tight text-[color:var(--su-accent,var(--primary))] ring-1 ring-[color-mix(in_srgb,var(--su-accent,var(--primary))_32%,transparent)]"
    >
      <span aria-hidden="true">AI</span>
    </span>
  );
}

const SHAPE_STROKE = "color-mix(in srgb, var(--foreground) 45%, transparent)";

function ShapeGlyph({ o }: { o: Extract<BoardObject, { type: "shape" }> }) {
  const fill = o.fill ? "color-mix(in srgb, var(--foreground) 14%, var(--card))" : "color-mix(in srgb, var(--su-accent, var(--primary)) 14%, var(--card))";
  const { w, h: ht } = o;
  return (
    <svg className="absolute inset-0 overflow-visible" width={w} height={ht} aria-hidden="true">
      <g fill={fill} stroke={SHAPE_STROKE} strokeWidth="1.5">
        {o.shape === "ellipse" ? (
          <ellipse cx={w / 2} cy={ht / 2} rx={Math.max(0, w / 2 - 1)} ry={Math.max(0, ht / 2 - 1)} />
        ) : o.shape === "diamond" ? (
          <path d={`M${w / 2} 1L${w - 1} ${ht / 2}L${w / 2} ${ht - 1}L1 ${ht / 2}Z`} strokeLinejoin="round" />
        ) : (
          <rect x="1" y="1" width={Math.max(0, w - 2)} height={Math.max(0, ht - 2)} rx="8" />
        )}
      </g>
    </svg>
  );
}

const ENTER = "su-wb-enter";

/** One object, absolutely placed. Editing replaces its text with a field, so `editing` hides the text here. */
export function ObjectView({ o, editing, dropTarget, animate }: { o: Exclude<BoardObject, ConnectorObject>; editing: boolean; dropTarget: boolean; animate: boolean }) {
  const place: CSSProperties = { left: o.x, top: o.y, width: o.w, height: o.h };
  const base = cn("absolute", animate && ENTER);
  const badge = o.ai ? <AiBadge /> : null;
  switch (o.type) {
    case "note":
      return (
        <div data-id={o.id} data-kind="note" className={cn(base, "flex items-center justify-center rounded-[6px] p-3 text-[14px] leading-snug shadow-[0_1px_2px_rgb(0_0_0/0.12),0_4px_10px_-4px_rgb(0_0_0/0.18)]", NOTE_CLASS[o.color ?? "yellow"])} style={place}>
          <span className={cn("line-clamp-[8] text-center font-medium break-words whitespace-pre-wrap", editing && "opacity-0")}>{o.text}</span>
          {badge}
        </div>
      );
    case "shape":
      return (
        <div data-id={o.id} data-kind="shape" className={cn(base, "flex items-center justify-center")} style={place}>
          <ShapeGlyph o={o} />
          <div className={cn("relative z-[1] flex size-full items-center justify-center px-4 py-2 text-[13px] font-medium", editing && "opacity-0")}>
            <span className="line-clamp-4 text-center break-words whitespace-pre-wrap">{o.text}</span>
          </div>
          {badge}
        </div>
      );
    case "text":
      return (
        <div
          data-id={o.id}
          data-kind="text"
          className={cn(base, "min-h-7 leading-snug font-medium break-words whitespace-pre-wrap", o.muted && "text-muted-foreground", (o.ask || o.boxed) && "rounded-xl border border-border bg-card px-3 py-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)]")}
          style={{ left: o.x, top: o.y, width: o.w, minHeight: o.h, fontSize: o.size ?? 14 }}
        >
          <span className={editing ? "opacity-0" : undefined}>{o.text}</span>
          {badge}
        </div>
      );
    case "frame":
      return (
        <div data-id={o.id} data-kind="frame" className={cn(base, "rounded-xl border bg-[color-mix(in_srgb,var(--muted)_35%,transparent)] transition-[box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)", dropTarget && "shadow-[0_0_0_2px_var(--su-accent,var(--primary))]")} style={place}>
          <div className={cn("absolute inset-x-0 top-0 flex h-[30px] items-center px-3 text-[12.5px] font-medium text-muted-foreground", editing && "opacity-0")}>{o.title}</div>
          {badge}
        </div>
      );
    case "math":
      return (
        <div data-id={o.id} data-kind="math" className={cn(base, "rounded-lg border bg-card text-card-foreground", animate && "su-wb-rise")} style={{ ...place, fontSize: o.size ?? 16 }}>
          <div className="flex size-full items-center justify-center overflow-hidden rounded-lg px-3">
            <MathView src={o.src} />
          </div>
          {badge}
        </div>
      );
    case "image":
      return (
        <div data-id={o.id} data-kind="image" className={base} style={place}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={o.src} alt={o.alt ?? ""} draggable={false} className="size-full rounded-md object-cover" />
          {badge}
        </div>
      );
    case "pen": {
      const d = o.points.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join("");
      return (
        <div data-id={o.id} data-kind="pen" className={base} style={place}>
          <svg className="absolute inset-0 overflow-visible" width={o.w} height={o.h} aria-hidden="true">
            <path d={d} fill="none" stroke="var(--foreground)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {badge}
        </div>
      );
    }
  }
}

/** All connectors in one svg above the objects: a path, an arrow head and a label chip. */
export function ConnectorLayer({ objects, fresh, editing }: { objects: BoardObject[]; fresh: Set<string>; editing: string | null }) {
  const map = new Map(objects.map((o) => [o.id, o]));
  const lines = objects.filter(isConnector);
  return (
    <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden="true">
      <defs>
        <marker id="su-wb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
          <path d="M1 1l8 4-8 4" fill="none" stroke="context-stroke" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>
      {lines.map((c) => {
        const pts = connectorPoints(c, map);
        const mid = midPoint(pts);
        const label = c.label && editing !== c.id ? c.label : "";
        const wLabel = Math.max(18, label.length * 6.2 + 12);
        return (
          <g key={c.id} data-id={c.id} className={cn(fresh.has(c.id) && !c.dashed && "su-wb-draw")}>
            <path
              d={pointsToPath(pts)}
              pathLength={1}
              fill="none"
              stroke="color-mix(in srgb, var(--foreground) 55%, transparent)"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={c.dashed ? "5 5" : undefined}
              markerEnd={c.arrow === false ? undefined : "url(#su-wb-arrow)"}
            />
            {label && (
              <g transform={`translate(${mid.x} ${mid.y})`} className={cn(fresh.has(c.id) && "su-wb-label")}>
                <rect x={-wLabel / 2} y="-10" width={wLabel} height="20" rx="6" fill="var(--card)" stroke="var(--border)" />
                <text textAnchor="middle" dy="4" fontSize="12" fill="var(--foreground)">
                  {label}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export const BOARD_CSS = `
@keyframes su-wb-enter { from { opacity: 0; scale: .96; } }
@keyframes su-wb-rise { from { opacity: 0; translate: 0 4px; } }
@keyframes su-wb-draw { from { stroke-dasharray: 1; stroke-dashoffset: 1; } to { stroke-dasharray: 1; stroke-dashoffset: 0; } }
@keyframes su-wb-fade { from { opacity: 0; } }
.su-wb-enter { animation: su-wb-enter var(--su-dur, 180ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both; }
.su-wb-rise { animation: su-wb-rise var(--su-dur, 180ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both; }
.su-wb-draw path { animation: su-wb-draw var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both; }
.su-wb-label { animation: su-wb-fade var(--su-dur, 180ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) var(--su-dur-slow, 280ms) both; }
@media (prefers-reduced-motion: reduce) { .su-wb-enter, .su-wb-rise, .su-wb-draw path, .su-wb-label { animation: none; } }
`;

