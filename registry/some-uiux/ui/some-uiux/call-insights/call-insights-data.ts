/** @registry part-of="call-insights" */

/*
 * Types, the sample call and pure helpers for Call Insights: a pilot review between an invented telematics vendor
 * and an invented logistics company, the deal-risk rule, talk shares and seeded waveforms.
 */

import type { ReactNode } from "react";

export type CallMomentKind = "pricing" | "competitor" | "objection";
export type CallRisk = "low" | "medium" | "high";

export interface CallDetails {
  title: string;
  company: string;
  /** A 20px mark for the company; defaults to its initials. */
  logo?: ReactNode;
  /** Where the call happened, such as "Video call". */
  platform?: string;
  /** Already formatted, such as "Mar 4, 2027". */
  date: string;
  /** Length in seconds. */
  duration: number;
}

export interface CallSpeaker {
  id: string;
  name: string;
  title?: string;
  avatar?: string;
  side: "ours" | "theirs";
  /** Talk time on any scale; shares are normalised to 100. */
  talkTime: number;
}

export interface CallMoment {
  id: string;
  kind: CallMomentKind;
  /** Seconds from the start of the call. */
  at: number;
  speaker: string;
  quote: string;
  /** Clip length in seconds. */
  length: number;
}

export interface CallNextStep {
  id: string;
  text: string;
  /** A speaker id. */
  owner: string;
  /** Already formatted, such as "Mar 8". */
  due: string;
  done?: boolean;
  /** Whether the step keeps the deal at risk while open. Default true. */
  blocksDeal?: boolean;
}

export const SAMPLE_CALL: CallDetails = { title: "Second depot rollout", company: "Harbor & Pine", platform: "Video call", date: "Mar 4, 2027", duration: 2220 };

export const SAMPLE_SPEAKERS: CallSpeaker[] = [
  { id: "nadia", name: "Nadia Brooks", title: "Account executive", side: "ours", talkTime: 42 },
  { id: "ines", name: "Ines Varga", title: "Head of operations", side: "theirs", talkTime: 35 },
  { id: "luca", name: "Luca Brandt", title: "IT lead", side: "theirs", talkTime: 23 },
];

export const SAMPLE_MOMENTS: CallMoment[] = [
  { id: "m1", kind: "objection", at: 210, speaker: "luca", quote: "Our drivers already complain about one app. A second one is a hard sell.", length: 6 },
  { id: "m2", kind: "competitor", at: 1020, speaker: "ines", quote: "Another vendor offered to bundle the trackers with our fuel cards.", length: 5 },
  { id: "m3", kind: "objection", at: 1500, speaker: "luca", quote: "Who keeps the location history, and for how long?", length: 4 },
  { id: "m4", kind: "pricing", at: 2010, speaker: "ines", quote: "Can the second depot start on the same monthly rate as the first?", length: 6 },
];

export const SAMPLE_SUMMARY =
  "Decision expected on April 2. Still open: whether drivers can keep a single app, how long location history is kept, and whether the second depot inherits the first one's rate. Ines sponsors the rollout; Luca signs off on data handling.";

export const SAMPLE_NEXT_STEPS: CallNextStep[] = [
  { id: "s1", text: "Arrange a call with a fleet customer on one app", owner: "nadia", due: "Mar 7" },
  { id: "s2", text: "Extend the pilot to the second depot for two weeks", owner: "nadia", due: "Mar 11" },
  { id: "s3", text: "Share the fuel savings estimate", owner: "nadia", due: "Mar 14", blocksDeal: false },
];

/**
 * The deal risk from the next steps that keep it at risk: high while more than two thirds of them are open, medium
 * while any are, low once none are. With no such steps the risk is low.
 */
export function deriveRisk(steps: CallNextStep[], done: Record<string, boolean>): CallRisk {
  const risky = steps.filter((s) => s.blocksDeal !== false);
  if (!risky.length) return "low";
  const open = risky.filter((s) => !done[s.id]).length;
  if (open === 0) return "low";
  return open / risky.length > 2 / 3 ? "high" : "medium";
}

/** Whole-number talk shares that add up to 100 (largest remainder), in the given order. */
export function talkShares(speakers: CallSpeaker[]): number[] {
  const total = speakers.reduce((s, p) => s + Math.max(0, p.talkTime), 0);
  if (total <= 0) return speakers.map(() => 0);
  const raw = speakers.map((p) => (Math.max(0, p.talkTime) / total) * 100);
  const floor = raw.map(Math.floor);
  let left = 100 - floor.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, rem: r - floor[i]! })).sort((a, b) => b.rem - a.rem);
  for (const { i } of order) {
    if (left <= 0) break;
    floor[i]!++;
    left--;
  }
  return floor;
}

/** m:ss, or h:mm:ss past an hour. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** `n` bar heights between 0.18 and 1, seeded by `key`, so a moment's waveform never changes between renders. */
export function waveform(key: string, n = 48): number[] {
  let seed = 2166136261;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0;
    const noise = (seed % 1000) / 1000;
    const envelope = 0.55 + 0.45 * Math.sin((i / n) * Math.PI);
    // Rounded, so the server and the browser serialise the same transform.
    out.push(Math.round((0.18 + 0.82 * envelope * (0.35 + 0.65 * noise)) * 1000) / 1000);
  }
  return out;
}

const PACE = [3, 6, 4, 8, 5, 7];

/** Splits the summary into chunks of 3 to 8 whole words. */
export function summaryChunks(text: string): string[] {
  const words = text.match(/\S+\s*/g) ?? [];
  const out: string[] = [];
  for (let i = 0, turn = 0; i < words.length; turn++) {
    const n = PACE[turn % PACE.length]!;
    out.push(words.slice(i, i + n).join(""));
    i += n;
  }
  return out;
}
