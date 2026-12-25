/** Pure helpers of the AI CMS template: SEO checks, word diff, Markdown, relative times. No React. */

export type PostStatus = "draft" | "review" | "scheduled" | "published" | "archived";

export interface Post {
  id: string;
  title: string;
  slug: string;
  status: PostStatus;
  author: string;
  tags: string[];
  /** Last edit, epoch ms. */
  updatedAt: number;
  /** Publish time (scheduled or published), epoch ms. */
  publishAt?: number;
  description?: string;
  /** Markdown. Pictures are `![alt](media:<asset id>)`. */
  body: string;
  /** Asset id of the cover. */
  coverId?: string;
  /** A title the assistant proposes, shown in "AI needs you" until applied or dismissed. */
  suggestedTitle?: string;
  /** A description the assistant proposes. */
  suggestedDescription?: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  /** "430 KB" */
  size: string;
  alt?: string;
  /** Alt text the assistant already wrote and waits for you to apply. */
  suggestedAlt?: string;
  /** The generated picture: two colours of a gradient and a motif. */
  art?: { from: string; to: string; motif?: "hills" | "circle" | "bars" | "grid" };
  /** A real picture instead of the generated one. */
  src?: string;
}

export interface Revision {
  id: string;
  at: number;
  by: string;
  label: string;
  title: string;
  body: string;
}

export interface SeoCheck {
  id: "title" | "description" | "slug" | "headings" | "alt" | "links";
  label: string;
  ok: boolean;
  warn?: boolean;
  detail: string;
  hint: string;
}

export const STATUS_LABEL: Record<PostStatus, string> = {
  draft: "Draft",
  review: "In review",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

export const mediaIds = (body: string): string[] => [...body.matchAll(/!\[[^\]]*\]\(media:([\w-]+)\)/g)].map((m) => m[1]);

/** Asset ids of a post (cover first, then pictures in the body), once each. */
export function postMedia(post: Pick<Post, "body" | "coverId">): string[] {
  return [...new Set([...(post.coverId ? [post.coverId] : []), ...mediaIds(post.body)])];
}

export function wordCount(body: string): number {
  return body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/[#>*_`[\]()-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export function seoChecks(post: Pick<Post, "title" | "slug" | "description" | "body" | "coverId">, assets: MediaAsset[]): SeoCheck[] {
  const t = post.title.trim().length;
  const d = (post.description ?? "").trim().length;
  const headings = (post.body.match(/^##\s+\S/gm) ?? []).length;
  const ids = postMedia(post);
  const missing = ids.filter((id) => !assets.find((a) => a.id === id)?.alt).length;
  const links = (post.body.match(/(?<!!)\[[^\]]+\]\([^)]+\)/g) ?? []).length;
  const slugOk = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug) && post.slug.length <= 60;
  return [
    { id: "title", label: "Title length", ok: t >= 30 && t <= 60, warn: t >= 20 && t < 30, detail: `${t} characters, aim for 30 to 60`, hint: "Say what the post gives the reader. Short titles waste the space in a search result." },
    { id: "description", label: "Meta description", ok: d >= 70 && d <= 160, detail: d ? `${d} characters, aim for 70 to 160` : "No description", hint: "Write one or two sentences that tell a searcher what they will learn." },
    { id: "slug", label: "URL slug", ok: slugOk, warn: !slugOk, detail: `/${post.slug || "(empty)"}`, hint: "Use lowercase words joined by hyphens, under 60 characters." },
    { id: "headings", label: "Headings", ok: headings >= 2, detail: headings ? `${headings} section heading${headings === 1 ? "" : "s"}` : "No section headings", hint: "Break the post into sections with second-level headings, at least two." },
    { id: "alt", label: "Image alt text", ok: missing === 0, detail: ids.length ? (missing ? `${missing} of ${ids.length} missing alt text` : `${ids.length} of ${ids.length} described`) : "No images", hint: "Describe each image in a short sentence for people who cannot see it." },
    { id: "links", label: "Links", ok: links >= 2, warn: links === 1, detail: links ? `${links} link${links === 1 ? "" : "s"}` : "No links", hint: "Link to at least one related post on your site and one source you cite." },
  ];
}

/** Points per check (sum 100); a warning earns half. */
const WEIGHT: Record<SeoCheck["id"], number> = { title: 20, description: 20, slug: 12, headings: 16, alt: 16, links: 16 };

export function seoScore(checks: SeoCheck[]): number {
  return Math.round(checks.reduce((s, c) => s + (c.ok ? WEIGHT[c.id] : c.warn ? WEIGHT[c.id] / 2 : 0), 0));
}

export const scoreLabel = (s: number) => (s >= 80 ? "Good" : s >= 50 ? "Fair" : "Needs work");

export type DiffPart = { op: "same" | "add" | "del"; text: string };

/** Word-level diff (LCS over words and the spaces between them). */
export function wordDiff(a: string, b: string): DiffPart[] {
  const A = a.split(/(\s+)/).filter(Boolean);
  const B = b.split(/(\s+)/).filter(Boolean);
  const n = A.length;
  const m = B.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: DiffPart[] = [];
  const push = (op: DiffPart["op"], text: string) => {
    const last = out[out.length - 1];
    if (last && last.op === op) last.text += text;
    else out.push({ op, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      push("same", A[i++]);
      j++;
    } else if (L[i + 1][j] >= L[i][j + 1]) push("del", A[i++]);
    else push("add", B[j++]);
  }
  while (i < n) push("del", A[i++]);
  while (j < m) push("add", B[j++]);
  return out;
}

/** "+3 words, -2 words" */
export function diffSummary(parts: DiffPart[]): string {
  const count = (op: DiffPart["op"]) => parts.filter((p) => p.op === op).reduce((s, p) => s + p.text.split(/\s+/).filter(Boolean).length, 0);
  const add = count("add");
  const del = count("del");
  if (!add && !del) return "No changes";
  return [add && `+${add} word${add === 1 ? "" : "s"}`, del && `-${del} word${del === 1 ? "" : "s"}`].filter(Boolean).join(", ");
}

const MIN = 60_000;
export function ago(at: number, now: number): string {
  const d = Math.max(0, now - at);
  if (d < MIN) return "just now";
  if (d < 60 * MIN) return `${Math.round(d / MIN)}m ago`;
  if (d < 24 * 60 * MIN) return `${Math.round(d / (60 * MIN))}h ago`;
  return `${Math.round(d / (24 * 60 * MIN))}d ago`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Dec 6, 9:30 AM" in UTC, so the server and the client agree. */
export function shortDate(at: number): string {
  const d = new Date(at);
  const h = d.getUTCHours();
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "HH:MM" UTC. */
export const clock = (at: number) => new Date(at).toISOString().slice(11, 16);

/** `<input type="datetime-local">` value in UTC, and back. */
export const toLocalInput = (at: number) => new Date(at).toISOString().slice(0, 16);
export const fromLocalInput = (v: string) => Date.parse(`${v}:00Z`);

export function applyBulk(posts: Post[], ids: string[], action: "publish" | "schedule" | "archive", now: number): Post[] {
  const set = new Set(ids);
  return posts.map((p) => {
    if (!set.has(p.id)) return p;
    if (action === "publish") return { ...p, status: "published", publishAt: now, updatedAt: now };
    if (action === "schedule") return { ...p, status: "scheduled", publishAt: p.publishAt && p.publishAt > now ? p.publishAt : now + 24 * 60 * MIN, updatedAt: now };
    return { ...p, status: "archived", updatedAt: now };
  });
}
