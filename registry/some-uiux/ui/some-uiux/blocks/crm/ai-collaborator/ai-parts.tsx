"use client";

import { useState, type FormEvent } from "react";
import { CursorPointer, CursorTag } from "@/components/ui/some-uiux/agent-cursors/cursor-parts";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { cn } from "@/lib/some-uiux/utils";
import type { AiActionId, AiCursorState, AiRunState, AiTool } from "./ai-model";
import type { Viewport } from "./whiteboard/whiteboard-model";

const IDENTITY: Viewport = { x: 0, y: 0, k: 1 };

const TOOL_ICON: Record<AiTool, string> = {
  select: "M5 3l12 7-5.5 1.6L9 17z",
  note: "M4 4h12v8l-4 4H4zM12 16v-4h4",
  rect: "M3.5 5h13v10h-13z",
  ellipse: "M3 10a7 5 0 1014 0 7 5 0 10-14 0",
  diamond: "M10 3l7 7-7 7-7-7z",
  text: "M5 5h10M10 5v11M8 16h4",
  frame: "M6 3v14M14 3v14M3 6h14M3 14h14",
  connector: "M4 15c0-6 12-2 12-9M13 6h3v3",
  math: "M5 5h10L9 10l6 5H5",
  image: "M3.5 4.5h13v11h-13zM3.5 13l4-4 3 3 2-2 4 4",
  pen: "M4 16l1-4 8-8 3 3-8 8zM11 6l3 3",
};

export interface AiCursorProps {
  cursor: AiCursorState;
  /** The board overlay's viewport, so the outline and line sit in the same space as the cursor. */
  viewport?: Viewport;
  /** The name on the tag. Default AI. */
  name?: string;
  /** Default violet. */
  color?: string;
}

/** The AI's pointer on the board, with a name tag. Decorative: hidden from assistive technology. Put it in the board's renderOverlay. */
export function AiCursor({ cursor, viewport = IDENTITY, name = "AI", color = "#8b5cf6" }: AiCursorProps) {
  const { k } = viewport;
  const sx = cursor.x * k + viewport.x;
  const sy = cursor.y * k + viewport.y;
  const place = (b: { x: number; y: number; w: number; h: number }) => ({ left: b.x * k + viewport.x, top: b.y * k + viewport.y, width: b.w * k, height: b.h * k });
  const out = cursor.outline;
  const line = cursor.line;
  const ph = cursor.placeholder;
  const tool = cursor.tool && cursor.tool !== "select" ? cursor.tool : undefined;
  return (
    <div aria-hidden="true" data-ai-cursor-layer="">
      <style>{`
@keyframes su-ai-pulse { 50% { opacity: .45; } }
@keyframes su-ai-caret { 50% { opacity: 0; } }
@keyframes su-ai-spin { to { rotate: 360deg; } }
[data-ai-pulse] { animation: su-ai-pulse var(--su-ai-pulse, 1100ms) var(--su-ease-inout, cubic-bezier(0.65, 0, 0.35, 1)) infinite; }
[data-ai-caret] { animation: su-ai-caret var(--su-ai-caret, 900ms) steps(1, end) infinite; }
[data-ai-spin] { animation: su-ai-spin 800ms linear infinite; }
@media (prefers-reduced-motion: reduce) { [data-ai-pulse], [data-ai-caret], [data-ai-spin] { animation: none; } }
`}</style>
      {out && (
        <div
          className="absolute rounded-[3px] ring-1"
          style={{ left: out.box.x * k + viewport.x, top: out.box.y * k + viewport.y, width: out.grow ? out.box.w * k : 0, height: out.grow ? out.box.h * k : 0, color, boxShadow: `0 0 0 1px ${color}`, background: `color-mix(in srgb, ${color} 8%, transparent)`, transition: `width ${out.ms}ms cubic-bezier(.65,0,.35,1), height ${out.ms}ms cubic-bezier(.65,0,.35,1)` }}
        />
      )}
      {line && (
        <svg className="absolute top-0 left-0 overflow-visible" width="1" height="1">
          <path
            d={`M${line.a.x * k + viewport.x} ${line.a.y * k + viewport.y}L${line.b.x * k + viewport.x} ${line.b.y * k + viewport.y}`}
            pathLength={1}
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset={line.grow ? 0 : 1}
            style={{ transition: `stroke-dashoffset ${line.ms}ms cubic-bezier(.65,0,.35,1)` }}
          />
        </svg>
      )}
      {ph && (
        <div data-ai-pulse="" className="absolute grid place-items-center rounded-lg border border-dashed bg-[color-mix(in_srgb,var(--card)_80%,transparent)]" style={{ ...place(ph.box), borderColor: color }}>
          <span className="grid size-6 place-items-center rounded-full bg-card shadow-sm ring-1" style={{ color, boxShadow: `0 0 0 1px ${color}` }}>
            <svg data-ai-spin="" viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M10 3a7 7 0 107 7" />
            </svg>
          </span>
        </div>
      )}
      <div
        data-ai-cursor=""
        className="pointer-events-none absolute top-0 left-0 z-50 will-change-transform"
        style={{ transform: `translate3d(${sx}px, ${sy}px, 0)`, transformOrigin: "0 0", opacity: cursor.visible ? 1 : 0, transition: `transform ${cursor.ms}ms cubic-bezier(.65,0,.35,1), opacity 120ms cubic-bezier(.22,1,.36,1)` }}
      >
        <CursorPointer color={color} />
        {tool || cursor.caret ? (
          <span className="absolute top-3.5 left-3.5 grid size-[22px] place-items-center rounded-full bg-card text-foreground shadow-sm ring-1" style={{ boxShadow: `0 0 0 1px ${color}`, color }} {...(cursor.caret ? { "data-ai-caret": "" } : {})}>
            <svg viewBox="0 0 20 20" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={cursor.caret ? TOOL_ICON.text : TOOL_ICON[tool!]} />
            </svg>
          </span>
        ) : null}
        <CursorTag name={name} status={cursor.status} color={color} className="absolute top-4 left-4" />
      </div>
    </div>
  );
}

