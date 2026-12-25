import { dateText } from "@/lib/some-uiux/utils";

export type PostStatus = "draft" | "review" | "scheduled" | "published" | "archived";
export type BulkAction = "publish" | "schedule" | "archive";

export interface PostAuthor {
  name: string;
  avatar?: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  status: PostStatus;
  author: PostAuthor;
  tags: string[];
  /** Epoch ms of the last edit. */
  updatedAt: number;
  /** Epoch ms, when the post is scheduled. */
  scheduledAt?: number;
  /** The Editorial desk reads these for the thumbnail, the SEO ring and the numbers. */
  cover?: { src: string; alt?: string };
  /** 0 to 100. */
  seo?: number;
  imagesMissingAlt?: number;
}

export const STATUS_ORDER: PostStatus[] = ["draft", "review", "scheduled", "published", "archived"];

export const STATUS_META: Record<PostStatus, { label: string; tone: "neutral" | "warning" | "info" | "success" }> = {
  draft: { label: "Draft", tone: "neutral" },
  review: { label: "In review", tone: "warning" },
  scheduled: { label: "Scheduled", tone: "info" },
  published: { label: "Published", tone: "success" },
  archived: { label: "Archived", tone: "neutral" },
};

export const ACTION_META: Record<BulkAction, { label: string; past: string; verb: string }> = {
  publish: { label: "Publish", past: "Published", verb: "publish" },
  schedule: { label: "Schedule", past: "Scheduled", verb: "schedule" },
  archive: { label: "Archive", past: "Archived", verb: "archive" },
};

/** Whether a bulk action applies to a post: live and archived posts are skipped by Publish and Schedule, archived ones by Archive. */
export function applies(action: BulkAction, post: Pick<Post, "status">): boolean {
  if (action === "archive") return post.status !== "archived";
  return post.status === "draft" || post.status === "review" || post.status === "scheduled";
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Published 3 posts, skipped 1". */
export function bulkSummary(action: BulkAction, done: number, skipped: number): string {
  if (done === 0) return `Nothing to ${ACTION_META[action].verb}: ${skipped === 1 ? "that post does" : `those ${skipped} posts do`} not apply`;
  return `${ACTION_META[action].past} ${plural(done, "post")}${skipped ? `, skipped ${skipped}` : ""}`;
}

export function age(ts: number, now: number): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.round(d / 30);
  return mo < 12 ? `${mo}mo ago` : `${Math.round(d / 365)}y ago`;
}

const when = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** "Dec 6, 12:58 AM", in UTC so the same post reads the same everywhere. */
export const formatWhen = (ts: number) => dateText(when, ts);
export const formatDay = (ts: number) => day.format(ts);

/** A generated cover: a gradient, a sun and a hill, as a data URI. */
export function coverSvg(from: string, to: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/><circle cx="880" cy="190" r="120" fill="#fff" fill-opacity=".18"/><path d="M0 520 C220 400 380 560 620 470 S980 420 1200 500 V630 H0Z" fill="#000" fill-opacity=".16"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const COVER_PALETTES: [string, string][] = [
  ["#6b5a8e", "#c4a4c9"],
  ["#3f7f66", "#a6b97a"],
  ["#4c5b9a", "#b97a6a"],
  ["#9a4f4c", "#d9a06a"],
  ["#2f6690", "#7fb0c9"],
  ["#5a6b4a", "#b5b88a"],
];

/** The cover of a post that has none: one of the palettes, picked from its id. */
export function fallbackCover(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = COVER_PALETTES[h % COVER_PALETTES.length];
  return coverSvg(a, b);
}

export const coverOf = (post: Pick<Post, "id" | "cover">) => post.cover?.src ?? fallbackCover(post.id);

/** Which columns fit a container of this width. */
export function layoutFor(width: number): { tags: boolean; author: boolean; phone: boolean } {
  return { tags: width >= 900, author: width >= 700, phone: width > 0 && width < 520 };
}
