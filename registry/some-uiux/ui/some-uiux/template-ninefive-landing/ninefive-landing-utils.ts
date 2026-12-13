/** @registry part-of="template-ninefive-landing" */
/**
 * Pure helpers for the Ninebell landing (NinefiveLandingTemplate). No React. The approval desk sorting requests by the
 * auto-approve limit, the sign-in sheet at a moment of the morning, and the lease for a number of desks.
 */

export interface DeskRequest {
  id: string;
  amount: number;
  text: string;
  agent: string;
}

export type DeskStatus = "waits" | "through" | "approved" | "denied";

/** Each request's status under a limit: over it waits for you unless you already decided it. */
export function sortDesk(requests: readonly DeskRequest[], limit: number, decided: Record<string, "approved" | "denied"> = {}) {
  const rows = requests.map((r) => ({ ...r, status: (decided[r.id] ?? (r.amount > limit ? "waits" : "through")) as DeskStatus }));
  const waiting = rows.filter((r) => r.status === "waits");
  return {
    rows,
    through: rows.filter((r) => r.status === "through").length,
    waiting,
    waitingTotal: waiting.reduce((s, r) => s + r.amount, 0),
  };
}

export interface Handoff {
  /** Minutes after nine. */
  at: number;
  from: string;
  to: string;
  text: string;
}

/** "9:02" for 2 minutes after nine; 60 is "10:00". */
export function clock(min: number): string {
  const h = 9 + Math.floor(min / 60);
  const m = min % 60;
  return `${h}:${String(m).padStart(2, "0")}`;
}

/** The index of the last handoff signed in at or before `min`, or -1 before the first. */
export function handoffAt(log: readonly Handoff[], min: number): number {
  let k = -1;
  log.forEach((h, i) => {
    if (h.at <= min) k = i;
  });
  return k;
}

/** Desks that come with the floor. */
export const FREE_DESKS = 3;
/** Price of each desk after the free ones, a month. */
export const DESK_PRICE = 12;

/** A month on the floor for `desks` agent desks. */
export function leaseFor(desks: number): number {
  return Math.max(0, desks - FREE_DESKS) * DESK_PRICE;
}
