import type { Post, PostStatus } from "./content-table-utils";

/** What the AI already drafted for a post, shown on its card in the AI row. */
export interface PostAi {
  /** A suggested alt text. */
  altText?: string;
  /** A proposed title for a post with a weak SEO score. */
  title?: string;
  /** Where a stale draft stopped. */
  stoppedAt?: string;
}

export interface DeskPost extends Post {
  ai?: PostAi;
}

export interface DeskStats {
  published: number;
  staleDrafts: number;
  seo: number;
  missingAlt: number;
}

export type FixKind = "seo" | "alt" | "stale";

export interface FixItem {
  id: string;
  kind: FixKind;
  postId: string;
  postTitle: string;
  /** "1 image without alt text", "SEO score 38", "Untouched for 9 days". */
  detail: string;
  /** The label of what the AI drafted: "Suggested alt text", "Proposed title", "Where it stopped". */
  proposalLabel?: string;
  proposal?: string;
}

export const DAY = 86_400_000;
export const WEEK = 7 * DAY;
/** A post with an SEO score under this gets a card. */
export const WEAK_SEO = 50;

const open = (p: Post) => p.status !== "archived";

export function deskStats(posts: DeskPost[], now: number): DeskStats {
  const openPosts = posts.filter(open);
  const withSeo = openPosts.filter((p) => p.seo !== undefined);
  return {
    published: posts.filter((p) => p.status === "published" && now - p.updatedAt <= WEEK).length,
    staleDrafts: posts.filter((p) => p.status === "draft" && now - p.updatedAt > WEEK).length,
    seo: withSeo.length ? Math.round(withSeo.reduce((n, p) => n + (p.seo ?? 0), 0) / withSeo.length) : 0,
    missingAlt: posts.reduce((n, p) => n + (p.imagesMissingAlt ?? 0), 0),
  };
}

export const STAT_META: { key: keyof DeskStats; label: string; hint: string; goodWhen: "up" | "down" }[] = [
  { key: "published", label: "Published this week", hint: "posts that went live", goodWhen: "up" },
  { key: "staleDrafts", label: "Drafts over a week old", hint: "waiting for an edit", goodWhen: "down" },
  { key: "seo", label: "Average SEO score", hint: "across the open posts", goodWhen: "up" },
  { key: "missingAlt", label: "Images without alt text", hint: "readers who cannot see them miss out", goodWhen: "down" },
];

/** The things that need the writer, in the order they are shown: alt text, weak SEO, stale drafts. */
export function deskItems(posts: DeskPost[], now: number): FixItem[] {
  const items: FixItem[] = [];
  for (const p of posts) {
    if (!open(p) || !p.imagesMissingAlt) continue;
    items.push({
      id: `alt:${p.id}`,
      kind: "alt",
      postId: p.id,
      postTitle: p.title,
      detail: `${p.imagesMissingAlt} ${p.imagesMissingAlt === 1 ? "image" : "images"} without alt text`,
      proposalLabel: p.ai?.altText ? "Suggested alt text" : undefined,
      proposal: p.ai?.altText,
    });
  }
  for (const p of posts) {
    if (!open(p) || p.status === "published" || p.seo === undefined || p.seo >= WEAK_SEO) continue;
    items.push({ id: `seo:${p.id}`, kind: "seo", postId: p.id, postTitle: p.title, detail: `SEO score ${p.seo}`, proposalLabel: p.ai?.title ? "Proposed title" : undefined, proposal: p.ai?.title });
  }
  for (const p of posts) {
    if (p.status !== "draft" || now - p.updatedAt <= WEEK) continue;
    const days = Math.floor((now - p.updatedAt) / DAY);
    items.push({ id: `stale:${p.id}`, kind: "stale", postId: p.id, postTitle: p.title, detail: `Untouched for ${days} days`, proposalLabel: p.ai?.stoppedAt ? "Where it stopped" : undefined, proposal: p.ai?.stoppedAt });
  }
  return items;
}

/** "+1", "-2" or "" when nothing changed. */
export const deltaText = (now: number, before: number) => (now === before ? "" : `${now > before ? "+" : "-"}${Math.abs(now - before)}`);

export interface PostPatch {
  status?: PostStatus;
  scheduledAt?: number | null;
}

/** Applies a patch to a post: leaving Scheduled drops its time. */
export function patchPost<T extends Post>(post: T, patch: PostPatch): T {
  const next: T = { ...post };
  if (patch.status) next.status = patch.status;
  if (patch.scheduledAt !== undefined) {
    if (patch.scheduledAt === null) delete next.scheduledAt;
    else next.scheduledAt = patch.scheduledAt;
  }
  if (patch.status && patch.status !== "scheduled" && patch.scheduledAt === undefined) delete next.scheduledAt;
  return next;
}

const DAY_MS = DAY;

/** Moves a timestamp to another day, keeping its time of day (UTC). */
export function moveToDay(ts: number, dayStart: number): number {
  return dayStart + (((ts % DAY_MS) + DAY_MS) % DAY_MS);
}

/** The 6 weeks (Monday first) of the month holding `ts`, as UTC day starts. */
export function monthGrid(ts: number): { month: number; days: number[] } {
  const d = new Date(ts);
  const first = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const start = first - offset * DAY;
  return { month: d.getUTCMonth(), days: Array.from({ length: 42 }, (_, i) => start + i * DAY) };
}

const time12 = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
/** "11:09 AM", in UTC. */
export const clock12 = (ts: number) => time12.format(ts);
