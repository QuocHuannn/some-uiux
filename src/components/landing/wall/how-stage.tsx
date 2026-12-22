"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { FileTree } from "@/components/ui/some-uiux/file-tree/file-tree";
import type { FileTreeNode } from "@/components/ui/some-uiux/file-tree/file-tree-utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { WindowChrome } from "@/components/ui/some-uiux/window-chrome/window-chrome";
import { cn } from "@/lib/some-uiux/utils";
import { useHydrated } from "@/components/site/client-hooks";
import { ReplayGlyph } from "../icons";
import { FOCUS } from "../section";

/*
 * The story is one clock (`t`, ms) and everything on the stage is read from it: the command types itself, the CLI
 * answers, the files land one by one, then the component renders and works through its plan. The clock only runs
 * while the stage is on screen in a visible tab, and it plays through by itself; the step it is at is lit beside it.
 * Reduced motion shows the end.
 */

const TYPE_AT = 400;
const CHAR_MS = 22;
const OUT_GAP = 260;
const FILE_MS = 90;
const PLAN_MS = 700;

export interface HowStep {
  title: string;
  text: ReactNode;
}

const PLAN: PlanStep[] = [
  { id: "read", title: "Read the failing checkout test" },
  { id: "repro", title: "Reproduce it locally", detail: "Fails 6 of 20 runs" },
  { id: "patch", title: "Wait for the cart before asserting" },
  { id: "suite", title: "Run the full test suite", detail: "412 passed in 38s" },
  { id: "pr", title: "Open a draft pull request" },
];

/** The terminal: a dark pane in both themes, as terminals are. */
function Terminal({ command, typed, outputs }: { command: string; typed: number; outputs: string[] }) {
  const done = typed >= command.length;
  return (
    <div className="h-[244px] overflow-hidden bg-zinc-950 px-4 py-3.5 font-mono text-[12.5px] leading-6 text-zinc-100 sm:text-[13px]">
      <p className="break-all">
        <span className="text-emerald-400 select-none">~/app $ </span>
        {command.slice(0, typed)}
        {!done && <span aria-hidden="true" className="ml-px inline-block h-4 w-2 translate-y-0.5 bg-zinc-100/80" />}
      </p>
      {outputs.map((line) => (
        <p key={line} className={cn("break-all", line.startsWith("✔") ? "text-zinc-300" : "pl-4 text-zinc-400")}>
          {line.startsWith("✔") ? (
            <>
              <span className="text-emerald-400">✔</span>
              {line.slice(1)}
            </>
          ) : (
            line
          )}
        </p>
      ))}
    </div>
  );
}

/**
 * A window on the stage: in place from the start but dimmed, and lit when its part of the story starts, so the stage
 * never has a hole in it.
 */
function StageWindow({ shown, title, className, children }: { shown: boolean; title: string; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "absolute",
        !shown && "pointer-events-none",
        className,
      )}
      inert={!shown || undefined}
    >
      <WindowChrome title={title} collapsible={false} expandable={false} bodyClassName="p-0" className="shadow-[0_30px_60px_-30px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.08)]">
        <div className={cn("transition-opacity duration-700 motion-reduce:transition-none", !shown && "opacity-30 grayscale")}>{children}</div>
      </WindowChrome>
    </div>
  );
}

/** Paths to a tree: folders first, the item's own folder open. Files after `count` are not there yet. */
function toTree(paths: string[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];
  for (const p of paths) {
    let level = root;
    const parts = p.split("/");
    parts.forEach((part, i) => {
      let node = level.find((x) => x.name === part);
      if (!node) {
        node = i === parts.length - 1 ? { name: part, status: "A" } : { name: part, children: [] };
        level.push(node);
      }
      level = node.children ?? [];
    });
  }
  return root;
}

