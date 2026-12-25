/** @registry part-of="template-incident-console" */
/**
 * Data and pure helpers for the Incident Console: a made-up video platform's incidents on one night, a fixed clock so
 * the page renders the same on the server and in the browser, and the status and severity rules. Replace INCIDENTS,
 * SERVICES and ME with yours.
 */

export type Severity = 1 | 2 | 3;
export type IncidentStatus = "investigating" | "mitigated" | "resolved";

export interface TimelineEntry {
  /** ISO time. */
  at: string;
  text: string;
  /** Who did it; left out for automated entries (a monitor firing). */
  by?: string;
}

export interface Incident {
  id: string;
  title: string;
  service: string;
  severity: Severity;
  status: IncidentStatus;
  /** The incident commander, or null while nobody has taken command. */
  commander: string | null;
  /** ISO time it was declared. */
  startedAt: string;
  /** Who or what is affected, in one line. */
  impact: string;
  /** Oldest first. */
  timeline: TimelineEntry[];
}

// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/incident-console/page.tsx @ a934e92.

/** The demo's "now". The page never reads the real clock while rendering; every action moves this one on. */
export const NOW = Date.parse("2026-12-22T03:40:00Z");

/** The person using the console, who takes command and posts updates. */
export const ME = "Kai Moreau";

export const SERVICES = ["playback-edge", "transcode-pool", "upload-api", "ledger", "sign-in", "recs-feed", "push-relay", "captions"] as const;

export const STATUS_ORDER: IncidentStatus[] = ["investigating", "mitigated", "resolved"];
export const STATUS_LABEL: Record<IncidentStatus, string> = { investigating: "Investigating", mitigated: "Mitigated", resolved: "Resolved" };

/** The inspector's main button moves an incident one step on; a resolved one reopens. */
export const NEXT_STATUS: Record<IncidentStatus, IncidentStatus> = { investigating: "mitigated", mitigated: "resolved", resolved: "investigating" };
export const NEXT_LABEL: Record<IncidentStatus, string> = { investigating: "Mark mitigated", mitigated: "Resolve", resolved: "Reopen" };
export const NEXT_NOTE: Record<IncidentStatus, string> = { investigating: "Marked mitigated", mitigated: "Resolved", resolved: "Reopened" };

const at = (hhmm: string, day = 22) => `2026-12-${day}T${hhmm}:00Z`;

