import { COPY_KINDS, SLUG } from "./events";
import { hashKey } from "./util";

/** The kinds of page a visit can come from (or, for a sign-up, happen on). `direct`: no referrer; `outside`: another site. */
export const HIT_SOURCES = ["home", "start", "kit", "news", "templates", "docs", "other", "direct", "outside"] as const;

/** A style kit as the counters and copy events name it: its registry item. */
const KIT = /^kit-[a-z0-9][a-z0-9-]{0,59}$/;

interface Rule {
  key: RegExp | null;
  detail: readonly string[] | RegExp | null;
}

/** What a browser may count, and what each type carries. `kit_fetch` is counted by this Worker only. */
const RULES = {
  item_view: { key: SLUG, detail: null },
  /** An item's install command, which is free to copy and so has no copy event. */
  item_command: { key: SLUG, detail: null },
  /** A prompt copied without an account: an item's, a kit's (`kit-<id>`), or the one that lets the agent choose a kit (`kits`). */
  item_prompt: { key: SLUG, detail: null },
  kit_view: { key: KIT, detail: HIT_SOURCES },
  start_view: { key: null, detail: HIT_SOURCES },
  /** The first kit a visit opens from the list of kits. */
  start_pick: { key: null, detail: null },
  /** A copy that stopped at the sign-in dialog. */
  gate_shown: { key: SLUG, detail: COPY_KINDS },
  kit_share: { key: KIT, detail: null },
  kit_report: { key: KIT, detail: null },
  /** "I need this": a part a kit lacks (`kit-<id>` and the part), or a kind of site with no kit (`type-<id>`, `kit`). */
  kit_vote: { key: /^(kit|type)-[a-z0-9][a-z0-9-]{0,59}$/, detail: /^[a-z0-9][a-z0-9-]{0,79}$/ },
  sign_up: { key: null, detail: HIT_SOURCES },
} as const satisfies Record<string, Rule>;
export type ClientHitType = keyof typeof RULES;

export interface Hit {
  type: ClientHitType | "kit_fetch";
  key: string;
  detail: string;
}

/** Strict parse of a POST /api/hits body: `{ type, key?, detail? }`, known values only. */
export function parseHit(body: unknown): { ok: true; hit: Hit & { type: ClientHitType } } | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "body must be an object" };
  const b = body as Record<string, unknown>;
  const extra = Object.keys(b).filter((k) => k !== "type" && k !== "key" && k !== "detail");
  if (extra.length) return { ok: false, error: `unknown field: ${extra[0]}` };
  if (typeof b.type !== "string" || !Object.hasOwn(RULES, b.type)) return { ok: false, error: "unknown type" };
  const type = b.type as ClientHitType;
  const rule: Rule = RULES[type];
  const { key, detail } = b;
  if (!allowed(rule.key, key)) return { ok: false, error: `bad key for ${type}` };
  if (!allowed(rule.detail, detail)) return { ok: false, error: `bad detail for ${type}` };
  return { ok: true, hit: { type, key: key ?? "", detail: detail ?? "" } };
}

/** Whether a field holds what its rule asks: nothing (null), one of a list, or a match. */
function allowed(rule: Rule["detail"], value: unknown): value is string | undefined {
  if (rule === null) return value === undefined;
  return typeof value === "string" && (rule instanceof RegExp ? rule.test(value) : rule.includes(value));
}

/** Rows one day may hold, so made-up slugs cannot fill the table. A busy day has about 1,500. */
const MAX_ROWS_PER_DAY = 5000;

/** Adds one to today's total (UTC). */
export async function countHit(db: D1Database, { type, key, detail }: Hit): Promise<void> {
  const day = new Date().toISOString().slice(0, 10);
  const { meta } = await db
    .prepare(`UPDATE "hits" SET "n" = "n" + 1 WHERE "day" = ?1 AND "type" = ?2 AND "key" = ?3 AND "detail" = ?4`)
    .bind(day, type, key, detail)
    .run();
  if (meta.changes) return;
  await db
    .prepare(
      `INSERT INTO "hits" ("day", "type", "key", "detail", "n")
       SELECT ?1, ?2, ?3, ?4, 1 WHERE (SELECT count(*) FROM "hits" WHERE "day" = ?1) < ?5
       ON CONFLICT DO UPDATE SET "n" = "n" + 1`,
    )
    .bind(day, type, key, detail, MAX_ROWS_PER_DAY)
    .run();
}

