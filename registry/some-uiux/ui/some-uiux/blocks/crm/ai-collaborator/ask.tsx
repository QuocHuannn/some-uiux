"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { AiActionId, AiPlanContext, AiPlanner, AiStep } from "./ai-model";
import { boxOf, byId, isConnector, isQuestion, overlaps, textOf, toBoard, type BoardDoc, type BoardObject, type BoardOp, type Box, type Viewport } from "./whiteboard/whiteboard-model";

export type AskAction = "explain" | "answer" | "hint" | "steps";
export const ASK_ACTIONS: AskAction[] = ["explain", "answer", "hint", "steps"];
const DEFAULT_LABELS: Record<AskAction, string> = { explain: "Explain", answer: "Answer", hint: "Hint", steps: "Steps" };

export interface AskBarProps {
  doc: BoardDoc;
  selection: string[];
  viewport: Viewport;
  size: { w: number; h: number };
  /** Starts the run for the question. */
  onAction: (action: AskAction, question: BoardObject) => void;
  /** Reports the bar's box on the board (null while hidden), for askPlanners' avoid. */
  onPlace?: (box: Box | null) => void;
  actions?: AskAction[];
  labels?: Partial<Record<AskAction, string>>;
  /** Hidden while a run builds. */
  running?: boolean;
  /** Actions that have nothing more to add: a string says why ("No more hints"), true says "Already on the board". */
  noMore?: Partial<Record<AskAction, boolean | string>>;
}

const GAP = 8;

/**
 * The bar for a selected question: Explain, Answer, Hint, Steps. It sits under the question when that spot is free,
 * else above or beside it, never on another object, and hides while a run builds. Put it in the board's renderOverlay.
 */
