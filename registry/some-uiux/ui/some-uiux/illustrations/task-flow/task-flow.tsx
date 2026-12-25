"use client";
/** @registry name="task-flow" type="ui" title="Task Flow" description="A task card that branches into subtasks with notes and roles, agents and people. Connectors draw in, the cards settle with a slight tilt, and a cursor drags one subtask into a new slot." */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AGENT_PALETTE } from "@/lib/some-uiux/status";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { BotGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface FlowAssignee {
  name: string;
  /** "agent" (rounded badge, model logo) or "human" (round badge, initials). Default "agent". */
  kind?: "agent" | "human";
  /** Model name for the logo of an agent ("Atlas", "Nova 5", "Lumen"...). */
  model?: string;
}

export interface FlowSubtask {
  title: string;
  note?: string;
  assignee: FlowAssignee;
}

export interface TaskFlowProps {
  /** The task card. `planner` is who splits it; it shows under the title. */
  task?: { title: string; planner?: FlowAssignee };
  /** 1 to 4 subtasks. Three read best. */
  subtasks?: FlowSubtask[];
  /** A cursor drags the middle subtask into the last slot (or swaps two). Default true. */
  drag?: boolean;
  /** Speed multiplier for every step of the loop. Default 1. */
  speed?: number;
  /** Accent of the connectors, the task card ring and the lifted card. Default #6366f1. */
  color?: string;
  /** Holds the frame where it is. It also stops offscreen and in hidden tabs, and carries on in place. */
  paused?: boolean;
  /** The accessible description. Default names the task and its subtasks. */
  label?: string;
  className?: string;
}

const DEFAULT_PLANNER: FlowAssignee = { name: "Planner", kind: "agent", model: "Atlas" };
const DEFAULT_TASK = { title: "Prepare the Q3 pricing report", planner: DEFAULT_PLANNER };
const DEFAULT_SUBTASKS: FlowSubtask[] = [
  { title: "Collect competitor prices", note: "Twelve public pages", assignee: { name: "Researcher", kind: "agent", model: "Lumen" } },
  { title: "Draft the summary", note: "One page, plain language", assignee: { name: "Writer", kind: "agent", model: "Atlas" } },
  { title: "Check the numbers", note: "Before it goes out", assignee: { name: "Maya", kind: "human" } },
];

type Phase = "hold" | "out" | "task" | "branch" | "assign" | "reach" | "drag" | "drop";
/** ms at speed 1. */
const DURATION: Record<Phase, number> = { hold: 2300, out: 350, task: 600, branch: 800, assign: 800, reach: 700, drag: 800, drop: 650 };
const NEXT: Record<Phase, Phase> = { hold: "out", out: "task", task: "branch", branch: "assign", assign: "reach", reach: "drag", drag: "drop", drop: "hold" };
const NEXT_NO_DRAG: Record<Phase, Phase> = { ...NEXT, assign: "hold", hold: "out" };

const REST_TILT = [-1.3, 0.9, -0.7, 0.6];
const ENTER_TILT = [-8.2, 0.6, -5.8, 4.2];
const EASE = "var(--su-ease-out)";

const initialsOf = (name: string) => {
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? words.map((w) => w.charAt(0)).join("").slice(0, 2) : name.trim().slice(0, 2)).toUpperCase();
};

function Badge({ who, hue, size, text }: { who: FlowAssignee; hue: string; size: string; text: string }) {
  const human = who.kind === "human";
  return (
    <span className="flex min-w-0 items-center gap-[1.2cqw]">
      {human ? (
        <span className="grid flex-none place-items-center rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]" style={{ width: size, height: size }}>
          <span className="text-[1.95cqw] font-semibold text-muted-foreground">{initialsOf(who.name)}</span>
        </span>
      ) : (
        <span
          className="grid flex-none place-items-center rounded-[1.1cqw] bg-card"
          style={{
            width: size,
            height: size,
            boxShadow: `color-mix(in srgb, ${hue} 40%, transparent) 0 0 0 1px, color-mix(in srgb, ${hue} 80%, transparent) 0 4px 10px -6px`,
          }}
        >
          <span className="grid size-[58%] place-items-center [&>*]:size-full [&_svg]:size-full">{modelIcon(who.model) ?? <span className="grid size-full place-items-center text-foreground [&>svg]:size-full"><BotGlyph /></span>}</span>
        </span>
      )}
      <span className="truncate font-medium tracking-tight text-foreground" style={{ fontSize: text }}>
        {who.name}
      </span>
    </span>
  );
}

