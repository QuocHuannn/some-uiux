/* The day as numbers: who is reached when, how long it all takes, and where one more stop costs least. No React, no DOM. */

export interface DayPlace {
  name: string;
  /** Where it is on the board, in board units from the top left. */
  x: number;
  y: number;
}

export interface DayPoint extends DayPlace {
  id: string;
  /** Minutes there. */
  stay: number;
}

export interface DayVisit {
  id: string;
  /** Minutes on the way to it. */
  travel: number;
  /** Minutes after midnight. */
  arrive: number;
  leave: number;
}

export interface DayTiming {
  visits: DayVisit[];
  /** Minutes from the last stop back home. */
  travelHome: number;
  /** When you are home again, in minutes after midnight. */
  back: number;
  /** Minutes on the way and at the stops, all together. */
  travel: number;
  stay: number;
  /** Minutes left before `end`. Below zero when the day is too long. */
  free: number;
}

/** "09:30" as minutes after midnight. */
export const minutesOf = (time: string) => {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
};

export const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export type Travel = (from: DayPlace & { id?: string }, to: DayPlace & { id?: string }) => number;

/** The ids of a plan that are really stops, each of them once. */
export const knownPlan = (plan: readonly string[], stops: readonly DayPoint[]) => [...new Set(plan)].filter((id) => stops.some((s) => s.id === id));

export function timeDay(home: DayPlace, stops: readonly DayPoint[], plan: readonly string[], start: number, end: number, travel: Travel): DayTiming {
  const way = (a: DayPlace, b: DayPlace) => Math.max(0, Math.round(travel(a, b)));
  let at = start;
  let from: DayPlace = home;
  let onTheWay = 0;
  let stay = 0;
  const visits = plan.flatMap((id): DayVisit[] => {
    const stop = stops.find((s) => s.id === id);
    if (!stop) return [];
    const t = way(from, stop);
    const arrive = at + t;
    at = arrive + stop.stay;
    from = stop;
    onTheWay += t;
    stay += stop.stay;
    return [{ id, travel: t, arrive, leave: at }];
  });
  const travelHome = visits.length ? way(from, home) : 0;
  const back = at + travelHome;
  return { visits, travelHome, back, travel: onTheWay + travelHome, stay, free: end - back };
}

/** `plan` with `id` put before place `at`, taken from its old place first. */
export function putAt(plan: readonly string[], id: string, at: number): string[] {
  const was = plan.indexOf(id);
  const rest = plan.filter((x) => x !== id);
  const i = was >= 0 && was < at ? at - 1 : at;
  return [...rest.slice(0, i), id, ...rest.slice(i)];
}

/** The place in the plan where one more stop makes the day longer by the least. */
export function cheapestPlace(plan: readonly string[], id: string, back: (plan: string[]) => number): number {
  let best = plan.length;
  let least = Infinity;
  for (let i = 0; i <= plan.length; i++) {
    const t = back(putAt(plan, id, i));
    if (t < least) [best, least] = [i, t];
  }
  return best;
}

export const samePlan = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i]);
