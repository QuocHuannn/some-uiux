"use client";
/** @registry part-of="ai-whiteboard" */
/** The kinds of object a board knows: type, how it starts, how it is drawn, exported and described to a model, and the tool that makes it. */

import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { newId, type BoardObject, type Connector, type Frame, type ImageObject, type Note, type NoteColor, type Pen, type Shape, type TextBox } from "./whiteboard-model";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The pure half of a kind: no screen. What applyOps, the export, `boardToContext` and the AI read. */
export interface KindSpec<T extends BoardObject = BoardObject> {
  type: T["type"];
  /** A new object from what is known (an id, a box, text). */
  create: (init: Partial<T> & Box) => T;
  /** SVG markup for the export, positioned at `at` (absolute). */
  svg: (o: T, at: { x: number; y: number }) => string;
  /** One line a model can read. */
  context: (o: T) => string;
  /** The field the text editor writes, if the kind has text. */
  textField?: string;
  /** How it resizes: from eight handles (default), by width only, or not at all. */
  resize?: "free" | "width" | "none";
}

export interface KindRenderProps<T extends BoardObject = BoardObject> {
  object: T;
  box: { w: number; h: number };
  /** Change this object (an update op). */
  patch: (patch: Partial<T>) => void;
  editing: boolean;
  /** Leave the text editor. */
  done: () => void;
  selected: boolean;
  readOnly: boolean;
}

export interface KindTool {
  id: string;
  label: string;
  /** Single-key shortcut. */
  key: string;
  /** Drag out a box, draw a freehand stroke, or connect two objects. */
  mode: "box" | "draw" | "connect";
  /** A click without a drag makes this size. */
  size?: { w: number; h: number };
  /** Start the text editor on the new object. */
  edit?: boolean;
  icon: ReactNode;
  /** Position in the dock. Built-ins are 10 apart. */
  order?: number;
  /** The object this tool makes from a box. */
  make?: (box: Box) => BoardObject;
}

export interface KindAction {
  id: string;
  label: string;
  icon: ReactNode;
  run: (o: BoardObject) => Partial<BoardObject> | void;
}

/** The canvas half: how it is drawn, what makes it and what it adds to the selection bar. */
export interface BoardKind<T extends BoardObject = BoardObject> extends KindSpec<T> {
  label: string;
  render: ComponentType<KindRenderProps<T>>;
  editable?: boolean;
  tools?: KindTool[];
  actions?: KindAction[];
  /** Make an object from a dropped file at a point. */
  drop?: (file: File, at: { x: number; y: number }) => Promise<BoardObject | null>;
}

/** A kind of any object type, for lists. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyKind = BoardKind<any>;

/* ── helpers ── */

