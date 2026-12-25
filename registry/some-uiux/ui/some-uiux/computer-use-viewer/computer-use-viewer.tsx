"use client";
/** @registry name="computer-use-viewer" type="ui" title="Computer use viewer" description="Watch an agent work a browser or a desktop: a frame per step with its pointer and clicks, an action log, pause, take over, and approval before a risky step." */

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { cn } from "@/lib/some-uiux/utils";

export type ViewerMode = "watching" | "paused" | "control";
export type ViewerActionKind = "click" | "double_click" | "move" | "type" | "key" | "scroll" | "wait";

/** One screen: a screenshot (`src`) or a drawn screen (`render`) laid out at `frameSize` and scaled to fit. */
export interface ViewerFrame {
  id: string;
  /** Describes the screen for screen readers. */
  alt: string;
  src?: string;
  render?: ReactNode;
}

export interface ViewerAction {
  id: string;
  kind: ViewerActionKind;
  label: string;
  /** Id of the frame the agent saw. */
  frame: string;
  /** Fractions (0 to 1) of the frame. */
  x?: number;
  y?: number;
  text?: string;
  /** Ms from the start. */
  at: number;
  risk?: "low" | "high";
  /** Id of the approval that must be decided before the step runs (with risk "high"). */
  approval?: string;
}

export interface ComputerUseViewerProps {
  frames: ViewerFrame[];
  /** The steps, oldest first. */
  actions: ViewerAction[];
  /** Size drawn frames are laid out at, and the aspect ratio of every frame. Default 960 x 600. */
  frameSize?: { width: number; height: number };
  /** Names the pointer and the approval. */
  agent?: Actor;
  /** Labels the surface in the header. Default "Browser". */
  target?: "Browser" | "Desktop";
  title?: string;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  mode?: ViewerMode;
  defaultMode?: ViewerMode;
  onModeChange?: (mode: ViewerMode) => void;
  approvals?: Approval[];
  onDecision?: (approval: Approval, decision: ApprovalDecision) => void;
  /** In control mode: where you clicked, as fractions of the frame. */
  onFrameClick?: (point: { x: number; y: number }) => void;
  /** Follow new steps. Default true. */
  live?: boolean;
  /** Show the raw tool call for the selected step. Default true. */
  showCall?: boolean;
  className?: string;
}

const DEFAULT_AGENT: Actor = { id: "agent", type: "agent", label: "Agent" };
const DEFAULT_SIZE = { width: 960, height: 600 };

const ICON: Record<ViewerActionKind, ReactNode> = {
  click: <path d="M4 2.5l8 4.2-3.4 1.1-1.1 3.4z" />,
  double_click: (
    <>
      <path d="M4 2.5l8 4.2-3.4 1.1-1.1 3.4z" />
      <path d="M10.5 12a2.5 2.5 0 0 0 3-3" />
    </>
  ),
  move: <path d="M8 1.75v12.5M1.75 8h12.5M6 3.75L8 1.75l2 2M6 12.25l2 2 2-2M3.75 6L1.75 8l2 2M12.25 6l2 2-2 2" />,
  type: (
    <>
      <rect x="1.75" y="4.25" width="12.5" height="7.5" rx="1.75" />
      <path d="M4.5 7h.01M7 7h.01M9.5 7h.01M5 9.5h6" />
    </>
  ),
  key: (
    <>
      <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
      <path d="M6 8h4" />
    </>
  ),
  scroll: <path d="M8 2v12M5.5 4.5L8 2l2.5 2.5M5.5 11.5L8 14l2.5-2.5" />,
  wait: (
    <>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 4.75V8l2 1.25" />
    </>
  ),
};

const TOOL: Record<ViewerActionKind, string> = { click: "left_click", double_click: "double_click", move: "mouse_move", type: "type", key: "key", scroll: "scroll", wait: "wait" };

const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

/** The tool call behind a step, as JSON. x and y turn into pixels of the frame. */
export function toolCall(a: ViewerAction, size: { width: number; height: number }) {
  const call: Record<string, unknown> = { action: TOOL[a.kind] };
  if (a.x !== undefined && a.y !== undefined) call.coordinate = [Math.round(a.x * size.width), Math.round(a.y * size.height)];
  if (a.text !== undefined) call.text = a.text;
  return JSON.stringify(call, null, 2);
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "left" ? "M10 3.5L5.5 8 10 12.5" : "M6 3.5L10.5 8 6 12.5"} />
    </svg>
  );
}