export const INCIDENTS: Incident[] = [
  {
    id: "OPS-0412",
    title: "Live streams stall after 40 seconds on smart TVs",
    service: "playback-edge",
    severity: 1,
    status: "investigating",
    commander: "Hana Kowalczyk",
    startedAt: at("02:51"),
    impact: "About 18% of TV sessions in the Nordics rebuffer every minute",
    timeline: [
      { at: at("02:51"), text: "Rebuffer ratio on TV clients crossed 6% for 5 minutes; page sent" },
      { at: at("02:58"), text: "Took command", by: "Hana Kowalczyk" },
      { at: at("03:17"), text: "Segment manifests from two edge nodes list a chunk that 404s. Draining both nodes", by: "Rafael Ortiz" },
    ],
  },
  {
    id: "OPS-0411",
    title: "Uploads over 2 GB fail at the final part",
    service: "upload-api",
    severity: 2,
    status: "investigating",
    commander: null,
    startedAt: at("03:06"),
    impact: "Creators cannot publish long videos; smaller files are fine",
    timeline: [{ at: at("03:06"), text: "Support reports 31 failed large uploads in 20 minutes" }],
  },
  {
    id: "OPS-0410",
    title: "Caption tracks missing on new episodes",
    service: "captions",
    severity: 3,
    status: "investigating",
    commander: "Mei Tanaka",
    startedAt: at("01:12"),
    impact: "Episodes published since midnight show no subtitle menu",
    timeline: [
      { at: at("01:12"), text: "Caption job queue has not drained since 00:05" },
      { at: at("01:30"), text: "Took command", by: "Mei Tanaka" },
    ],
  },
  {
    id: "OPS-0409",
    title: "Transcode backlog after a worker image update",
    service: "transcode-pool",
    severity: 2,
    status: "mitigated",
    commander: "Jonas Berg",
    startedAt: at("23:48", 21),
    impact: "New uploads take up to 50 minutes to become playable",
    timeline: [
      { at: at("23:48", 21), text: "Queue age above 30 minutes" },
      { at: at("00:09"), text: "Took command", by: "Jonas Berg" },
      { at: at("00:41"), text: "Rolled the worker image back; backlog falling by about 900 jobs an hour", by: "Jonas Berg" },
      { at: at("00:42"), text: "Marked mitigated", by: "Jonas Berg" },
    ],
  },
  {
    id: "OPS-0408",
    title: "Duplicate charges on annual renewals",
    service: "ledger",
    severity: 1,
    status: "mitigated",
    commander: "Amara Nwosu",
    startedAt: at("21:20", 21),
    impact: "412 subscribers charged twice; refunds queued",
    timeline: [
      { at: at("21:20", 21), text: "Reconciliation found renewals booked twice" },
      { at: at("21:26", 21), text: "Took command", by: "Amara Nwosu" },
      { at: at("22:05", 21), text: "Paused the renewal runner and started refunds", by: "Amara Nwosu" },
      { at: at("22:06", 21), text: "Marked mitigated", by: "Amara Nwosu" },
    ],
  },
  {
    id: "OPS-0407",
    title: "Home feed shows the same row twice",
    service: "recs-feed",
    severity: 3,
    status: "resolved",
    commander: "Rafael Ortiz",
    startedAt: at("16:02", 21),
    impact: "Cosmetic: a repeated row on web and mobile",
    timeline: [
      { at: at("16:02", 21), text: "Reported by the web team" },
      { at: at("16:40", 21), text: "Fixed a cache key that ignored the user's region", by: "Rafael Ortiz" },
      { at: at("16:41", 21), text: "Resolved", by: "Rafael Ortiz" },
    ],
  },
  {
    id: "OPS-0406",
    title: "Sign-in codes arrive late for one mail provider",
    service: "sign-in",
    severity: 2,
    status: "resolved",
    commander: "Hana Kowalczyk",
    startedAt: at("09:15", 21),
    impact: "Codes took 4 to 9 minutes for about a fifth of addresses",
    timeline: [
      { at: at("09:15", 21), text: "Delivery latency alarm on the code mailer" },
      { at: at("09:33", 21), text: "Moved the affected domain to the backup sending pool", by: "Hana Kowalczyk" },
      { at: at("11:02", 21), text: "Resolved", by: "Hana Kowalczyk" },
    ],
  },
];

/** "03:17", in UTC so server and browser agree. */
export function clockTime(iso: string): string {
  return new Date(iso).toISOString().slice(11, 16);
}

/** "2h 14m", "6m", "just now": how long before `now`. */
export function since(iso: string, now: number): string {
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (min < 1) return "just now";
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return min % 60 ? `${h}h ${min % 60}m` : `${h}h`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

/** Up to two initials, for the commander chip. */
export function initialsOf(name: string): string {
  const w = name.trim().split(/\s+/);
  return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : w[0].slice(0, 2)).toUpperCase();
}

/** The next free id, one above the highest number in use. */
export function nextId(incidents: readonly Incident[]): string {
  const top = incidents.reduce((m, i) => Math.max(m, Number(i.id.replace(/\D/g, "")) || 0), 0);
  return `OPS-${String(top + 1).padStart(4, "0")}`;
}

export interface IncidentQuery {
  text: string;
  status: IncidentStatus | "all";
  severities: readonly Severity[];
  service: string;
}

/** The incidents a query keeps: words match the title, id, service, impact or commander; an empty severity list keeps all. */
export function filterIncidents(incidents: readonly Incident[], q: IncidentQuery): Incident[] {
  const words = q.text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return incidents.filter((i) => {
    if (q.status !== "all" && i.status !== q.status) return false;
    if (q.severities.length && !q.severities.includes(i.severity)) return false;
    if (q.service && i.service !== q.service) return false;
    const hay = `${i.title} ${i.id} ${i.service} ${i.impact} ${i.commander ?? ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