export const NOTE_COLORS: Record<NoteColor, { label: string; note: string; swatch: string; fill: string }> = {
  yellow: { label: "yellow", note: "bg-amber-200 text-amber-950 dark:bg-amber-300/90", swatch: "bg-amber-300", fill: "#fde68a" },
  green: { label: "green", note: "bg-emerald-200 text-emerald-950 dark:bg-emerald-300/90", swatch: "bg-emerald-300", fill: "#a7f3d0" },
  blue: { label: "blue", note: "bg-sky-200 text-sky-950 dark:bg-sky-300/90", swatch: "bg-sky-300", fill: "#bae6fd" },
  pink: { label: "pink", note: "bg-pink-200 text-pink-950 dark:bg-pink-300/90", swatch: "bg-pink-300", fill: "#fbcfe8" },
  violet: { label: "violet", note: "bg-violet-200 text-violet-950 dark:bg-violet-300/90", swatch: "bg-violet-300", fill: "#ddd6fe" },
  gray: { label: "gray", note: "bg-zinc-200 text-zinc-950 dark:bg-zinc-300/90", swatch: "bg-zinc-300", fill: "#e4e4e7" },
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Wrap text into lines of about `chars` characters (an export has no layout engine). */
export function wrapLines(text: string, chars: number): string[] {
  return text.split("\n").flatMap((para) => {
    const out: string[] = [];
    let line = "";
    for (const word of para.split(" ")) {
      if (line && (line + " " + word).length > chars) {
        out.push(line);
        line = word;
      } else line = line ? line + " " + word : word;
    }
    out.push(line);
    return out;
  });
}

/** Centred SVG text inside a box. */
export function svgText(text: string, b: Box, size: number, fill = "#111", anchor: "middle" | "start" = "middle") {
  const lines = wrapLines(text, Math.max(4, Math.floor((b.w - 16) / (size * 0.55))));
  const lh = size * 1.3;
  const top = anchor === "middle" ? b.y + b.h / 2 - ((lines.length - 1) * lh) / 2 : b.y + size;
  const x = anchor === "middle" ? b.x + b.w / 2 : b.x;
  return lines.map((l, i) => `<text x="${x}" y="${top + i * lh}" font-family="system-ui, sans-serif" font-size="${size}" font-weight="500" text-anchor="${anchor}" dominant-baseline="${anchor === "middle" ? "central" : "auto"}" fill="${fill}">${esc(l)}</text>`).join("");
}

/** A textarea that edits `value` in place and calls `onCommit` when it loses focus or on Escape. */
export function TextEdit({ value, onCommit, className, style }: { value: string; onCommit: (v: string) => void; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.focus();
    el?.select();
  }, []);
  return (
    <textarea
      ref={ref}
      defaultValue={value}
      aria-label="Edit text"
      onPointerDown={(e) => e.stopPropagation()}
      onBlur={(e) => onCommit(e.currentTarget.value)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") e.currentTarget.blur();
      }}
      className={cn("size-full resize-none border-0 bg-transparent p-0 text-center font-[inherit] leading-snug outline-none", className)}
      style={style}
    />
  );
}

const ICON = (d: string, extra?: ReactNode) => (
  <>
    {d && <path d={d} />}
    {extra}
  </>
);

/* ── built-in kinds ── */

const noteKind: BoardKind<Note> = {
  type: "note",
  label: "Sticky note",
  textField: "text",
  editable: true,
  create: (i) => ({ type: "note", id: newId("n"), text: "", color: "yellow", ...i }) as Note,
  svg: (o, at) => `<rect x="${at.x}" y="${at.y}" width="${o.w}" height="${o.h}" rx="6" fill="${NOTE_COLORS[o.color].fill}"/>${svgText(o.text, { ...at, w: o.w, h: o.h }, 14)}`,
  context: (o) => `note ${o.id} "${o.text}" ${o.color} at (${Math.round(o.x)}, ${Math.round(o.y)}) ${o.w}x${o.h}`,
  render: ({ object, editing, patch, done }) =>
    editing ? <TextEdit value={object.text} onCommit={(text) => (patch({ text }), done())} className="font-medium" /> : <span className="line-clamp-[8] text-center font-medium break-words whitespace-pre-wrap">{object.text}</span>,
  tools: [{ id: "note", label: "Sticky note", key: "n", mode: "box", size: { w: 150, h: 130 }, edit: true, order: 30, icon: ICON("M4 4h12v8l-4 4H4zM12 16v-4h4"), make: (b) => noteKind.create({ ...b }) }],
};

const SHAPES = [
  { id: "rect", label: "Rectangle", key: "r", icon: <rect x="3.5" y="5" width="13" height="10" rx="2" />, size: { w: 150, h: 70 }, order: 40 },
  { id: "ellipse", label: "Ellipse", key: "o", icon: <ellipse cx="10" cy="10" rx="7" ry="5" />, size: { w: 130, h: 70 }, order: 50 },
  { id: "diamond", label: "Diamond", key: "d", icon: <path d="M10 3l7 7-7 7-7-7z" />, size: { w: 150, h: 110 }, order: 60 },
] as const;

export const SHAPE_FILL = "color-mix(in srgb, var(--muted) 70%, var(--card))";
export const SHAPE_STROKE = "color-mix(in srgb, var(--foreground) 45%, transparent)";