const CARD = "bg-card [border:1px_solid_color-mix(in_srgb,var(--foreground)_10%,transparent)] shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_22px_-14px_rgb(0_0_0/0.3)] dark:[background:color-mix(in_srgb,var(--card)_80%,#000)]";

export function TaskFlow({ task = DEFAULT_TASK, subtasks, drag = true, speed = 1, color = "#6366f1", paused, label, className }: TaskFlowProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(root, paused);
  const subs = (subtasks && subtasks.length > 0 ? subtasks : DEFAULT_SUBTASKS).slice(0, 4);
  const n = subs.length;
  const planner = task.planner ?? DEFAULT_PLANNER;
  const accent = color.startsWith("--") ? `var(${color})` : color;
  const [phase, setPhase] = useState<Phase>("hold");
  const latest = useRef({ drag, speed: Math.max(0.1, speed) });
  useEffect(() => {
    latest.current = { drag, speed: Math.max(0.1, speed) };
  });
  const phaseRef = useRef<Phase>("hold");
  // The first hold is long so the finished tree stays up while the page loads and settles.
  const firstHold = useRef(true);
  /** The dragged card sits in its new slot from the drag to the next "task" step, never before the first drag. */
  const [dragged, setDragged] = useState(false);

  // One timer per step; pausing (or going offscreen) clears it and the loop picks up from the same phase.
  useEffect(() => {
    if (!live || reduced) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      const cur = phaseRef.current;
      const extra = cur === "hold" ? (firstHold.current ? 5000 : 0) + (!latest.current.drag ? 600 : 0) : 0;
      if (cur === "hold") firstHold.current = false;
      timer = setTimeout(() => {
        const next = (latest.current.drag ? NEXT : NEXT_NO_DRAG)[cur];
        phaseRef.current = next;
        if (next === "drag") setDragged(true);
        else if (next === "task") setDragged(false);
        setPhase(next);
        run();
      }, (DURATION[cur] + extra) / latest.current.speed);
    };
    run();
    return () => clearTimeout(timer);
  }, [live, reduced, drag, speed]);

  const shown: Phase = reduced ? "hold" : phase;
  const dragFrom = n === 2 ? 0 : 1;
  const dragTo = n - 1;
  const swapped = drag && n > 1 && (shown === "drag" || shown === "drop" || ((shown === "hold" || shown === "out") && dragged));
  const lifted = drag && n > 1 && shown === "drag";
  const ratio = n > 0 ? 100 / n / (100 / n - 2.4) : 1;
  const stage = shown === "task" || shown === "out" ? 0 : shown === "branch" ? 1 : 2;
  const cursorAt = shown === "reach" ? { left: `${((dragFrom + 0.5) / n) * 100}%`, top: "18%", o: 1, s: 1 } : shown === "drag" || shown === "drop" ? { left: `${((dragTo + 0.5) / n) * 100}%`, top: "18%", o: 1, s: shown === "drag" ? 0.92 : 1 } : { left: "96%", top: "92%", o: 0, s: 1 };
  const showCursor = drag && n > 1;

  const hues = [AGENT_PALETTE[0] ?? "#6366f1"];
  subs.forEach((s, i) => hues.push(AGENT_PALETTE[(i + 1) % AGENT_PALETTE.length] ?? "#0ea5e9"));

  const connectorTransition = (i: number) => (shown === "branch" || shown === "assign" || shown === "hold" ? `stroke-dashoffset 700ms ${EASE} ${i * 100}ms` : "none");

  return (
      <div
        ref={root}
        data-su-ill="task-flow"
        data-live={live}
        data-phase={shown}
        role="img"
        aria-label={label ?? `${task.title}, split by ${planner.name} into ${subs.map((s) => `${s.title} (${s.assignee.name})`).join(", ")}`}
        className={cn("mx-auto flex w-full max-w-[600px] select-none flex-col items-stretch [container-type:inline-size]", className)}
        style={{ "--su-ill": accent } as CSSProperties}
      >
        <div aria-hidden="true" className="flex flex-col">
          <div
            className={cn("mx-auto flex w-[54%] flex-col gap-[1.4cqw] rounded-[2.4cqw] px-[2.6cqw] py-[2.2cqw]", CARD)}
            style={{ transition: `box-shadow 280ms ${EASE}`, boxShadow: "0 0 0 1px color-mix(in srgb, var(--su-ill) 38%, transparent), 0 10px 26px -14px color-mix(in srgb, var(--su-ill) 60%, transparent)" }}
          >
            <span className="flex items-center gap-[1.2cqw] text-[2cqw] font-medium tracking-[0.04em] text-muted-foreground uppercase">
              <span className="size-[1.4cqw] rounded-full" style={{ background: "var(--su-ill)" }} />
              Task
              <span className="ml-auto tracking-normal normal-case tabular-nums">
                {n} subtask{n === 1 ? "" : "s"}
              </span>
            </span>
            <span className="text-[3.3cqw] leading-[1.25] font-semibold tracking-tight text-foreground">{task.title}</span>
            <Badge who={planner} hue={hues[0] ?? accent} size="3.9cqw" text="2.15cqw" />
          </div>
          <svg viewBox="0 0 600 90" preserveAspectRatio="none" className="h-[11cqw] w-full" fill="none">
            {subs.map((_, i) => {
              const cx = ((i + 0.5) / n) * 600;
              return (
                <g key={i}>
                  <path
                    d={`M 300 0 L 300 14 C 300 44, ${cx} 38, ${cx} 90`}
                    pathLength={100}
                    stroke="var(--su-ill)"
                    strokeOpacity={0.55}
                    strokeWidth={1.4}
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="100 100"
                    style={{ strokeDashoffset: stage === 0 ? 100 : 0, transition: connectorTransition(i) }}
                  />
                </g>
              );
            })}
          </svg>
          <div className="relative" style={{ height: "26cqw" }}>
            {subs.map((s, i) => {
              const slot = swapped ? (i === dragFrom ? dragTo : i === dragTo ? dragFrom : i) : i;
              const tx = (slot - i) * ratio * 100;
              const isLifted = lifted && i === dragFrom;
              const rest = REST_TILT[i % 4] ?? 0;
              const tilt = isLifted ? 2.6 : stage === 0 ? (ENTER_TILT[i % 4] ?? 0) : rest;
              const shift = stage === 0 ? "translateY(3cqw)" : isLifted ? "translateY(-1.4cqw)" : "translateY(0cqw)";
              return (
                <div
                  key={i}
                  className={cn("absolute top-0 flex h-[23cqw] flex-col gap-[1.2cqw] rounded-[2.2cqw] px-[2.2cqw] py-[2cqw]", CARD)}
                  style={{
                    left: `calc(${(i / n) * 100}% + 1.2cqw)`,
                    width: `calc(${100 / n}% - 2.4cqw)`,
                    opacity: stage === 0 ? 0 : 1,
                    transform: `translateX(${tx}%) ${shift} rotate(${tilt}deg) scale(${stage === 0 ? 0.94 : isLifted ? 1.045 : 1})`,
                    zIndex: isLifted ? 3 : 1,
                    boxShadow: isLifted ? "0 0 0 1px color-mix(in srgb, var(--su-ill) 45%, transparent), 0 16px 30px -14px color-mix(in srgb, var(--su-ill) 60%, transparent)" : undefined,
                    transition: stage === 0 && shown === "task" ? "none" : `transform 560ms ${EASE} 0ms, opacity 380ms ${EASE} ${i * 90}ms, box-shadow 320ms ${EASE}`,
                  }}
                >
                  <span className="text-[2.7cqw] leading-[1.28] font-medium tracking-tight text-foreground [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">{s.title}</span>
                  {s.note && (
                    <span className="-mt-[0.4cqw] truncate text-[2.2cqw] text-muted-foreground" style={{ opacity: stage === 0 ? 0 : 1, transition: `opacity 280ms ${EASE} ${i * 90}ms` }}>
                      {s.note}
                    </span>
                  )}
                  <span className="mt-auto" style={{ opacity: stage === 2 ? 1 : 0, transform: stage === 2 ? "none" : "translateY(1cqw)", transition: `opacity 280ms ${EASE} ${160 + i * 110}ms, transform 280ms ${EASE} ${160 + i * 110}ms` }}>
                    <Badge who={s.assignee} hue={hues[i + 1] ?? accent} size="4.8cqw" text="2.4cqw" />
                  </span>
                </div>
              );
            })}
            {showCursor && (
              <span
                className="pointer-events-none absolute z-[4]"
                style={{
                  left: cursorAt.left,
                  top: cursorAt.top,
                  opacity: cursorAt.o,
                  transform: `translate(-30%, -20%) scale(${cursorAt.s})`,
                  transition: `left 820ms ${EASE}, top 760ms ${EASE}, opacity 260ms ${EASE}, transform 200ms ${EASE}`,
                }}
              >
                <svg viewBox="0 0 16 16" className="size-[4.6cqw] drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]" fill="none">
                  <path d="M3 2l9 4.6-3.9 1.3L6.6 12 3 2Z" fill="var(--foreground)" stroke="var(--background)" strokeWidth="1" strokeLinejoin="round" />
                </svg>
              </span>
            )}
          </div>
        </div>
      </div>
  );
}
