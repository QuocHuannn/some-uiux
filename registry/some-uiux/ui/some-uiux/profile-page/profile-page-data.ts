/** Types and sample data for ProfilePage: a river hydrologist who logs field readings and keeps gauging stations. */

export type ProfileTab = "log" | "stations";

export interface ProfileDetails {
  name: string;
  /** One line under the name, e.g. a role and team. */
  role: string;
  /** Where the person is based. */
  base: string;
  /** Bare host and path, shown as a link (https is added). */
  link: string;
  bio: string;
  /** Short handle without the @. */
  handle: string;
  /** Shown as "Member since …". */
  since: string;
  /** Optional photo; initials are drawn without it. */
  avatarSrc?: string;
}

export interface ProfileStat {
  id: string;
  label: string;
  value: number;
}

export type LogKind = "reading" | "note" | "calibrated" | "flagged" | "followed";

export interface ProfileLogEntry {
  id: string;
  kind: LogKind;
  /** What happened, e.g. "Logged a reading at". */
  text: string;
  /** The thing it happened to, shown in strong text. */
  subject: string;
  /** Optional second line. */
  detail?: string;
  /** Relative time label, e.g. "2h ago". */
  when: string;
  /** Group heading, e.g. "Today". Consecutive entries with the same heading share it. */
  group: string;
}

export interface ProfileStation {
  id: string;
  name: string;
  river: string;
  summary: string;
  /** Who can see it. */
  access: "public" | "team";
  /** Initials of people who share it. */
  crew: string[];
  updated: string;
  followers: number;
  /** Starts followed by the viewer. */
  followed?: boolean;
}

export const SAMPLE_PROFILE: ProfileDetails = {
  name: "Wiremu Castellanos",
  role: "Field hydrologist, Upper Basin monitoring",
  base: "Te Awamutu",
  link: "streamgauge.example/wiremu",
  bio: "I wade into cold rivers so the flood models stay honest. Most weeks I am re-levelling staff gauges, swapping loggers and writing up why a reading jumped overnight.",
  handle: "wiremu.c",
  since: "October 2019",
};

export const SAMPLE_STATS: ProfileStat[] = [
  { id: "readings", label: "Readings", value: 3067 },
  { id: "stations", label: "Stations", value: 9 },
  { id: "watchers", label: "Watchers", value: 163 },
  { id: "notes", label: "Field notes", value: 57 },
];

export const SAMPLE_LOG: ProfileLogEntry[] = [
  { id: "l1", kind: "flagged", text: "Flagged a spike at", subject: "Kaniwhaniwha Bridge", detail: "Stage rose 41 cm in ten minutes with no rain upstream; likely debris on the sensor.", when: "35m ago", group: "Today" },
  { id: "l2", kind: "reading", text: "Logged a manual reading at", subject: "Mangapiko Ford", when: "3h ago", group: "Today" },
  { id: "l3", kind: "calibrated", text: "Re-levelled the staff gauge at", subject: "Ōpārau Weir", detail: "Offset corrected by 6 mm after the survey.", when: "Yesterday", group: "Earlier this week" },
  { id: "l4", kind: "note", text: "Wrote a field note on", subject: "Winter low flows", when: "Mon", group: "Earlier this week" },
  { id: "l5", kind: "followed", text: "Started following", subject: "Waipā Confluence", when: "Mon", group: "Earlier this week" },
  { id: "l6", kind: "reading", text: "Swapped the logger battery at", subject: "Pūniu Gorge", detail: "Download recovered 19 days of 15-minute data.", when: "Nov 28", group: "Last month" },
];

export const SAMPLE_STATIONS: ProfileStation[] = [
  { id: "s1", name: "Kaniwhaniwha Bridge", river: "Kaniwhaniwha Stream", summary: "Pressure transducer under the road bridge; the first station to see a flood coming down from the ranges.", access: "public", crew: ["WC", "AN"], updated: "35m ago", followers: 88, followed: true },
  { id: "s2", name: "Ōpārau Weir", river: "Ōpārau River", summary: "Concrete weir with a staff gauge and radar sensor, rated against twelve current-meter gaugings.", access: "public", crew: ["WC"], updated: "Yesterday", followers: 41 },
  { id: "s3", name: "Pūniu Gorge", river: "Pūniu River", summary: "Remote logger reached on foot; telemetry drops out in heavy cloud, so downloads fill the gaps.", access: "team", crew: ["WC", "HP", "LT"], updated: "Nov 28", followers: 12 },
];