export function HowStage({ command, files, steps }: { command: string; files: string[]; steps: HowStep[] }) {
  const outputs = ["✔ Checking registry.", "✔ Installing dependencies.", `✔ Created ${files.length} files:`, ...files.slice(0, 3).map((f) => `- ${f}`), files.length > 3 ? `…and ${files.length - 3} more` : ""].filter(Boolean);
  const typeEnd = TYPE_AT + command.length * CHAR_MS;
  const outEnd = typeEnd + outputs.length * OUT_GAP;
  const filesEnd = outEnd + 300 + files.length * FILE_MS;
  const planEnd = filesEnd + 600 + PLAN.length * PLAN_MS;

  const stage = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(stage);
  const hydrated = useHydrated();
  const [t, setT] = useState(0);
  const [started, setStarted] = useState(false);
  // Every folder open, including the ones whose first file has not landed yet.
  const [open, setOpen] = useState(() => [...new Set(files.flatMap((f) => f.split("/").slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join("/"))))]);

  // The story starts the first time the stage is well on screen.
  useEffect(() => {
    const el = stage.current;
    if (!el || started) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setStarted(true), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [started]);

  const running = started && live && t < planEnd;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(120, now - last);
      last = now;
      setT((x) => Math.min(planEnd, x + dt));
    }, 40);
    return () => clearInterval(id);
  }, [running, planEnd]);

  // The server HTML, the page before JavaScript and reduced motion show the finished story; the film starts from the
  // beginning once hydrated, which happens while the section is still far below the screen.
  const clock = !hydrated || reduced ? planEnd : t;
  const typed = Math.max(0, Math.min(command.length, Math.floor((clock - TYPE_AT) / CHAR_MS)));
  const shownOut = clock < typeEnd ? 0 : Math.min(outputs.length, Math.floor((clock - typeEnd) / OUT_GAP) + 1);
  const landed = clock < outEnd + 300 ? 0 : Math.min(files.length, Math.floor((clock - outEnd - 300) / FILE_MS) + 1);
  const planBeat = clock < filesEnd + 600 ? -1 : Math.floor((clock - filesEnd - 600) / PLAN_MS);
  const plan = PLAN.map((s, i) => ({ ...s, status: i < planBeat ? ("done" as const) : i === planBeat ? ("active" as const) : ("pending" as const), detail: i < planBeat ? s.detail : undefined }));
  const phase = clock >= filesEnd ? 2 : clock >= outEnd ? 1 : 0;
  const done = clock >= planEnd;

  const replay = () => {
    setT(0);
    setStarted(true);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <ol className="flex flex-col gap-7 lg:justify-center lg:gap-12">
        {steps.map((s, i) => {
          const on = phase === i || (done && i === steps.length - 1);
          return (
            <li
              key={s.title}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 grid size-7 place-items-center rounded-full text-[13px] font-semibold tabular-nums transition-colors duration-700 ease-(--su-ease-out)",
                  on ? "bg-foreground text-background" : "bg-foreground/[0.07] text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-[19px] leading-8 font-semibold tracking-[-0.015em] sm:text-[21px]">{s.title}</h3>
                <p className="mt-1 max-w-md text-[15px] leading-relaxed text-muted-foreground">{s.text}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <div>
        <figure>
          <div ref={stage} className="relative h-[680px] sm:h-[700px] lg:h-[640px]">
            <StageWindow shown title="Terminal" className="top-0 left-0 w-[94%] lg:w-[76%]">
              <Terminal command={command} typed={typed} outputs={outputs.slice(0, shownOut)} />
            </StageWindow>
            <StageWindow shown={landed > 0} title="Explorer" className="top-[188px] right-0 z-10 w-[66%] sm:w-[52%] lg:top-[200px] lg:w-[44%]">
              <FileTree items={toTree(files.slice(0, Math.max(1, landed)))} label="Files the command added" expanded={open} onExpandedChange={setOpen} maxHeight="100%" className="h-[248px] p-2" />
            </StageWindow>
            <StageWindow shown={phase >= 2} title="app/agent.tsx · Preview" className="top-[312px] left-0 z-20 w-[92%] sm:w-[70%] lg:top-[296px] lg:w-[58%]">
              <div className="bg-background p-3">
                <AgentPlan steps={plan} title="Fix the flaky checkout test" collapsible={false} announce={false} />
              </div>
            </StageWindow>
          </div>
          <figcaption className="mt-5 flex items-center justify-between gap-4 text-[13px] text-muted-foreground">
            <span>The command, the files it adds and the component they make, replayed.</span>
            <button
              type="button"
              onClick={replay}
              disabled={!done && running}
              className={cn("inline-flex h-8 flex-none items-center gap-1.5 rounded-full border bg-card px-3 font-medium text-foreground transition-opacity duration-(--su-dur) disabled:opacity-40 pointer-coarse:h-11", FOCUS)}
            >
              <ReplayGlyph className="size-3.5" />
              Replay
            </button>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
