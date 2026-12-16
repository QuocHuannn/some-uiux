/** @registry part-of="goal-tracker" */
/* Types, progress maths and the sample cycles for GoalTracker. Pure: no React, no clock. */

export type GoalConfidence = "on-track" | "at-risk" | "off-track";
export type GoalCycleStatus = "done" | "current" | "next";

export interface GoalPerson {
  name: string;
  avatar?: string;
}

/** A number the team moves. Its bar fills as `current` travels from `start` toward `target`, in whichever direction that is (a cost or a wait falls). */
export interface GoalKeyResult {
  id: string;
  title: string;
  start: number;
  target: number;
  current: number;
  /** Before the number: "$". */
  prefix?: string;
  /** After the number: "%", " s", " days". */
  unit?: string;
  /** Decimal places shown and typed. Default 0. */
  decimals?: number;
  confidence: GoalConfidence;
  /** When the last check-in landed, as display text ("3 days ago"). */
  updated?: string;
  /** No check-in yet this week: listed by the footer's Check in button. */
  due?: boolean;
}

export interface GoalObjective {
  id: string;
  title: string;
  owner: GoalPerson;
  keyResults: GoalKeyResult[];
}

export interface GoalCycle {
  id: string;
  /** Short name for the switcher: "Cycle 3", "Q2". */
  label: string;
  status: GoalCycleStatus;
  /** Under the title while this cycle is shown: "Sep 7 to Oct 18 · 23 days left". */
  detail?: string;
  objectives: GoalObjective[];
}

/** What onCheckIn receives. */
export interface GoalCheckIn {
  cycleId: string;
  keyResultId: string;
  /** The key result's objective. */
  objectiveId: string;
  value: number;
  confidence: GoalConfidence;
  note: string;
  /** What the key result read before this check-in. */
  previous: { value: number; confidence: GoalConfidence };
}

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/** 0 to 1: how far `current` has moved from `start` toward `target`. A target equal to the start counts as done once reached. */
export function keyResultProgress(kr: Pick<GoalKeyResult, "start" | "target" | "current">): number {
  const span = kr.target - kr.start;
  if (span === 0) return kr.current === kr.target ? 1 : 0;
  return clamp01((kr.current - kr.start) / span);
}

/** Its key results averaged, 0 to 1. */
export function objectiveProgress(o: Pick<GoalObjective, "keyResults">): number {
  if (o.keyResults.length === 0) return 0;
  return o.keyResults.reduce((sum, kr) => sum + keyResultProgress(kr), 0) / o.keyResults.length;
}

const RANK: Record<GoalConfidence, number> = { "on-track": 0, "at-risk": 1, "off-track": 2 };
const BY_RANK: GoalConfidence[] = ["on-track", "at-risk", "off-track"];

/** The rounded mean of its key results' confidence. */
export function objectiveConfidence(o: Pick<GoalObjective, "keyResults">): GoalConfidence {
  if (o.keyResults.length === 0) return "on-track";
  const mean = o.keyResults.reduce((sum, kr) => sum + RANK[kr.confidence], 0) / o.keyResults.length;
  return BY_RANK[Math.round(mean)] ?? "on-track";
}

/** The mean of every objective in a cycle, 0 to 1. */
export function cycleProgress(c: Pick<GoalCycle, "objectives">): number {
  if (c.objectives.length === 0) return 0;
  return c.objectives.reduce((sum, o) => sum + objectiveProgress(o), 0) / c.objectives.length;
}

/** "$0.026", "1,380", "99.5%", "12 days". */
export function formatGoalValue(value: number, kr: Pick<GoalKeyResult, "prefix" | "unit" | "decimals">): string {
  const d = kr.decimals ?? 0;
  const n = value.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return `${kr.prefix ?? ""}${n}${kr.unit ?? ""}`;
}

/** The change a check-in made, signed and in the result's units: "+0.4%", "−3 days". Empty when nothing moved. */
export function formatGoalDelta(from: number, to: number, kr: Pick<GoalKeyResult, "prefix" | "unit" | "decimals">): string {
  const d = kr.decimals ?? 0;
  const diff = Number((to - from).toFixed(d));
  if (diff === 0) return "";
  return `${diff > 0 ? "+" : "\u2212"}${formatGoalValue(Math.abs(diff), kr)}`;
}

export const CONFIDENCE_LABEL: Record<GoalConfidence, string> = { "on-track": "On track", "at-risk": "At risk", "off-track": "Off track" };
export const CONFIDENCES: GoalConfidence[] = BY_RANK;

/** Reads a typed value: commas, spaces and the result's own prefix and unit are ignored. NaN when it is not a number. */
export function parseGoalValue(text: string, kr: Pick<GoalKeyResult, "prefix" | "unit">): number {
  let t = text.trim();
  if (kr.prefix && t.startsWith(kr.prefix)) t = t.slice(kr.prefix.length);
  const unit = kr.unit?.trim();
  if (unit && t.toLowerCase().endsWith(unit.toLowerCase())) t = t.slice(0, -unit.length);
  t = t.replace(/[,\s]/g, "");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return Number.NaN;
  return Number(t);
}

/* ── Sample: an audiobook app's product team, three six-week cycles ── */

const amara: GoalPerson = { name: "Amara Okafor" };
const lin: GoalPerson = { name: "Lin Qiao" };
const tomas: GoalPerson = { name: "Tomás Ruiz" };
const jonas: GoalPerson = { name: "Jonas Weber" };
const noor: GoalPerson = { name: "Noor Haddad" };