function StepList({ actions, index, pendingId, onPick }: { actions: ViewerAction[]; index: number; pendingId?: string; onPick: (i: number) => void }) {
  return (
    <ol aria-label="Steps" className="relative m-0 flex max-h-72 list-none flex-col gap-0.5 overflow-y-auto overscroll-contain p-0 @3xl:max-h-[26rem]">
      {actions.map((a, i) => {
        const on = i === index;
        return (
          <li key={a.id}>
            <button
              type="button"
              aria-current={on ? "step" : undefined}
              onClick={() => onPick(i)}
              className={cn(
                "grid w-full cursor-pointer grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/60 pointer-coarse:py-3 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                on && "bg-muted",
              )}
            >
              <span className={on ? "text-foreground" : "text-muted-foreground"}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none">
                  {ICON[a.kind]}
                </svg>
              </span>
              <span className="min-w-0">
                <span className={cn("block truncate", on ? "font-medium" : "text-foreground/85")}>{a.label}</span>
                {a.id === pendingId && <span className="block text-xs text-muted-foreground">Needs approval</span>}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">{clock(a.at)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** The pointer sits where the last step with a position put it. */
function pointAt(actions: ViewerAction[], index: number): { x: number; y: number; kind: ViewerActionKind } | undefined {
  for (let i = index; i >= 0; i--) {
    const a = actions[i];
    if (a && a.x !== undefined && a.y !== undefined) return { x: a.x, y: a.y, kind: i === index ? a.kind : "move" };
  }
  return undefined;
}

/** Watch an agent work a browser or a desktop: a frame per step, its pointer, an action log, pause, take over and approval. */
export function ComputerUseViewer({
  frames,
  actions,
  frameSize = DEFAULT_SIZE,
  agent = DEFAULT_AGENT,
  target = "Browser",
  title,
  index: indexProp,
  defaultIndex,
  onIndexChange,
  mode: modeProp,
  defaultMode = "watching",
  onModeChange,
  approvals,
  onDecision,
  onFrameClick,
  live = true,
  showCall = true,
  className,
}: ComputerUseViewerProps) {
  const n = actions.length;
  const newest = Math.max(0, n - 1);
  const [picked, setPicked] = useState<number | null>(defaultIndex ?? null);
  const index = Math.min(newest, Math.max(0, indexProp ?? (live || picked !== null ? (picked ?? newest) : newest)));
  const [ownMode, setOwnMode] = useState<ViewerMode>(defaultMode);
  const mode = modeProp ?? ownMode;
  const [sheet, setSheet] = useState(false);

  const pick = useCallback(
    (i: number) => {
      const next = Math.min(newest, Math.max(0, i));
      if (indexProp === undefined) setPicked(next >= newest ? null : next);
      onIndexChange?.(next);
    },
    [newest, indexProp, onIndexChange],
  );
  const setMode = (m: ViewerMode) => {
    if (modeProp === undefined) setOwnMode(m);
    onModeChange?.(m);
  };

  const action = actions[index];
  const frame = frames.find((f) => f.id === action?.frame) ?? frames[0];
  const point = pointAt(actions, index);
  const pending = action?.risk === "high" && action.approval ? approvals?.find((a) => a.id === action.approval && !a.decision) : undefined;
  const dimmed = !!pending;

  const status =
    mode === "control"
      ? { text: "You are in control", dot: "bg-blue-500" }
      : mode === "paused"
        ? { text: "Paused", dot: "bg-muted-foreground/60" }
        : pending
          ? { text: "Waiting for approval", dot: "bg-muted-foreground/60" }
          : index < newest
            ? { text: "Replay", dot: "bg-muted-foreground/60" }
            : live
              ? { text: "Live", dot: "bg-emerald-500" }
              : { text: "Latest", dot: "bg-muted-foreground/60" };

  // Drawn frames are laid out at frameSize and scaled to the width they get.
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const read = () => setScale(el.clientWidth / frameSize.width);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [frameSize.width]);

  const onFrame = (e: MouseEvent<HTMLDivElement>) => {
    if (mode !== "control") return;
    const r = e.currentTarget.getBoundingClientRect();
    onFrameClick?.({ x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) });
  };

  const stepLabel = action ? `Step ${index + 1} of ${n}` : "";
  const caption = mode === "control" ? "You are driving. Click the screen." : action?.label;
  const call = action ? toolCall(action, frameSize) : "";
  const callBlock = showCall && action && <CodeBlock code={call} language="json" label={`Step ${index + 1} call`} flush wrapToggle={false} aria-label="Tool call for the selected step" />;
  const agentName = agent.label;

  return (
    <section aria-label="Computer use" className={cn("@container grid min-w-0 gap-4 @3xl:grid-cols-[minmax(0,1fr)_20rem]", className)}>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex min-w-[11rem] flex-1 items-center gap-2 text-[13px]">
            <span className="rounded-md border border-border bg-muted/50 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">{target}</span>
            {title && <span className="min-w-0 truncate font-medium">{title}</span>}
          </div>
          <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", status.dot)} />
            {status.text}
          </span>
          <div className="flex gap-2">
            {mode === "control" ? (
              <Button size="sm" onClick={() => setMode("watching")}>
                Hand back to {agentName}
              </Button>
            ) : (
              <>
                <Button variant="secondary" size="sm" onClick={() => setMode(mode === "paused" ? "watching" : "paused")}>
                  {mode === "paused" ? "Resume" : "Pause"}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setMode("control")}>
                  Take over
                </Button>
              </>
            )}
          </div>
        </div>

        <div
          ref={boxRef}
          role={mode === "control" ? "group" : "img"}
          aria-label={frame ? `${frame.alt} ${stepLabel}.`.trim() : "No frame"}
          onClick={onFrame}
          style={{ aspectRatio: `${frameSize.width} / ${frameSize.height}` }}
          className={cn("relative w-full select-none overflow-hidden rounded-xl border border-border bg-muted/30", mode === "control" && "cursor-crosshair ring-2 ring-blue-500 ring-offset-2 ring-offset-background")}
        >
          {frame?.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={frame.src} alt="" draggable={false} className="absolute inset-0 size-full object-fill" />
          ) : (
            frame?.render != null && (
              <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0" style={{ width: frameSize.width, height: frameSize.height, transform: `scale(${scale ?? 1})`, transformOrigin: "0 0", opacity: scale === null ? 0 : 1 }}>
                {frame.render}
              </div>
            )
          )}
          {dimmed && <div aria-hidden="true" className="absolute inset-0 bg-background/45" />}
          {point && mode !== "control" && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 z-10 text-[color:var(--su-accent,var(--primary))] transition-[left,top] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none"
              style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
            >
              {!dimmed && (point.kind === "click" || point.kind === "double_click") && (
                <span key={index} className="absolute -left-3 -top-3 size-9 rounded-full border-2 border-[color:var(--su-accent,var(--primary))] motion-safe:animate-ping motion-reduce:hidden" />
              )}
              <span className="relative -left-[3px] -top-[2px] block">
                <svg viewBox="0 0 20 20" className="size-5 drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]" aria-hidden="true">
                  <path d="M3 2l12 6.2-5.2 1.6-1.7 5.2z" fill="currentColor" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="absolute left-4 top-3.5 whitespace-nowrap rounded-md bg-[color:var(--su-accent,var(--primary))] px-1.5 py-0.5 text-[11px] font-medium text-primary-foreground">{agentName}</span>
            </div>
          )}
          {action && (
            <div aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 right-2 flex">
              <span className="max-w-full truncate rounded-lg bg-black/70 px-2.5 py-1 text-xs text-white backdrop-blur-sm">
                <span className="tabular-nums opacity-70">
                  {index + 1}/{n}
                </span>{" "}
                {caption}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" aria-label="Previous step" disabled={index <= 0} onClick={() => pick(index - 1)} icon={<Chevron dir="left" />} />
          <input
            type="range"
            min={0}
            max={Math.max(0, newest)}
            value={index}
            aria-label="Step"
            aria-valuetext={action ? `Step ${index + 1} of ${n}: ${action.label}` : undefined}
            onChange={(e) => pick(Number(e.target.value))}
            className="h-6 min-w-0 flex-1 cursor-pointer accent-indigo-500 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <Button variant="ghost" size="sm" aria-label="Next step" disabled={index >= newest} onClick={() => pick(index + 1)} icon={<Chevron dir="right" />} />
          <Button variant="secondary" size="sm" disabled={index >= newest} onClick={() => pick(newest)}>
            Live
          </Button>
          <Button variant="secondary" size="sm" className="@3xl:hidden" onClick={() => setSheet(true)}>
            Steps
          </Button>
        </div>

        {mode === "watching" && pending && (
          <div className="pb-3">
            <ApprovalPrompt approvals={[pending]} actors={[agent]} history={0} live={false} onDecision={onDecision} />
          </div>
        )}
      </div>

      <aside aria-label="Action log" className="hidden min-w-0 flex-col gap-3 @3xl:flex">
        <h3 className="text-[13px] font-semibold">
          Steps <span className="ml-1 font-normal text-muted-foreground">{n}</span>
        </h3>
        <StepList actions={actions} index={index} pendingId={pending ? action?.id : undefined} onPick={pick} />
        {callBlock}
      </aside>

      <Sheet open={sheet} onOpenChange={setSheet} side="bottom" title="Steps" description={`${n} ${n === 1 ? "step" : "steps"}`}>
        <div className="flex flex-col gap-3">
          <StepList actions={actions} index={index} pendingId={pending ? action?.id : undefined} onPick={pick} />
          {callBlock}
        </div>
      </Sheet>
    </section>
  );
}

export default ComputerUseViewer;
