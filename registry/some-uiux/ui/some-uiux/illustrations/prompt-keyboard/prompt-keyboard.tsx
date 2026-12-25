"use client";
/** @registry name="prompt-keyboard" type="ui" title="Prompt Keyboard" description="A chat prompt that types itself above a tilted glass keyboard. Each key lights as it is pressed and sends a soft wave across the Gradient Floor under it, then the prompt is sent and the next one starts." */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { GradientFloor, type GradientFloorHandle } from "@/components/ui/some-uiux/blocks/backgrounds/gradient-floor";
import { MOTION_GATE, useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type KeyboardLayout = "qwerty" | "qwertz" | "azerty";

export interface PromptKeyboardProps {
  /** Typed one after the other, then round again. Keep each under about 76 characters: the card shows two lines. */
  prompts?: string[];
  /** Letter rows, centred, with a space bar under them. Your own: ["qwfpg", "arstd", "zxcvb"]. */
  layout?: KeyboardLayout | string[];
  /** Typing speed multiplier, about 12 characters a second at 1. */
  speed?: number;
  /** Accent of the lit key, the send button and the floor: a theme token, a CSS variable or any CSS colour. Default #6366f1. */
  color?: string;
  /** Draw a Gradient Floor under the keyboard and send it a wave at each key's position. Default true. */
  floor?: boolean;
  /** Every key press, with the key's centre as a fraction of the width (0 to 1). */
  onKey?: (key: string, x: number) => void;
  /** Type the first prompt once and stop, with no send. */
  once?: boolean;
  /** Stops the typing where it is. It also stops offscreen and in hidden tabs, and carries on in place. */
  paused?: boolean;
  /** The accessible description. Default lists the prompts. */
  label?: string;
  /** On the root, a 16:11 box that fills its container. */
  className?: string;
}

export const KEYBOARD_LAYOUTS: Record<KeyboardLayout, string[]> = {
  qwerty: ["qwertyuiop", "asdfghjkl", "zxcvbnm,."],
  qwertz: ["qwertzuiop", "asdfghjkl", "yxcvbnm,."],
  azerty: ["azertyuiop", "qsdfghjklm", "wxcvbn,;."],
};

export const DEFAULT_PROMPTS = ["Plan the migration and split it across three agents", "Summarize yesterday's failed runs and open an issue", "Draft a changelog from the PRs merged this week"];

/* Keyboard geometry in cqw of the root: a 95-wide glass slab, 7.3 keys on an 8.3 pitch, rows on an 8.8 pitch. */
const SLAB = 95;
const KEY = 7.3;
const PITCH = 8.3;
const ROW = 8.8;
const TOP = 3.6;
const SPACE_KEYS = 5;
const INSET = 2.5;

interface KeyCell {
  ch: string;
  left: number;
  top: number;
  width: number;
}

/** Positions of every key of a layout (rows centred, a space bar under the last row). Exported for tests and for custom floors. */
export function keyboardCells(rows: string[]): KeyCell[] {
  const cells: KeyCell[] = [];
  rows.forEach((row, r) => {
    const chars = [...row];
    const rowWidth = chars.length * PITCH - (PITCH - KEY);
    const start = (SLAB - rowWidth) / 2;
    chars.forEach((ch, i) => cells.push({ ch: ch.toLowerCase(), left: +(start + i * PITCH).toFixed(2), top: +(TOP + r * ROW).toFixed(2), width: KEY }));
  });
  const spaceWidth = SPACE_KEYS * PITCH - (PITCH - KEY);
  cells.push({ ch: " ", left: +((SLAB - spaceWidth) / 2).toFixed(2), top: +(TOP + rows.length * ROW).toFixed(2), width: spaceWidth });
  return cells;
}

const CSS = `
@keyframes su-pk-caret { 0%, 55% { opacity: 1; } 56%, 100% { opacity: 0; } }
[data-su-ill="prompt-keyboard"] .su-pk-caret { animation: su-pk-caret 1.05s steps(1, end) infinite; }
${MOTION_GATE}
`;

const JITTER = [0.7, 1.1, 0.8, 1.5, 0.9, 1.2, 1.0, 0.75, 1.3, 0.95];
const PER_CHAR = 1000 / 12;

interface Sim {
  prompt: number;
  count: number;
  phase: "lead" | "type" | "hold" | "send" | "clear" | "done";
  text: string;
  lit: string | null;
  sending: boolean;
  caret: boolean;
}

const START: Sim = { prompt: 0, count: 0, phase: "lead", text: "", lit: null, sending: false, caret: false };

export function PromptKeyboard({ prompts, layout = "qwerty", speed = 1, color = "#6366f1", floor = true, onKey, once = false, paused, label, className }: PromptKeyboardProps) {
  const root = useRef<HTMLDivElement>(null);
  const floorRef = useRef<GradientFloorHandle>(null);
  const { live, reduced } = useLive(root, paused);
  const list = prompts && prompts.length > 0 ? prompts : DEFAULT_PROMPTS;
  const rows = typeof layout === "string" ? (KEYBOARD_LAYOUTS[layout] ?? KEYBOARD_LAYOUTS.qwerty) : layout;
  const cells = keyboardCells(rows);
  const accent = color.startsWith("--") ? `var(${color})` : color;

  const sim = useRef<Sim>({ ...START });
  const [view, setView] = useState<Sim>(START);
  const latest = useRef({ list, cells, speed: Math.max(0.1, speed), once, onKey });
  useEffect(() => {
    latest.current = { list, cells, speed: Math.max(0.1, speed), once, onKey };
  });

  const listKey = list.join("\n");
  const layoutKey = rows.join("|");
  // Prompts, layout or `once` changed: start over from the first prompt.
  const runKey = JSON.stringify([listKey, layoutKey, once]);
  const [shownRun, setShownRun] = useState(runKey);
  if (shownRun !== runKey) {
    setShownRun(runKey);
    setView(START);
  }
  useEffect(() => {
    sim.current = { ...START };
  }, [listKey, layoutKey, once]);

  useEffect(() => {
    if (!live || reduced) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let litTimer: ReturnType<typeof setTimeout> | undefined;
    const s = sim.current;
    const commit = () => setView({ ...s });
    const after = (ms: number, fn: () => void) => {
      timer = setTimeout(fn, ms / latest.current.speed);
    };

    const press = (ch: string) => {
      const { cells: cs, onKey: cb } = latest.current;
      const cell = cs.find((c) => c.ch === ch.toLowerCase());
      const x = cell ? (INSET + cell.left + cell.width / 2) / 100 : 0.5;
      floorRef.current?.pulse(x, 1);
      cb?.(ch === " " ? " " : ch.toLowerCase(), +x.toFixed(4));
      s.lit = cell ? cell.ch : null;
      clearTimeout(litTimer);
      litTimer = setTimeout(() => {
        s.lit = null;
        commit();
      }, 150 / latest.current.speed);
    };

    const step = () => {
      const prompt = latest.current.list[s.prompt % latest.current.list.length] ?? "";
      switch (s.phase) {
        case "lead":
          s.phase = "type";
          s.caret = true;
          commit();
          return after(520, step);
        case "type": {
          const chars = [...prompt];
          if (s.count >= chars.length) {
            s.phase = latest.current.once ? "done" : "hold";
            commit();
            return latest.current.once ? undefined : after(1500, step);
          }
          const ch = chars[s.count] ?? "";
          s.count += 1;
          s.text = chars.slice(0, s.count).join("");
          press(ch);
          commit();
          return after(PER_CHAR * (JITTER[s.count % JITTER.length] ?? 1), step);
        }
        case "hold":
          s.phase = "send";
          s.sending = true;
          commit();
          return after(560, step);
        case "send":
          s.phase = "clear";
          s.sending = false;
          s.text = "";
          s.count = 0;
          s.caret = false;
          s.prompt = (s.prompt + 1) % latest.current.list.length;
          commit();
          return after(1000, step);
        case "clear":
          s.phase = "type";
          s.caret = true;
          commit();
          return step();
        case "done":
          return undefined;
      }
    };

    // Carry on where we left off: the first call advances whatever phase is pending.
    if (s.phase === "type" && s.count === 0 && !s.caret) s.phase = "lead";
    step();
    return () => {
      clearTimeout(timer);
      clearTimeout(litTimer);
    };
  }, [live, reduced, listKey, layoutKey, once, speed]);

  // Reduced motion: the first prompt, fully typed, nothing lit, a still floor.
  const shown: Sim = reduced ? { ...START, phase: "done", text: list[0] ?? "", caret: false } : view;
  const empty = shown.text.length === 0;
  const sending = shown.sending;

  return (
    <div className="w-full [container-type:inline-size]">
      <div
        ref={root}
        data-su-ill="prompt-keyboard"
        data-live={live}
        role="img"
        aria-label={label ?? `A prompt typed on a keyboard: ${list.join("; ")}`}
        className={cn("relative isolate aspect-[16/11] w-full overflow-hidden rounded-[2.4cqw] select-none", className)}
        style={{ "--su-ill": accent } as CSSProperties}
      >
        <style href="su-prompt-keyboard" precedence="default">
          {CSS}
        </style>
        {floor && (
          <div className="absolute inset-0">
            <GradientFloor ref={floorRef} className="size-full" color={accent} height={0.78} paused={paused} />
          </div>
        )}
        <div className="absolute inset-x-[7cqw] top-[5cqw] flex min-h-[13.5cqw] items-center gap-[2.4cqw] rounded-[3cqw] border border-border bg-card/90 px-[3.2cqw] py-[2cqw] shadow-[0_1.2cqw_4cqw_-2cqw_rgb(0_0_0/0.25)] backdrop-blur-sm">
          <span aria-hidden="true" className="grid size-[5.4cqw] flex-none place-items-center rounded-full border border-border text-[3.4cqw] leading-none text-muted-foreground">
            +
          </span>
          <p
            className="min-w-0 flex-1 text-[3.1cqw] leading-[1.38] text-foreground transition-[opacity,transform] duration-(--su-dur-slow) ease-(--su-ease-out)"
            style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", opacity: sending ? 0 : 1 }}
          >
            {empty ? (
              <span className="text-muted-foreground">Ask anything</span>
            ) : (
              <>
                {shown.text}
                {shown.caret && <span aria-hidden="true" className="su-pk-caret ml-[0.4cqw] inline-block h-[3.2cqw] w-[0.45cqw] translate-y-[0.5cqw] rounded-full" style={{ background: "var(--su-ill)" }} />}
              </>
            )}
          </p>
          <span
            aria-hidden="true"
            className="grid size-[6cqw] flex-none place-items-center rounded-full text-[3.4cqw] leading-none font-semibold text-background transition-[background-color,transform] duration-(--su-dur-slow) ease-(--su-ease-out)"
            style={{
              background: empty ? "color-mix(in srgb, var(--foreground) 18%, transparent)" : "var(--su-ill)",
              transform: sending ? "scale(0.9)" : undefined,
            }}
          >
            ↑
          </span>
        </div>
        <div className="absolute inset-x-[2.5cqw] top-[24cqw] bottom-[2cqw] [perspective:120cqw]" aria-hidden="true">
          <div
            className="relative size-full origin-bottom rounded-[3cqw] border border-border bg-background/35 shadow-[inset_0_0.5cqw_0_rgb(255_255_255/0.12),0_2cqw_6cqw_-2cqw_rgb(0_0_0/0.3)] backdrop-blur-md"
            style={{ transform: "rotateX(14deg)" }}
          >
            {cells.map((c) => {
              const lit = shown.lit === c.ch;
              return (
                <span
                  key={`${c.ch}-${c.left}-${c.top}`}
                  className={cn(
                    "absolute grid place-items-center rounded-[1.5cqw] border border-border text-[3.1cqw] leading-none font-semibold uppercase transition-[transform,background-color,box-shadow,color,border-color] duration-(--su-dur-fast) ease-(--su-ease-out)",
                    lit ? "text-background" : "bg-foreground/[0.06] text-muted-foreground",
                  )}
                  style={{
                    left: `${c.left}cqw`,
                    top: `${c.top}cqw`,
                    width: `${c.width}cqw`,
                    height: `${KEY}cqw`,
                    borderColor: lit ? "color-mix(in srgb, var(--su-ill) 70%, white)" : "color-mix(in srgb, var(--foreground) 10%, transparent)",
                    boxShadow: lit ? "0 0 4cqw color-mix(in srgb, var(--su-ill) 70%, transparent)" : "0 0.5cqw 0 color-mix(in srgb, var(--foreground) 10%, transparent)",
                    background: lit ? "var(--su-ill)" : undefined,
                    transform: lit ? "translateY(0.6cqw) scale(0.95)" : undefined,
                  }}
                >
                  {c.ch === " " ? "" : c.ch}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