export const sampleGoalCycles: GoalCycle[] = [
  {
    id: "c2",
    label: "Cycle 2",
    status: "done",
    detail: "Jul 20 to Aug 30 · closed",
    objectives: [
      {
        id: "c2-o1",
        title: "Ship offline listening to everyone",
        owner: tomas,
        keyResults: [
          { id: "c2-k1", title: "Listeners with a downloaded title", start: 0, target: 30, current: 26, unit: "%", confidence: "on-track", updated: "Aug 29" },
          { id: "c2-k2", title: "Downloads paused by low storage", start: 12, target: 4, current: 7, unit: "%", confidence: "at-risk", updated: "Aug 28" },
        ],
      },
      {
        id: "c2-o2",
        title: "Open the catalogue in two new languages",
        owner: lin,
        keyResults: [
          { id: "c2-k3", title: "Portuguese titles live", start: 0, target: 120, current: 120, confidence: "on-track", updated: "Aug 30" },
          { id: "c2-k4", title: "Korean titles live", start: 0, target: 80, current: 31, confidence: "off-track", updated: "Aug 30" },
          { id: "c2-k5", title: "Narrator contracts signed", start: 6, target: 20, current: 18, confidence: "on-track", updated: "Aug 27" },
        ],
      },
      {
        id: "c2-o3",
        title: "Make gifting a membership simple",
        owner: noor,
        keyResults: [{ id: "c2-k6", title: "Gift memberships redeemed", start: 150, target: 600, current: 512, confidence: "on-track", updated: "Aug 30" }],
      },
    ],
  },
  {
    id: "c3",
    label: "Cycle 3",
    status: "current",
    detail: "Sep 7 to Oct 18 · 23 days left",
    objectives: [
      {
        id: "o1",
        title: "Turn trial readers into members",
        owner: amara,
        keyResults: [
          { id: "k1", title: "Trial-to-paid conversion", start: 9, target: 14, current: 10.2, unit: "%", decimals: 1, confidence: "at-risk", updated: "yesterday" },
          { id: "k2", title: "Members on an annual plan", start: 1200, target: 2000, current: 1380, confidence: "on-track", updated: "9 days ago", due: true },
        ],
      },
      {
        id: "o2",
        title: "Grow the narrator catalogue",
        owner: lin,
        keyResults: [
          { id: "k3", title: "Audiobooks read by a human narrator", start: 340, target: 500, current: 470, confidence: "on-track", updated: "2 days ago" },
          { id: "k4", title: "Languages with 50 or more titles", start: 4, target: 7, current: 6, confidence: "on-track", updated: "8 days ago", due: true },
          { id: "k5", title: "Median wait between recording and release", start: 21, target: 7, current: 15, unit: " days", confidence: "off-track", updated: "10 days ago", due: true },
          { id: "k6", title: "Narrators paid within 30 days", start: 92, target: 100, current: 97, unit: "%", confidence: "on-track", updated: "3 days ago" },
        ],
      },
      {
        id: "o3",
        title: "Make listening on the go dependable",
        owner: tomas,
        keyResults: [
          { id: "k7", title: "Crash-free listening sessions", start: 99.1, target: 99.7, current: 99.5, unit: "%", decimals: 1, confidence: "on-track", updated: "today" },
          { id: "k8", title: "Offline downloads that finish", start: 82, target: 95, current: 90, unit: "%", confidence: "at-risk", updated: "11 days ago", due: true },
          { id: "k9", title: "Cold start on a mid-range phone", start: 2.8, target: 1.6, current: 2.1, unit: " s", decimals: 1, confidence: "on-track", updated: "4 days ago" },
        ],
      },
      {
        id: "o4",
        title: "Spend less to stream each hour",
        owner: jonas,
        keyResults: [{ id: "k10", title: "Delivery cost per listening hour", start: 0.031, target: 0.022, current: 0.026, prefix: "$", decimals: 3, confidence: "on-track", updated: "5 days ago" }],
      },
    ],
  },
  {
    id: "c4",
    label: "Cycle 4",
    status: "next",
    detail: "Oct 26 to Dec 6 · drafting",
    objectives: [
      {
        id: "c4-o1",
        title: "Bring family sharing to every plan",
        owner: noor,
        keyResults: [
          { id: "c4-k1", title: "Households sharing one membership", start: 0, target: 5000, current: 0, confidence: "on-track" },
          { id: "c4-k2", title: "Support tickets about shared libraries", start: 140, target: 60, current: 140, confidence: "on-track" },
        ],
      },
      {
        id: "c4-o2",
        title: "Recommend the next book before the last one ends",
        owner: amara,
        keyResults: [
          { id: "c4-k3", title: "Listeners who start a suggested title", start: 11, target: 20, current: 11, unit: "%", confidence: "on-track" },
          { id: "c4-k4", title: "Days between finishing and starting", start: 6, target: 2, current: 6, unit: " days", confidence: "on-track" },
          { id: "c4-k5", title: "Suggestions dismissed as off-topic", start: 18, target: 8, current: 18, unit: "%", confidence: "on-track" },
        ],
      },
    ],
  },
];

/** The scripted check-in the sample plays once: the release wait drops and its owner feels better about it. */
export const SAMPLE_SCRIPT = { objectiveId: "o2", keyResultId: "k5", value: "12", confidence: "at-risk" as GoalConfidence, note: "Two studios added an evening shift." };