export function shapePath(s: Shape["shape"], w: number, h: number) {
  if (s === "diamond") return <path d={`M${w / 2} 1L${w - 1} ${h / 2}L${w / 2} ${h - 1}L1 ${h / 2}Z`} strokeLinejoin="round" />;
  if (s === "ellipse") return <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} />;
  return <rect x="1" y="1" width={w - 2} height={h - 2} rx="10" />;
}

const shapeKind: BoardKind<Shape> = {
  type: "shape",
  label: "Shape",
  textField: "text",
  editable: true,
  create: (i) => ({ type: "shape", id: newId("s"), shape: "rect", text: "", ...i }) as Shape,
  svg: (o, at) => {
    const g = o.shape === "diamond" ? `<path d="M${at.x + o.w / 2} ${at.y + 1}L${at.x + o.w - 1} ${at.y + o.h / 2}L${at.x + o.w / 2} ${at.y + o.h - 1}L${at.x + 1} ${at.y + o.h / 2}Z"` : o.shape === "ellipse" ? `<ellipse cx="${at.x + o.w / 2}" cy="${at.y + o.h / 2}" rx="${o.w / 2 - 1}" ry="${o.h / 2 - 1}"` : `<rect x="${at.x + 1}" y="${at.y + 1}" width="${o.w - 2}" height="${o.h - 2}" rx="10"`;
    return `${g} fill="#f4f4f5" stroke="#71717a" stroke-width="1.5"/>${svgText(o.text, { ...at, w: o.w, h: o.h }, 13)}`;
  },
  context: (o) => `${o.shape} ${o.id} "${o.text}" at (${Math.round(o.x)}, ${Math.round(o.y)}) ${o.w}x${o.h}`,
  render: ({ object, box, editing, patch, done }) => (
    <>
      <svg className="absolute inset-0 overflow-visible" width={box.w} height={box.h} aria-hidden>
        <g fill={object.shape === "diamond" ? "color-mix(in srgb, var(--su-accent, var(--primary)) 14%, var(--card))" : SHAPE_FILL} stroke={SHAPE_STROKE} strokeWidth="1.5">
          {shapePath(object.shape, box.w, box.h)}
        </g>
      </svg>
      <div className="relative z-[1] flex size-full items-center justify-center px-4 py-2 text-[13px] font-medium">
        {editing ? <TextEdit value={object.text} onCommit={(text) => (patch({ text }), done())} /> : <span className="line-clamp-4 text-center break-words whitespace-pre-wrap">{object.text}</span>}
      </div>
    </>
  ),
  tools: SHAPES.map((s) => ({
    id: s.id,
    label: s.label,
    key: s.key,
    mode: "box" as const,
    size: s.size,
    edit: true,
    order: s.order,
    icon: s.icon,
    make: (b: Box) => shapeKind.create({ ...b, shape: s.id }),
  })),
};

const textKind: BoardKind<TextBox> = {
  type: "text",
  label: "Text",
  textField: "text",
  editable: true,
  resize: "width",
  create: (i) => ({ type: "text", id: newId("t"), text: "", fontSize: 15, align: "left", ...i }) as TextBox,
  svg: (o, at) => svgText(o.text, { ...at, w: o.w, h: o.h }, o.fontSize ?? 15, "#111", "start"),
  context: (o) => `text ${o.id} "${o.text}" at (${Math.round(o.x)}, ${Math.round(o.y)})`,
  render: ({ object, editing, patch, done }) =>
    editing ? <TextEdit value={object.text} onCommit={(text) => (patch({ text }), done())} className="text-left" style={{ fontSize: object.fontSize ?? 15 }} /> : <>{object.text}</>,
  tools: [{ id: "text", label: "Text", key: "t", mode: "box", size: { w: 200, h: 28 }, edit: true, order: 70, icon: ICON("M5 5h10M10 5v11M8 16h4"), make: (b) => textKind.create({ ...b, h: 28 }) }],
};

