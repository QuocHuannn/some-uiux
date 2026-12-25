/** @registry part-of="rsvp-form" */
/* What a household still has to answer, and what it said, without React. */

export interface RsvpGuest {
  id: string;
  /** A name, or what to call a guest who has none yet: "Your guest". */
  name: string;
  /** Somebody they may bring. Asks for a name once that person is coming. */
  open?: boolean;
}
export interface RsvpMeal {
  id: string;
  label: string;
}
export interface RsvpEvent {
  id: string;
  name: string;
  /** Day and time, ready to read. */
  when: string;
  where?: string;
  note?: string;
  /** Ids of the guests who are asked to this one. Everybody by default. */
  guests?: readonly string[];
  /** One of these each, for whoever comes. */
  meals?: readonly RsvpMeal[];
}

export type RsvpAnswer = "yes" | "no";
/** Everything is by guest id first, then by event id. */
export interface RsvpReply {
  answers: Record<string, Record<string, RsvpAnswer>>;
  meals: Record<string, Record<string, string>>;
  /** Names of the guests who had none. */
  names: Record<string, string>;
  /** What somebody can't eat, or needs. */
  needs: Record<string, string>;
  note: string;
}
export const EMPTY_REPLY: RsvpReply = { answers: {}, meals: {}, names: {}, needs: {}, note: "" };

export const askedTo = (e: RsvpEvent, guests: readonly RsvpGuest[]) => (e.guests ? guests.filter((g) => e.guests!.includes(g.id)) : [...guests]);
export const answerOf = (r: RsvpReply, guest: string, event: string): RsvpAnswer | undefined => r.answers[guest]?.[event];
export const nameOf = (r: RsvpReply, g: RsvpGuest) => (g.open && r.names[g.id]?.trim()) || g.name;
export const comingTo = (r: RsvpReply, e: RsvpEvent, guests: readonly RsvpGuest[]) => askedTo(e, guests).filter((g) => answerOf(r, g.id, e.id) === "yes");
export const comesAtAll = (r: RsvpReply, events: readonly RsvpEvent[], guests: readonly RsvpGuest[], g: RsvpGuest) => events.some((e) => comingTo(r, e, guests).includes(g));

export type RsvpGap = { kind: "answer" | "meal"; guest: string; event: string } | { kind: "name"; guest: string };

/** What is missing, in the order it stands on the page. */
export function gapsIn(r: RsvpReply, events: readonly RsvpEvent[], guests: readonly RsvpGuest[]): RsvpGap[] {
  const out: RsvpGap[] = [];
  for (const e of events)
    for (const g of askedTo(e, guests)) {
      const a = answerOf(r, g.id, e.id);
      if (!a) out.push({ kind: "answer", guest: g.id, event: e.id });
      else if (a === "yes" && e.meals?.length && !e.meals.some((m) => m.id === r.meals[g.id]?.[e.id])) out.push({ kind: "meal", guest: g.id, event: e.id });
    }
  for (const g of guests) if (g.open && comesAtAll(r, events, guests, g) && !r.names[g.id]?.trim()) out.push({ kind: "name", guest: g.id });
  return out;
}

export const withAnswer = (r: RsvpReply, guests: readonly string[], event: string, a: RsvpAnswer): RsvpReply => ({ ...r, answers: { ...r.answers, ...Object.fromEntries(guests.map((g) => [g, { ...r.answers[g], [event]: a }])) } });

/** The reply as it is sent: no plates for people who stay at home, no names or needs of people who come to nothing. */
export function cleanReply(r: RsvpReply, events: readonly RsvpEvent[], guests: readonly RsvpGuest[]): RsvpReply {
  const out: RsvpReply = { answers: {}, meals: {}, names: {}, needs: {}, note: r.note.trim() };
  for (const g of guests) {
    for (const e of events) {
      const a = askedTo(e, guests).includes(g) ? answerOf(r, g.id, e.id) : undefined;
      if (!a) continue;
      (out.answers[g.id] ??= {})[e.id] = a;
      const meal = a === "yes" ? e.meals?.find((m) => m.id === r.meals[g.id]?.[e.id]) : undefined;
      if (meal) (out.meals[g.id] ??= {})[e.id] = meal.id;
    }
    if (!comesAtAll(r, events, guests, g)) continue;
    const [name, need] = [r.names[g.id]?.trim(), r.needs[g.id]?.trim()];
    if (g.open && name) out.names[g.id] = name;
    if (need) out.needs[g.id] = need;
  }
  return out;
}
