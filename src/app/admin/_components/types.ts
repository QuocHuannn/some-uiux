/** Responses of the auth Worker's admin API (auth/src/admin.ts). */

/** One day's count. A type alias (not an interface) so it fits the chart's indexable data rows. */
export type DayCount = {
  day: string;
  count: number;
};

export interface Overview {
  days: number;
  totals: { users: number; newUsers: number; admins: number; banned: number; copies: number; activeUsers: number };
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
