/** Responses of the auth Worker's admin API (auth/src/admin.ts). */

import type { CopyKind } from "@/lib/auth/client";
import type { HitSource } from "@/lib/hits";
import { kitPath, START_HREF } from "@/lib/kit-paths";

export type { CopyKind };

/** The ranges the overview and items endpoints accept. */
export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

/** One day's count. A type alias (not an interface) so it fits the chart's indexable data rows. */
export type DayCount = {
  day: string;
  count: number;
};

export interface Overview {
  days: number;
  totals: { users: number; newUsers: number; admins: number; banned: number; copies: number; activeUsers: number; returningUsers: number };
  /** The same counts for the window of equal length just before this one. */
  previous: { newUsers: number; copies: number; activeUsers: number };
  copiesByKind: { kind: string; count: number }[];
  /** Distinct users per event type in the range. */
  funnel: { signedIn: number; copied: number; starShown: number; starClicked: number };
  newUsersPerDay: DayCount[];
  copiesPerDay: DayCount[];
  signInsByProvider: { provider: string; count: number }[];
  usersByProvider: { provider: string; count: number }[];
  topItems: { item: string; count: number; users: number }[];
  starPrompt: { shown: number; clicked: number; conversion: number };
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  banned: boolean;
  banReason: string | null;
  emailVerified: boolean;
  createdAt: string;
  providers: string[];
  copies: number;
  lastSeen: string | null;
}

export type EventType = "sign_in" | "copy_code" | "star_prompt_shown" | "star_prompt_clicked";

export interface AdminEvent {
  id: number;
  type: EventType;
  userId: string | null;
  email: string | null;
  item: string | null;
  kind: string | null;
  provider: string | null;
  createdAt: string;
}

/** GET /items: per-item copies in the range, most copied first. */
export interface ItemsReport {
  days: number;
  totalCopies: number;
  items: ItemStat[];
}

export interface ItemStat {
  item: string;
  copies: number;
  users: number;
  lastCopied: string;
  /** `prompt_anonymous`: prompts copied without an account, which `users` cannot know. */
  kinds: Partial<Record<CopyKind | "prompt_anonymous", number>>;
  /** One count per day, oldest first, `days` long. */
  perDay: number[];
}

/** GET /kits: how the style kits are used, from the anonymous totals and the copy events. */
export interface KitsReport {
  days: number;
  /** The first counted day, or null while nothing has been. */
  since: string | null;
  /** The last day of every `perDay` (today, UTC). */
  until: string;
  start: { views: number; /** Visits that went on to open a kit. */ picks: number; from: Partial<Record<HitSource, number>>; perDay: number[] };
  /** `kits` stands for the prompt that lets the agent choose. */
  kits: KitUsage[];
  /** `taken`: copies, also those that stopped at the sign-in. */
  compare: Record<"kits" | "items", { views: number; taken: number }>;
  signUps: { total: number; from: Partial<Record<HitSource, number>> };
  votes: { /** `<kit or type>:<what>` */ what: string; n: number }[];
}

export interface KitUsage {
  id: string;
  views: number;
  from: Partial<Record<HitSource, number>>;
  prompts: number;
  commands: number;
  people: number;
  stopped: number;
  /** Downloads as `<file>:<who>`, e.g. `install:tool`. */
  fetches: Record<string, number>;
  shares: number;
  reports: number;
  /** Visits, one count per day, oldest first, `days` long. */
  perDay: number[];
}

export interface AdminSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  userAgent: string | null;
  /** Masked by the Worker (a.b.c.x, or the first three IPv6 groups). */
  ip: string | null;
  /** The session this browser is using. */
  current: boolean;
}

/** GET /users/:id. */
export interface UserDetail {
  user: AdminUser & { banExpires: string | null };
  stats: { copies: number; signIns: number; firstSeen: string | null; lastSeen: string | null };
  sessions: AdminSession[];
  topItems: { item: string; count: number }[];
  recent: AdminEvent[];
}

export interface AuditEntry {
  id: number;
  action: string;
  actorId: string | null;
  actorEmail: string | null;
  targetId: string | null;
  targetEmail: string | null;
  detail: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditPage {
  entries: AuditEntry[];
  nextBefore: number | null;
}

/** GET /system: health and configuration, never secrets. */
export interface SystemReport {
  mail: { sentToday: number; cap: number; day: string };
  providers: { social: string[]; magicLink: boolean };
  sessions: { active: number; users: number };
  tables: { users: number; sessions: number; accounts: number; events: number; hits: number; verifications: number; rateLimits: number; audit: number };
  admins: { email: string; configured: boolean; hasAccount: boolean }[];
  config: { siteUrl: string; replyTo: string | null; mailTransport: "smtp" | "cloudflare" | "none"; smtpHost: string | null };
}

export const KIND_LABEL: Record<string, string> = {
  source: "Source",
  example: "Example",
  file: "File",
  prompt: "Agent prompt",
  prompt_anonymous: "Prompt, no account",
  markdown: "Markdown",
  ai_handoff: "AI handoff",
  kit_prompt: "Kit prompt",
  kit_command: "Kit command",
};

/** The page of something copied: an item's, or a style kit's (`kit-<id>`; `kits`: the list of them). */
export function itemHref(item: string): string {
  if (item === "kits") return START_HREF;
  return item.startsWith("kit-") ? kitPath(item.slice(4)) : `/docs/${item}`;
}

export const EVENT_LABEL: Record<EventType, string> = {
  sign_in: "Sign-in",
  copy_code: "Copy",
  star_prompt_shown: "Star prompt shown",
  star_prompt_clicked: "Star prompt clicked",
};

export const PROVIDER_LABEL: Record<string, string> = { github: "GitHub", google: "Google", email: "Email", credential: "Email" };

const dateFmt = new Intl.DateTimeFormat("en", { year: "numeric", month: "short", day: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export function formatDate(iso: string | null): string {
  return iso ? dateFmt.format(new Date(iso)) : "Never";
}

export function formatTime(iso: string): string {
  return timeFmt.format(new Date(iso));
}

export const numberFmt = new Intl.NumberFormat("en");
export const percentFmt = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
