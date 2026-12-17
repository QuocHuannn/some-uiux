/** @registry part-of="typewriter-terminal" */
/* Pure helpers for TypewriterTerminal (no React): the script is compiled once into timings, and the screen at any
   moment is a function of the session time alone, so a pause, a seek or a replay always draws the same frame. */

export type TerminalTone = "neutral" | "muted" | "accent" | "success" | "warning" | "danger";

/**
 * One line a command prints. A string is a plain line ("" for a blank one). `after` is the wait in seconds before it
 * prints. `bar` fills a progress bar over `seconds`; `task` spins for `seconds`, then ticks and shows `result`.
 */
export type TerminalLine = string | { text: string; tone?: TerminalTone; after?: number } | { bar: string; seconds?: number } | { task: string; result?: string; seconds?: number };

export interface TerminalCommand {
  /** What is typed at the prompt. Keep it real: Copy copies it verbatim. */
  input: string;
  /** What it prints, in order; each line waits for the one before to finish. */
  output?: TerminalLine[];
  /** Working directory from this prompt on. */
  cwd?: string;
  /** Seconds of quiet after the output, before the next prompt. Default 0.8. */
  rest?: number;
}

export type TerminalEvent =
  | { kind: "text"; at: number; text: string; tone: TerminalTone }
  | { kind: "bar"; at: number; end: number; label: string; steps: number[] }
  | { kind: "task"; at: number; end: number; label: string; result?: string };

export interface CompiledCommand {
  input: string;
  cwd: string;
  /** When the prompt appears, in ms. */
  at: number;
  /** When each character lands, in ms. */
  keys: number[];
  /** When Enter is pressed and the output starts. */
  enter: number;
  output: TerminalEvent[];
}

export interface CompiledScript {
  commands: CompiledCommand[];
  /** When the empty prompt after the last command appears. */
  idleAt: number;
  idleCwd: string;
  /** Length of the session in ms. */
  total: number;
}

/** A small seeded generator, so the rhythm repeats exactly, server and client alike. */
function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  let s = h >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Characters that take the shift key on a US board: typists slow down a touch for them. */
const SHIFTED = /[A-Z~!@#$%^&*()_+{}|:"<>?]/;

/** Milliseconds between keystrokes for one command: a pause to think, quick runs inside words, a beat at spaces. */
export function cadence(input: string): { think: number; gaps: number[] } {
  const rand = seeded(input);
  const think = 320 + rand() * 300;
  const gaps: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const c = input[i] ?? "";
    let gap = 38 + rand() * 42;
    if (c === " ") gap += 60 + rand() * 50;
    if (SHIFTED.test(c)) gap += 40;
    if (i > 0 && input[i - 1] === c) gap -= 12;
    if (rand() < 0.05) gap += 140;
    gaps.push(gap);
  }
  return { think, gaps };
}

/** Uneven chunks for a progress bar: the share done at the end of each of `n` equal time slices. */
function chunks(label: string, n = 8): number[] {
  const rand = seeded(label);
  const sizes = Array.from({ length: n }, (_, i) => (i === Math.floor(n / 2) ? 0.15 : 0.4) + rand());
  const sum = sizes.reduce((a, b) => a + b, 0);
  let acc = 0;
  return sizes.map((s) => (acc += s / sum));
}

/** Share done (0..1) of a bar `u` (0..1) of the way through its time: it eases through each chunk in turn. */
export function barShare(steps: number[], u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const n = steps.length;
  const k = Math.min(n - 1, Math.floor(u * n));
  const from = k === 0 ? 0 : (steps[k - 1] ?? 0);
  const to = steps[k] ?? 1;
  const f = u * n - k;
  const eased = 1 - Math.pow(1 - f, 3);
  return from + (to - from) * eased;
}

export function compileScript(commands: TerminalCommand[], { cwd = "~", speed = 1 }: { cwd?: string; speed?: number } = {}): CompiledScript {
  const pace = 1 / Math.max(0.1, speed);
  let t = 0;
  let dir = cwd;
  const out: CompiledCommand[] = [];
  for (const cmd of commands) {
    dir = cmd.cwd ?? dir;
    const at = t;
    const { think, gaps } = cadence(cmd.input);
    t += think * pace;
    const keys: number[] = [];
    for (const g of gaps) {
      keys.push(t);
      t += g * pace;
    }
    t += 220 * pace;
    const enter = t;
    t += 180 * pace;
    const output: TerminalEvent[] = [];
    for (const line of cmd.output ?? []) {
      if (typeof line === "string") {
        t += 90 * pace;
        output.push({ kind: "text", at: t, text: line, tone: "neutral" });
      } else if ("text" in line) {
        t += (line.after ?? 0.09) * 1000 * pace;
        output.push({ kind: "text", at: t, text: line.text, tone: line.tone ?? "neutral" });
      } else if ("bar" in line) {
        t += 90 * pace;
        const end = t + (line.seconds ?? 1.6) * 1000 * pace;
        output.push({ kind: "bar", at: t, end, label: line.bar, steps: chunks(line.bar) });
        t = end + 60 * pace;
      } else {
        t += 90 * pace;
        const end = t + (line.seconds ?? 0.9) * 1000 * pace;
        output.push({ kind: "task", at: t, end, label: line.task, result: line.result });
        t = end + 40 * pace;
      }
    }
    t += (cmd.rest ?? 0.8) * 1000 * pace;
    out.push({ input: cmd.input, cwd: dir, at, keys, enter, output });
  }
  return { commands: out, idleAt: t, idleCwd: dir, total: t + 900 * pace };
}

/** Index of the command whose prompt is showing at `time` (-1 before the first). */
export function commandAt(script: CompiledScript, time: number): number {
  let k = -1;
  script.commands.forEach((c, i) => {
    if (c.at <= time) k = i;
  });
  return k;
}

/** "0:07" */
export const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