const CRAWLER = /bot\b|crawl|spider|slurp|headless|facebookexternalhit|preview/i;
/** An assistant or coding agent fetching for a person. Several of them carry "bot" in an address, so they are told apart first. */
const AGENT = /claude-(user|code)|chatgpt-user|perplexity-user|mistralai-user|cursor|codex|copilot|gemini-cli/i;

/** Who asked for a file, as far as the User-Agent says. `tool`: the shadcn CLI, curl, a script. */
export function clientOf(userAgent: string): "agent" | "crawler" | "browser" | "tool" {
  if (AGENT.test(userAgent)) return "agent";
  if (CRAWLER.test(userAgent)) return "crawler";
  return /^mozilla\//i.test(userAgent) ? "browser" : "tool";
}

/**
 * Whether this request may be counted: not one of the site's own release checks (User-Agent "some-uiux-check"), not a
 * browser that asks not to be tracked (Global Privacy Control), and within the limit of its address. The address only
 * goes to the limiter, as a salted hash, and is not stored.
 */
export async function countable(env: Env, request: Request): Promise<boolean> {
  if (request.headers.get("sec-gpc") === "1" || request.headers.get("user-agent")?.includes("some-uiux-check")) return false;
  const key = await hashKey(env.BETTER_AUTH_SECRET, `hit:${request.headers.get("cf-connecting-ip") ?? ""}`);
  return (await env.EVENTS_LIMITER.limit({ key })).success;
}

/**
 * True the first time in a minute that an address asks for a file: the shadcn CLI fetches the same one two or three times
 * for one install. The mark is a salted hash in the cache of the nearest data centre, gone after that minute.
 */
async function firstFetch(env: Env, request: Request): Promise<boolean> {
  const { origin, pathname } = new URL(request.url);
  const mark = `${origin}/api/_fetched/${encodeURIComponent(await hashKey(env.BETTER_AUTH_SECRET, `file:${request.headers.get("cf-connecting-ip") ?? ""}:${pathname}`))}`;
  if (await caches.default.match(mark)) return false;
  await caches.default.put(mark, new Response("1", { headers: { "cache-control": "max-age=60" } }));
  return true;
}

/** The kit and the kind of file behind an address: `install` and `items` (the two commands), `prompt`, `page`, `list`. */
export function kitFile(pathname: string): { key: string; what: string } | null {
  if (pathname === "/kits.json" || pathname === "/kits/md/kits.md") return { key: "kits", what: "list" };
  const item = pathname.match(/^\/r\/(kit-[a-z0-9-]+?)(-items)?\.json$/);
  if (item) return { key: item[1], what: item[2] ? "items" : "install" };
  const md = pathname.match(/^\/kits\/md\/([a-z0-9-]+)(\.prompt)?\.md$/);
  return md ? { key: `kit-${md[1]}`, what: md[2] ? "prompt" : "page" } : null;
}

/**
 * The static files of the style kits (the routes beside /api/* in wrangler.jsonc): the origin's answer, untouched, and
 * one more download counted after it is sent. Counting can never delay or break an install.
 */
export async function serveKitFile(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const res = await fetch(request);
  const file = kitFile(new URL(request.url).pathname);
  if (file && request.method === "GET" && (res.ok || res.status === 304)) {
    const count = async () => {
      if ((await countable(env, request)) && (await firstFetch(env, request))) await countHit(env.DB, { type: "kit_fetch", key: file.key, detail: `${file.what}:${clientOf(request.headers.get("user-agent") ?? "")}` });
    };
    ctx.waitUntil(count().catch((e) => console.error(e)));
  }
  return res;
}
