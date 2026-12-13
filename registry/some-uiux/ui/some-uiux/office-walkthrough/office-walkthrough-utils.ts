/** @registry part-of="office-walkthrough" */
/**
 * The pure parts of Office Walkthrough: what the floor looks like at each stop given the picks so far, and the camera
 * over the scroll (hold on a stop, pan to the next).
 */
import type { ReactNode } from "react";
import type { OfficeAgent } from "@/components/ui/some-uiux/agent-office/agent-office";

/** A change to one agent: its id and the fields that change. */
export type WalkAgentChange = { id: string } & Partial<Omit<OfficeAgent, "id">>;

export interface WalkOption {
  id: string;
  label: string;
  /** What happens, shown once it is picked. */
  result: ReactNode;
  /** Agent changes that apply from this stop on. */
  agents?: WalkAgentChange[];
}

export interface WalkStop {
  /** A room id or an agent id for the camera to frame. None: the whole floor. */
  focus?: string;
  /** How much closer than the fitted framing. Default 1. */
  zoom?: number;
  title: ReactNode;
  text: ReactNode;
  /** Agent changes that apply as the camera arrives here. */
  agents?: WalkAgentChange[];
  /** The one thing to do here. */
  choice?: { prompt?: string; options: WalkOption[] };
  /** What this stop says (and changes) after an earlier pick; "approved" and "denied" are the desk's decisions. */
  when?: Record<string, { title?: ReactNode; text?: ReactNode; agents?: WalkAgentChange[] }>;
}

export function applyChanges(agents: OfficeAgent[], changes: WalkAgentChange[] | undefined): OfficeAgent[] {
  if (!changes?.length) return agents;
  return agents.map((a) => {
    let next = a;
    for (const c of changes) if (c.id === a.id) next = { ...next, ...c };
    return next;
  });
}

/** Option ids picked at stops up to `upTo`, and the desk's decisions. */
export function pickedIds(stops: WalkStop[], picks: Record<number, string>, decision: "approved" | "denied" | null, upTo: number): Set<string> {
  const ids = new Set<string>();
  for (let j = 0; j <= upTo && j < stops.length; j++) if (picks[j]) ids.add(picks[j]);
  if (decision) ids.add(decision);
  return ids;
}

/**
 * The state at stop k: every stop's changes up to it, the `when` of each stop that a pick so far matches, and each
 * picked option's own changes from its stop on. Also the words stop k shows.
 */
export function stateAt(base: OfficeAgent[], stops: WalkStop[], picks: Record<number, string>, decision: "approved" | "denied" | null, k: number) {
  let agents = base;
  const ids = pickedIds(stops, picks, decision, k);
  let title: ReactNode = stops[k]?.title;
  let text: ReactNode = stops[k]?.text;
  for (let j = 0; j <= k && j < stops.length; j++) {
    const s = stops[j];
    agents = applyChanges(agents, s.agents);
    for (const [key, w] of Object.entries(s.when ?? {})) {
      if (!ids.has(key)) continue;
      agents = applyChanges(agents, w.agents);
      if (j === k) {
        if (w.title !== undefined) title = w.title;
        if (w.text !== undefined) text = w.text;
      }
    }
    const pick = picks[j] && s.choice?.options.find((o) => o.id === picks[j]);
    if (pick) agents = applyChanges(agents, pick.agents);
  }
  return { agents, title, text };
}

export interface Cam {
  s: number;
  tx: number;
  ty: number;
}

/**
 * The camera between the stops for a scroll progress: each stop holds for 40% of its stretch and the camera pans the
 * rest (in-out), the last stop holds at the end. Returns the camera and the index of the stop it is at or leaving.
 */
export function cameraAt(cams: Cam[], progress: number, ease: (t: number) => number): { cam: Cam; index: number } {
  const n = cams.length;
  if (n <= 1) return { cam: cams[0] ?? { s: 1, tx: 0, ty: 0 }, index: 0 };
  const x = Math.min(n - 1, Math.max(0, progress) * (n - 0.6));
  const i = Math.min(n - 1, Math.floor(x));
  const f = x - i;
  if (i >= n - 1 || f <= 0.4) return { cam: cams[i], index: i };
  const t = ease((f - 0.4) / 0.6);
  const a = cams[i];
  const b = cams[i + 1];
  return { cam: { s: a.s + (b.s - a.s) * t, tx: a.tx + (b.tx - a.tx) * t, ty: a.ty + (b.ty - a.ty) * t }, index: i };
}

/** The progress at which the camera has just arrived at stop i (for jumping to it). */
export const progressOf = (i: number, n: number) => (n <= 1 ? 0 : Math.min(1, (i + 0.15) / (n - 0.6)));

/**
 * The camera that frames rect r (in floor px, the floor drawn `floorW` wide) inside the area a of the stage, at most
 * `max` times the fitted scale of the whole floor; zoom multiplies it.
 */
export function frameRect(r: { x: number; y: number; w: number; h: number }, a: { x: number; y: number; w: number; h: number }, zoom = 1, max = 2.6): Cam {
  const s = Math.min(max, Math.min(a.w / r.w, a.h / r.h) * zoom);
  return { s, tx: a.x + a.w / 2 - (r.x + r.w / 2) * s, ty: a.y + a.h / 2 - (r.y + r.h / 2) * s };
}