const DEFAULT_LABELS: Record<AiActionId, string> = {
  ask: "Ask",
  extend: "Extend",
  cluster: "Cluster",
  summarise: "Summarise",
  tidy: "Tidy",
  explain: "Explain",
  reveal: "Show next step",
  answer: "Answer",
  hint: "Hint",
  steps: "Steps",
};
/** Actions that work on what is selected. */
const NEEDS_SELECTION: AiActionId[] = ["extend", "cluster", "summarise", "explain"];

export interface AiPromptBarProps {
  /** Called with the action and, for ask, what was typed. */
  onRun: (action: AiActionId, prompt?: string) => void;
  selectedCount: number;
  running?: boolean;
  /** Default ask, extend, cluster, summarise, tidy. explain and reveal can be switched on. */
  actions?: AiActionId[];
  placeholder?: string;
  labels?: Partial<Record<AiActionId, string>>;
  className?: string;
}

/** One line to ask, and the actions beside it. A button that needs a selection is off until there is one, and says so. */
export function AiPromptBar({ onRun, selectedCount, running, actions = ["ask", "extend", "cluster", "summarise", "tidy"], placeholder = "Ask the AI, for example: brainstorm onboarding ideas", labels, className }: AiPromptBarProps) {
  const [value, setValue] = useState("");
  const label = (a: AiActionId) => labels?.[a] ?? DEFAULT_LABELS[a];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = value.trim();
    if (!text || running) return;
    setValue("");
    onRun("ask", text);
  };
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {actions.includes("ask") && (
        <form onSubmit={submit} className="flex min-w-0 flex-[1_1_16rem] items-center gap-2">
          <Input aria-label="Ask the AI" placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} disabled={running} className="min-w-0 flex-1" />
          <Button type="submit" disabled={running || !value.trim()}>
            {label("ask")}
          </Button>
        </form>
      )}
      <div role="group" aria-label="AI actions" className="flex flex-wrap items-center gap-1.5">
        {actions
          .filter((a) => a !== "ask")
          .map((a) => {
            const needs = NEEDS_SELECTION.includes(a) && selectedCount === 0;
            return (
              <Button key={a} type="button" variant="secondary" size="sm" disabled={running || needs} title={needs ? "Select some notes first" : undefined} onClick={() => onRun(a)}>
                {label(a)}
              </Button>
            );
          })}
      </div>
    </div>
  );
}

export interface AiRunBarProps {
  state: AiRunState;
  onStop: () => void;
  onKeep: () => void;
  onUndo: () => void;
  onDismiss: () => void;
  className?: string;
}

const plural = (n: number) => `${n} ${n === 1 ? "object" : "objects"}`;

/** The summary of a finished run: "Added 2 objects and changed 8 objects." */
export function runSummary(s: Pick<AiRunState, "added" | "changed">) {
  const parts = [s.added ? `added ${plural(s.added)}` : "", s.changed ? `changed ${plural(s.changed)}` : ""].filter(Boolean);
  if (!parts.length) return "Nothing to change.";
  const text = parts.join(" and ");
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}

/** Progress with Stop while the AI works, then Keep or Undo. A polite status; renders nothing while idle. */
export function AiRunBar({ state, onStop, onKeep, onUndo, onDismiss, className }: AiRunBarProps) {
  if (state.status === "idle") return null;
  const made = state.added + state.changed > 0;
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-border bg-card px-3 py-2 text-[13px]", className)}>
      {state.status === "running" ? (
        <>
          <span className="min-w-0 flex-1">
            <span className="font-medium">AI</span> is {state.say ?? "working"}
            <span className="text-muted-foreground tabular-nums"> · {state.added} added</span>
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={onStop}>
            Stop
          </Button>
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1">
            {state.status === "error" ? (state.error ?? "The plan failed.") : `${state.status === "stopped" ? "Stopped. " : ""}${runSummary(state)}`}
            {made && <span className="text-muted-foreground"> Marked as AI until you edit or keep them.</span>}
          </span>
          {made && state.status !== "error" && (
            <Button type="button" size="sm" onClick={onKeep}>
              Keep
            </Button>
          )}
          {made ? (
            <Button type="button" variant="secondary" size="sm" onClick={onUndo}>
              Undo
            </Button>
          ) : null}
          {(!made || state.status === "error") && (
            <Button type="button" variant="secondary" size="sm" onClick={onDismiss}>
              Dismiss
            </Button>
          )}
        </>
      )}
    </div>
  );
}