const frameKind: BoardKind<Frame> = {
  type: "frame",
  label: "Frame",
  textField: "title",
  editable: true,
  create: (i) => ({ type: "frame", id: newId("f"), title: "Frame", ...i }) as Frame,
  svg: (o, at) => `<rect x="${at.x}" y="${at.y}" width="${o.w}" height="${o.h}" rx="12" fill="#f4f4f5" fill-opacity=".6" stroke="#d4d4d8"/><text x="${at.x + 12}" y="${at.y + 20}" font-family="system-ui, sans-serif" font-size="12.5" font-weight="500" fill="#71717a">${esc(o.title)}</text>`,
  context: (o) => `frame ${o.id} "${o.title}" at (${Math.round(o.x)}, ${Math.round(o.y)}) ${o.w}x${o.h}`,
  render: ({ object, editing, patch, done }) => (
    <div className="absolute inset-x-0 top-0 flex h-[30px] items-center px-3 text-[12.5px] font-medium text-muted-foreground">
      {editing ? <TextEdit value={object.title} onCommit={(title) => (patch({ title }), done())} className="text-left" /> : object.title}
    </div>
  ),
  tools: [{ id: "frame", label: "Frame", key: "f", mode: "box", size: { w: 360, h: 240 }, order: 90, icon: ICON("M6 3v14M14 3v14M3 6h14M3 14h14"), make: (b) => frameKind.create({ ...b }) }],
};

const penKind: BoardKind<Pen> = {
  type: "pen",
  label: "Pen",
  resize: "free",
  create: (i) => ({ type: "pen", id: newId("p"), points: [], ...i }) as Pen,
  svg: (o, at) => `<path d="${o.points.map(([x, y], i) => `${i ? "L" : "M"}${at.x + x} ${at.y + y}`).join("")}" fill="none" stroke="#111" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  context: (o) => `pen stroke ${o.id} at (${Math.round(o.x)}, ${Math.round(o.y)}) ${o.w}x${o.h}`,
  render: ({ object, box }) => (
    <svg className="absolute inset-0 overflow-visible" width={box.w} height={box.h} aria-hidden>
      <path d={object.points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("")} fill="none" stroke="var(--foreground)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  tools: [{ id: "pen", label: "Pen", key: "p", mode: "draw", order: 110, icon: ICON("M4 16l1-4 8-8 3 3-8 8zM11 6l3 3") }],
};

const imageKind: BoardKind<ImageObject> = {
  type: "image",
  label: "Image",
  create: (i) => ({ type: "image", id: newId("i"), src: "", ...i }) as ImageObject,
  svg: (o, at) => `<image href="${esc(o.src)}" x="${at.x}" y="${at.y}" width="${o.w}" height="${o.h}" preserveAspectRatio="xMidYMid slice"/>`,
  context: (o) => `image ${o.id}${o.alt ? ` "${o.alt}"` : ""} at (${Math.round(o.x)}, ${Math.round(o.y)}) ${o.w}x${o.h}`,
  // eslint-disable-next-line @next/next/no-img-element
  render: ({ object }) => <img src={object.src} alt={object.alt ?? ""} draggable={false} className="size-full rounded-md object-cover" />,
};

const connectorKind: BoardKind<Connector> = {
  type: "connector",
  label: "Connector",
  resize: "none",
  create: (i) => ({ type: "connector", id: newId("c"), from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, ...i }) as Connector,
  svg: () => "",
  context: (o) => `connector ${o.id} ${"id" in o.from ? o.from.id : "point"} -> ${"id" in o.to ? o.to.id : "point"}${o.label ? ` "${o.label}"` : ""}`,
  render: () => null,
  tools: [{ id: "connector", label: "Connector", key: "c", mode: "connect", order: 100, icon: ICON("M4 15c0-6 12-2 12-9M13 6h3v3") }],
};

/** Notes, shapes, text, frames, pen strokes, images and connectors. */
export const builtinKinds: AnyKind[] = [noteKind, shapeKind, textKind, frameKind, penKind, imageKind, connectorKind];