export function AskBar({ doc, selection, viewport, size, onAction, onPlace, actions = ASK_ACTIONS, labels, running, noMore }: AskBarProps) {
  const question = selection.length === 1 ? doc.objects.find((o) => o.id === selection[0]) : undefined;
  const open = !!question && isQuestion(question) && !running;
  const ref = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState({ w: 300, h: 38 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    const read = () => setDim((d) => (d.w === el.offsetWidth && d.h === el.offsetHeight ? d : { w: el.offsetWidth, h: el.offsetHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  const spot = useMemo(() => {
    if (!open || !question) return null;
    const map = byId(doc);
    const qb = boxOf(question, map);
    const q = { x: qb.x * viewport.k + viewport.x, y: qb.y * viewport.k + viewport.y, w: qb.w * viewport.k, h: qb.h * viewport.k };
    const others = doc.objects.filter((o) => o.id !== question.id && !isConnector(o) && o.type !== "frame").map((o) => {
      const b = boxOf(o, map);
      return { x: b.x * viewport.k + viewport.x, y: b.y * viewport.k + viewport.y, w: b.w * viewport.k, h: b.h * viewport.k };
    });
    const candidates = [
      { x: q.x, y: q.y + q.h + GAP },
      { x: q.x, y: q.y - dim.h - GAP },
      { x: q.x + q.w + GAP, y: q.y },
      { x: q.x - dim.w - GAP, y: q.y },
    ].map((c) => ({ ...c, w: dim.w, h: dim.h }));
    const inside = (c: Box) => c.x >= 4 && c.y >= 4 && c.x + c.w <= size.w - 4 && c.y + c.h <= size.h - 4;
    const free = (c: Box) => !others.some((o) => overlaps(c, o, 4));
    return candidates.find((c) => free(c) && inside(c)) ?? candidates.find(free) ?? candidates[0];
  }, [open, question, doc, viewport, size, dim]);

  const placed = spot ? { ...toBoard(viewport, spot), w: spot.w / viewport.k, h: spot.h / viewport.k } : null;
  const key = placed ? `${Math.round(placed.x)}:${Math.round(placed.y)}:${Math.round(placed.w)}:${Math.round(placed.h)}` : "";
  const report = useRef(onPlace);
  useEffect(() => {
    report.current = onPlace;
  });
  useEffect(() => {
    if (!placed) return;
    report.current?.(placed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => report.current?.(null), []);
  useEffect(() => {
    if (!open) report.current?.(null);
  }, [open]);

  if (!open || !spot || !question) return null;
  return (
    <div ref={ref} role="toolbar" aria-label="Ask the AI about this question" className="pointer-events-auto absolute z-20 flex w-max items-center gap-0.5 rounded-xl border border-border bg-card p-1 shadow-sm" style={{ left: spot.x, top: spot.y }}>
      <span className="flex items-center gap-1 px-2 text-[12px] font-medium text-muted-foreground">
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5l1.3 3.7 3.7 1.3-3.7 1.3L8 11.5 6.7 7.8 3 6.5l3.7-1.3zM12.5 10.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
        </svg>
        AI
      </span>
      {actions.map((a) => {
        const more = noMore?.[a];
        const off = !!more;
        return (
          <button
            key={a}
            type="button"
            disabled={off}
            title={off ? (typeof more === "string" ? more : "Already on the board") : undefined}
            onClick={() => onAction(a, question)}
            className={cn("inline-flex h-8 items-center rounded-[9px] px-3 text-[13px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) not-disabled:hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] not-disabled:hover:text-foreground disabled:opacity-40 pointer-coarse:h-10 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring")}
          >
            {labels?.[a] ?? DEFAULT_LABELS[a]}
          </button>
        );
      })}
    </div>
  );
}

/** One panel of a guide: a frame with a title, a line of text and optionally a formula. */
export interface AskPanel {
  title: string;
  text: string;
  /** LaTeX, drawn as a board formula under the text. */
  math?: string;
  /** The label on the connector that leads to this panel. */
  link?: string;
}

export interface AskContentContext {
  action: AskAction;
  /** The question object. */
  question: BoardObject;
  text: string;
  /** How many panels of this action are already on the board (Hint: the next one is shown + 1). */
  shown: number;
  doc: BoardDoc;
  view?: Box;
  signal: AbortSignal;
}
export type AskContent = (ctx: AskContentContext) => Promise<AskPanel[]> | AskPanel[];

export interface AskPlannerOptions {
  /** Board boxes new panels keep clear of (the AskBar's, from its onPlace). */
  avoid?: () => Box[];
  /** Stack panels under the question instead of in a column beside it. Default: when the view is narrower than 640 board units. */
  below?: boolean | ((view: Box | undefined) => boolean);
  /** Called with what the content returned (Hint: an empty list means no more). */
  onBuilt?: (action: AskAction, question: BoardObject, panels: AskPanel[]) => void;
}

const PANEL_W = 290;
const PAD = 16;
const LINE = 19;
const HEAD = 34;
const MATH_H = 44;

const SAY: Record<AskAction, string> = { explain: "explaining", answer: "answering", hint: "adding a hint", steps: "writing the steps" };

/** The id prefix every panel built for a question and an action has. */
const prefix = (q: string, action?: AskAction) => `ask-${q}-${action ? `${action}-` : ""}`;

function panelHeight(p: AskPanel) {
  const lines = Math.max(1, Math.ceil((p.text.length * 13 * 0.55) / (PANEL_W - PAD * 2)));
  return { text: lines * LINE, frame: HEAD + lines * LINE + (p.math ? MATH_H + 10 : 0) + PAD };
}

/**
 * Planners for the question actions. Your `content` call returns panels for a question; the layout and the run are
 * the block's: each panel is a frame (title, a line of text, a formula) in a column beside the question, linked to it
 * by labelled connectors. Hint adds one panel per click ([] means no more); Steps builds the worked lines one by one.
 */
export function askPlanners(content: AskContent, opts: AskPlannerOptions = {}): Record<AskAction, AiPlanner> {
  const planner =
    (action: AskAction): AiPlanner =>
    async (ctx: AiPlanContext): Promise<AiStep[]> => {
      const question = ctx.doc.objects.find((o) => o.id === ctx.selection[0]);
      if (!question || !isQuestion(question)) return [];
      const doc = ctx.doc;
      const map = byId(doc);
      const mine = (id: string) => id.startsWith(prefix(question.id));
      const shown = doc.objects.filter((o) => o.type === "frame" && o.id.startsWith(prefix(question.id, action))).length;
      let panels = await content({ action, question, text: textOf(question), shown, doc, view: ctx.view, signal: ctx.signal });
      if (action === "hint") panels = panels.slice(0, 1);
      opts.onBuilt?.(action, question, panels);
      if (!panels.length) return [];

      const qb = boxOf(question, map);
      const below = typeof opts.below === "function" ? opts.below(ctx.view) : (opts.below ?? (ctx.view ? ctx.view.w < 640 : false));
      const existing = doc.objects.filter((o) => mine(o.id) && o.type === "frame").map((o) => boxOf(o, map));
      const blockers = [...doc.objects.filter((o) => o.id !== question.id && !mine(o.id) && !isConnector(o)).map((o) => boxOf(o, map)), ...(opts.avoid?.() ?? [])];
      const heights = panels.map(panelHeight);
      const colH = heights.reduce((s, h) => s + h.frame, 0) + (panels.length - 1) * 44;
      let x: number;
      let y: number;
      if (below) {
        x = qb.x;
        y = Math.max(qb.y + qb.h + 80, ...existing.map((b) => b.y + b.h + 60));
      } else {
        x = Math.max(qb.x + qb.w + 80, ...existing.map((b) => b.x + b.w + 40));
        y = qb.y;
      }
      for (let i = 0; i < 24 && blockers.some((b) => overlaps({ x, y, w: PANEL_W, h: colH }, b, 16)); i++) {
        if (below) y += 40;
        else x += 40;
      }

      const steps: AiStep[] = [];
      let top = y;
      let prev: string | null = null;
      panels.forEach((p, i) => {
        const id = `${prefix(question.id, action)}${shown + i + 1}`;
        const h = heights[i];
        const ops: BoardOp[] = [{ op: "add", object: { type: "frame", id, x, y: top, w: PANEL_W, h: h.frame, title: p.title } }];
        ops.push({ op: "add", object: { type: "text", id: `${id}-t`, x: x + PAD, y: top + HEAD, w: PANEL_W - PAD * 2, h: h.text, text: p.text, size: 13, frameId: id } });
        if (p.math) ops.push({ op: "add", object: { type: "math", id: `${id}-m`, x: x + PAD, y: top + HEAD + h.text + 10, w: PANEL_W - PAD * 2, h: MATH_H, src: p.math, frameId: id } });
        ops.push({
          op: "add",
          object: {
            type: "connector",
            id: `${id}-c`,
            x: 0,
            y: 0,
            from: prev ? { id: prev, side: "bottom" } : { id: question.id, side: below ? "bottom" : "right" },
            to: { id, side: prev ? "top" : below ? "top" : "left" },
            label: p.link,
            route: "elbow",
            arrow: true,
          },
        });
        steps.push({ say: SAY[action], ops });
        prev = id;
        top += h.frame + 44;
      });
      return steps;
    };
  return { explain: planner("explain"), answer: planner("answer"), hint: planner("hint"), steps: planner("steps") };
}

export type { AiActionId };
