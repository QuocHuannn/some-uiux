import type { ActivityActor, ActivityEvent, ActivityObject } from "@/components/ui/some-uiux/activity-graph/activity-graph";

/** A fixed clock so the page reads the same on every load: 13 Dec 2026, 10:00 UTC. */
export const NOW = Date.UTC(2026, 11, 13, 10, 0);
const MIN = 60_000;

export const ACTORS: ActivityActor[] = [
  { id: "maya", name: "Maya Okafor", kind: "person" },
  { id: "ana", name: "Ana Ruiz", kind: "person" },
  { id: "jun", name: "Jun Park", kind: "person" },
  { id: "theo", name: "Theo Brandt", kind: "person" },
  { id: "sam", name: "Sam Osei", kind: "person" },
  { id: "ines", name: "Ines Duarte", kind: "person" },
  { id: "fixer", name: "Fixer", kind: "agent" },
  { id: "reviewer", name: "Reviewer", kind: "agent" },
  { id: "triage", name: "Triage", kind: "agent" },
];

export const OBJECTS: ActivityObject[] = [
  { id: "at-124", kind: "issue", short: "AT-124", label: "Checkout button fails on retry", group: "Atlas" },
  { id: "at-139", kind: "issue", short: "AT-139", label: "Search filters flicker on load", group: "Atlas" },
  { id: "at-151", kind: "issue", short: "AT-151", label: "Dark mode toggle loses state", group: "Atlas" },
  { id: "at-118", kind: "issue", short: "AT-118", label: "Avatar upload crops faces", group: "Atlas" },
  { id: "hb-131", kind: "issue", short: "HB-131", label: "Webhook retries time out", group: "Harbor" },
  { id: "hb-136", kind: "issue", short: "HB-136", label: "Rate limiter counts twice", group: "Harbor" },
  { id: "hb-157", kind: "issue", short: "HB-157", label: "Export job stalls at 90%", group: "Harbor" },
  { id: "lg-133", kind: "issue", short: "LG-133", label: "Tax rounding is off by one", group: "Ledger" },
  { id: "lg-148", kind: "spec", short: "LG-148", label: "Refund flow spec", group: "Ledger" },
  { id: "lg-160", kind: "spec", short: "LG-160", label: "Annual plans proration", group: "Ledger" },
  { id: "bc-127", kind: "issue", short: "BC-127", label: "Offline sync drops edits", group: "Beacon" },
  { id: "bc-150", kind: "issue", short: "BC-150", label: "Deep links open the wrong tab", group: "Beacon" },
  { id: "bc-145", kind: "copy", short: "BC-145", label: "Push opt-in copy", group: "Beacon" },
];

const ago = (actorId: string, objectId: string, minutes: number): ActivityEvent => ({ id: `${actorId}-${objectId}-${minutes}`, actorId, objectId, at: NOW - minutes * MIN });

export const EVENTS: ActivityEvent[] = [
  ago("ana", "at-118", 190),
  ago("sam", "lg-160", 130),
  ago("maya", "lg-160", 41),
  ago("ines", "bc-145", 36),
  ago("jun", "hb-157", 31),
  ago("theo", "lg-160", 27),
  ago("maya", "at-151", 22),
  ago("maya", "at-124", 9),
  ago("reviewer", "hb-136", 8),
  ago("theo", "lg-133", 7),
  ago("fixer", "at-124", 6),
  ago("triage", "at-151", 6),
  ago("jun", "hb-131", 5),
  ago("sam", "lg-148", 4),
  ago("fixer", "bc-150", 4),
  ago("maya", "at-124", 3),
  ago("ana", "at-139", 3),
  ago("triage", "lg-148", 3),
  ago("reviewer", "at-139", 2),
  ago("fixer", "at-124", 2),
  ago("ines", "bc-127", 1),
  ago("triage", "bc-127", 1),
];

/** What "Play live" sends, in turn: people and their agents touching the tasks they are on. */
export const LIVE_SCRIPT: [actorId: string, objectId: string][] = [
  ["ana", "at-139"],
  ["triage", "bc-127"],
  ["jun", "hb-131"],
  ["fixer", "at-124"],
  ["sam", "lg-148"],
  ["reviewer", "at-139"],
  ["theo", "lg-133"],
  ["ines", "bc-127"],
  ["maya", "at-124"],
  ["triage", "lg-148"],
];
