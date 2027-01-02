import { Hono } from "hono";
import { adminEmails, socialProviders, trustedOrigins } from "./auth";
import { auditStatement } from "./audit";
import type { AppEnv } from "./index";
import { dailyMailCap, publicEmail, smtpConfigured } from "./mail";
import { csvCell, maskIp } from "./util";

const DAY_MS = 86_400_000;
/** Style kits share the copy events with the items; these tell them apart. */
const IS_KIT = (column: string) => `(${column} = 'kits' OR ${column} LIKE 'kit-%')`;
const EVENT_TYPES = ["sign_in", "copy_code", "star_prompt_shown", "star_prompt_clicked"];

/** Last-seen time in ms: the later of the newest session refresh (ISO text) and the newest event (ms). */
const LAST_SEEN_SQL = `max(
  coalesce((SELECT CAST((julianday(max(s."updatedAt")) - 2440587.5) * 86400000 AS INTEGER) FROM "session" s WHERE s."userId" = u."id"), 0),
  coalesce((SELECT max(e."createdAt") FROM "events" e WHERE e."userId" = u."id"), 0)
)`;
const USER_COLUMNS = `u."id", u."name", u."email", u."image", u."role", u."banned", u."banReason", u."emailVerified", u."createdAt",
  (SELECT group_concat(DISTINCT a."providerId") FROM "account" a WHERE a."userId" = u."id") AS "providers",
  (SELECT count(*) FROM "events" e WHERE e."userId" = u."id" AND e."type" = 'copy_code') AS "copies",
  ${LAST_SEEN_SQL} AS "lastSeen"`;
const SORTS: Record<string, string> = {
  created: `u."createdAt"`,
  lastSeen: `"lastSeen"`,
  copies: `"copies"`,
  email: `u."email" COLLATE NOCASE`,
  name: `u."name" COLLATE NOCASE`,
};

interface UserRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string | null;
  banned: number | null;
  banReason: string | null;
  emailVerified: number;
  createdAt: string;
  providers: string | null;
  copies: number;
  lastSeen: number;
}

function shapeUser(r: UserRow) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    image: r.image,
    role: r.role ?? "user",
    banned: !!r.banned,
    banReason: r.banReason,
    emailVerified: !!r.emailVerified,
    createdAt: r.createdAt,
    // Magic-link users have no linked account row: their only provider is the email itself.
    providers: r.providers ? r.providers.split(",") : ["email"],
    copies: r.copies,
    lastSeen: r.lastSeen ? new Date(r.lastSeen).toISOString() : null,
  };
}

/** The last `days` calendar days (UTC) ending today, oldest first, as YYYY-MM-DD. */
function dayRange(days: number): string[] {
  const today = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
  return Array.from({ length: days }, (_, i) => new Date(today - (days - 1 - i) * DAY_MS).toISOString().slice(0, 10));
}

function fill(days: string[], rows: { day: string; count: number }[]) {
  const by = new Map(rows.map((r) => [r.day, r.count]));
  return days.map((day) => ({ day, count: by.get(day) ?? 0 }));
}

/** The `days` query: 7, 30 or 90; anything else is 30. */
function rangeDays(value: string | undefined): number {
  const n = Number(value);
  return n === 7 || n === 90 ? n : 30;
}

/** A stored date (ISO text or epoch ms) as ISO, or null. */
function toIso(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  const d = new Date(typeof value === "number" ? value : String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function clampInt(value: string | undefined, fallback: number, min: number, max: number): number {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export const adminRoutes = new Hono<AppEnv>();

// Every admin route: signed in, not banned (resolved upstream), and holding the admin role.
adminRoutes.use("*", async (c, next) => {
  const user = c.get("user");
  if (!user) return c.json({ error: "unauthorized" }, 401);
  const roles = (user.role ?? "").split(",").map((r) => r.trim());
  if (!roles.includes("admin")) return c.json({ error: "forbidden" }, 403);
  return next();
});

adminRoutes.get("/overview", async (c) => {
  const span = rangeDays(c.req.query("days"));
  const days = dayRange(span);
  const sinceIso = `${days[0]}T00:00:00.000Z`;
  const sinceMs = Date.parse(sinceIso);
  // The preceding window of the same length, for the deltas.
  const prevMs = sinceMs - span * DAY_MS;
  const prevIso = new Date(prevMs).toISOString();
  const db = c.env.DB;
  const [totals, newUsers, copies, providers, topItems, kinds, providerUsers] = await db.batch([
    db.prepare(
      `SELECT (SELECT count(*) FROM "user") AS users,
              (SELECT count(*) FROM "user" WHERE "createdAt" >= ?1) AS newUsers,
              (SELECT count(*) FROM "user" WHERE "role" LIKE '%admin%') AS admins,
              (SELECT count(*) FROM "user" WHERE "banned" = 1) AS banned,
              (SELECT count(*) FROM "events" WHERE "type" = 'copy_code' AND "createdAt" >= ?2) AS copies,
              (SELECT count(DISTINCT "userId") FROM "events" WHERE "createdAt" >= ?2) AS activeUsers,
              (SELECT count(DISTINCT e."userId") FROM "events" e JOIN "user" u ON u."id" = e."userId"
                WHERE e."createdAt" >= ?2 AND u."createdAt" < ?1) AS returningUsers,
              (SELECT count(*) FROM "user" WHERE "createdAt" >= ?3 AND "createdAt" < ?1) AS prevNewUsers,
              (SELECT count(*) FROM "events" WHERE "type" = 'copy_code' AND "createdAt" >= ?4 AND "createdAt" < ?2) AS prevCopies,
              (SELECT count(DISTINCT "userId") FROM "events" WHERE "createdAt" >= ?4 AND "createdAt" < ?2) AS prevActiveUsers,
              (SELECT count(DISTINCT "userId") FROM "events" WHERE "type" = 'sign_in' AND "createdAt" >= ?2) AS fSignedIn,
              (SELECT count(DISTINCT "userId") FROM "events" WHERE "type" = 'copy_code' AND "createdAt" >= ?2) AS fCopied,
              (SELECT count(DISTINCT "userId") FROM "events" WHERE "type" = 'star_prompt_shown' AND "createdAt" >= ?2) AS fStarShown,
              (SELECT count(DISTINCT "userId") FROM "events" WHERE "type" = 'star_prompt_clicked' AND "createdAt" >= ?2) AS fStarClicked,
              (SELECT count(*) FROM "events" WHERE "type" = 'star_prompt_shown' AND "createdAt" >= ?2) AS starShown,
              (SELECT count(*) FROM "events" WHERE "type" = 'star_prompt_clicked' AND "createdAt" >= ?2) AS starClicked`,
    ).bind(sinceIso, sinceMs, prevIso, prevMs),
    db.prepare(`SELECT substr("createdAt", 1, 10) AS day, count(*) AS count FROM "user" WHERE "createdAt" >= ?1 GROUP BY day`).bind(sinceIso),
    db.prepare(
      `SELECT date("createdAt" / 1000, 'unixepoch') AS day, count(*) AS count FROM "events"
       WHERE "type" = 'copy_code' AND "createdAt" >= ?1 GROUP BY day`,
    ).bind(sinceMs),
    db.prepare(
      `SELECT coalesce("provider", 'unknown') AS provider, count(*) AS count FROM "events"
       WHERE "type" = 'sign_in' AND "createdAt" >= ?1 GROUP BY provider ORDER BY count DESC`,
    ).bind(sinceMs),
    db.prepare(
      `SELECT "item", count(*) AS count, count(DISTINCT "userId") AS users FROM "events"
       WHERE "type" = 'copy_code' AND "createdAt" >= ?1 GROUP BY "item" ORDER BY count DESC LIMIT 10`,
    ).bind(sinceMs),
    db.prepare(
      `SELECT coalesce("kind", 'unknown') AS kind, count(*) AS count FROM "events"
       WHERE "type" = 'copy_code' AND "createdAt" >= ?1 GROUP BY 1 ORDER BY count DESC, kind`,
    ).bind(sinceMs),
    db.prepare(`SELECT "providerId" AS provider, count(DISTINCT "userId") AS count FROM "account" GROUP BY "providerId"`),
  ]);
  const t = totals.results[0] as Record<string, number>;
  return c.json({
    days: span,
    totals: {
      users: t.users,
      newUsers: t.newUsers,
      admins: t.admins,
      banned: t.banned,
      copies: t.copies,
      activeUsers: t.activeUsers,
      returningUsers: t.returningUsers,
    },
    previous: { newUsers: t.prevNewUsers, copies: t.prevCopies, activeUsers: t.prevActiveUsers },
    copiesByKind: kinds.results,
    funnel: { signedIn: t.fSignedIn, copied: t.fCopied, starShown: t.fStarShown, starClicked: t.fStarClicked },
    newUsersPerDay: fill(days, newUsers.results as { day: string; count: number }[]),
    copiesPerDay: fill(days, copies.results as { day: string; count: number }[]),
    signInsByProvider: providers.results,
    usersByProvider: providerUsers.results,
    topItems: topItems.results,
    starPrompt: { shown: t.starShown, clicked: t.starClicked, conversion: t.starShown ? t.starClicked / t.starShown : 0 },
  });
});

interface HitRow {
  day: string;
  type: string;
  key: string;
  detail: string;
  n: number;
}

/** One kit's totals for a range. */
interface KitUsage {
  id: string;
  views: number;
  from: Record<string, number>;
  prompts: number;
  commands: number;
  people: number;
  stopped: number;
  /** Downloads as `<file>:<who>`, e.g. `install:tool`. */
  fetches: Record<string, number>;
  shares: number;
  reports: number;
  perDay: number[];
}

/**
 * How the style kits are used, from the anonymous totals (src/hits.ts) and the copy events: visits and where they came
 * from, copies with and without an account and the ones that stopped at the sign-in, downloads by tools and agents, and the same rate for single
 * items to compare with. The site does not count its admins' visits, so their copies are left out too. Everything
 * starts on the first counted day (`since`): copies are older than visits.
 */
adminRoutes.get("/kits", async (c) => {
  const span = rangeDays(c.req.query("days"));
  const days = dayRange(span);
  const db = c.env.DB;
  const first = await db.prepare(`SELECT min("day") AS day FROM "hits"`).first<{ day: string | null }>();
  const since = first?.day ?? null;
  const from = since && since > days[0] ? since : days[0];
  const fromIso = `${from}T00:00:00.000Z`;
  const copied = `"type" = 'copy_code' AND "createdAt" >= ?1 AND "userId" NOT IN (SELECT "id" FROM "user" WHERE "role" LIKE '%admin%')`;
  const [hits, items, copies, people, itemCopies, newUsers] = await db.batch([
    db.prepare(`SELECT "day", "type", "key", "detail", "n" FROM "hits" WHERE "day" >= ?1 AND "type" <> 'item_view' AND ("type" NOT IN ('gate_shown', 'item_command', 'item_prompt') OR ${IS_KIT(`"key"`)})`).bind(from),
    db.prepare(
      `SELECT coalesce(sum(CASE WHEN "type" = 'item_view' THEN "n" END), 0) AS views, coalesce(sum(CASE WHEN "type" <> 'item_view' AND NOT ${IS_KIT(`"key"`)} THEN "n" END), 0) AS taken
       FROM "hits" WHERE "day" >= ?1 AND "type" IN ('item_view', 'item_command', 'item_prompt', 'gate_shown')`,
    ).bind(from),
    db.prepare(`SELECT "item", "kind", count(*) AS n FROM "events" WHERE ${copied} AND ${IS_KIT(`"item"`)} GROUP BY "item", "kind"`).bind(Date.parse(fromIso)),
    db.prepare(`SELECT "item", count(DISTINCT "userId") AS n FROM "events" WHERE ${copied} AND ${IS_KIT(`"item"`)} GROUP BY "item"`).bind(Date.parse(fromIso)),
    db.prepare(`SELECT count(*) AS n FROM "events" WHERE ${copied} AND NOT ${IS_KIT(`"item"`)}`).bind(Date.parse(fromIso)),
    db.prepare(`SELECT count(*) AS n FROM "user" WHERE "createdAt" >= ?1 AND coalesce("role", '') NOT LIKE '%admin%'`).bind(fromIso),
  ]);

  const dayIndex = new Map(days.map((d, i) => [d, i]));
  const add = (into: Record<string, number>, name: string, n: number) => (into[name] = (into[name] ?? 0) + n);
  const kits = new Map<string, KitUsage>();
  const kit = (id: string) => {
    let k = kits.get(id);
    if (!k) {
      k = { id, views: 0, from: {}, prompts: 0, commands: 0, people: 0, stopped: 0, fetches: {}, shares: 0, reports: 0, perDay: new Array<number>(span).fill(0) };
      kits.set(id, k);
    }
    return k;
  };
  const start = { views: 0, picks: 0, from: {} as Record<string, number>, perDay: new Array<number>(span).fill(0) };
  const votes: Record<string, number> = {};
  const signUps: Record<string, number> = {};
  for (const h of hits.results as unknown as HitRow[]) {
    const i = dayIndex.get(h.day);
    if (h.type === "start_view") {
      start.views += h.n;
      add(start.from, h.detail, h.n);
      if (i !== undefined) start.perDay[i] += h.n;
    } else if (h.type === "start_pick") start.picks += h.n;
    else if (h.type === "sign_up") add(signUps, h.detail, h.n);
    else if (h.type === "kit_vote") add(votes, `${h.key}:${h.detail}`, h.n);
    else {
      const k = kit(h.key);
      if (h.type === "kit_view") {
        k.views += h.n;
        add(k.from, h.detail, h.n);
        if (i !== undefined) k.perDay[i] += h.n;
      } else if (h.type === "gate_shown") k.stopped += h.n;
      else if (h.type === "item_prompt") k.prompts += h.n;
      else if (h.type === "item_command") k.commands += h.n;
      else if (h.type === "kit_fetch") add(k.fetches, h.detail, h.n);
      else if (h.type === "kit_share") k.shares += h.n;
      else if (h.type === "kit_report") k.reports += h.n;
    }
  }
  for (const r of copies.results as { item: string; kind: string; n: number }[]) kit(r.item)[r.kind === "kit_command" ? "commands" : "prompts"] += r.n;
  for (const r of people.results as { item: string; n: number }[]) kit(r.item).people = r.n;
  const list = [...kits.values()].sort((a, b) => b.views - a.views || a.id.localeCompare(b.id));
  const item = items.results[0] as { views: number; taken: number };
  // "kits", the prompt that lets an agent choose, is taken on the list page and has no page of its own to be opened.
  const own = list.filter((k) => k.id !== "kits");
  return c.json({
    days: span,
    since,
    /** The last day of every `perDay` (today, UTC). */
    until: days[span - 1],
    start,
    kits: list,
    compare: {
      kits: { views: own.reduce((n, k) => n + k.views, 0), taken: own.reduce((n, k) => n + k.prompts + k.commands + k.stopped, 0) },
      items: { views: item.views, taken: item.taken + (itemCopies.results[0] as { n: number }).n },
    },
    signUps: { total: (newUsers.results[0] as { n: number }).n, from: signUps },
    /** "I need this" by `<kit or type>:<what>`, most wanted first. */
    votes: Object.entries(votes)
      .map(([what, n]) => ({ what, n }))
      .sort((a, b) => b.n - a.n || a.what.localeCompare(b.what)),
  });
});

/**
 * Per-item copy analytics for the range: every copied item, most copied first, with a per-day series. Prompts copied without
 * an account are in `copies` too, as the kind `prompt_anonymous`; `users` only knows people who signed in. Kits have their own.
 */
adminRoutes.get("/items", async (c) => {
  const span = rangeDays(c.req.query("days"));
  const days = dayRange(span);
  const sinceMs = Date.parse(`${days[0]}T00:00:00.000Z`);
  const db = c.env.DB;
  const [items, kinds, perDay, prompts] = await db.batch([
    db.prepare(
      `SELECT "item", count(*) AS copies, count(DISTINCT "userId") AS users, max("createdAt") AS lastCopied FROM "events"
       WHERE "type" = 'copy_code' AND "item" IS NOT NULL AND NOT ${IS_KIT(`"item"`)} AND "createdAt" >= ?1 GROUP BY "item" ORDER BY copies DESC, "item"`,
    ).bind(sinceMs),
    db.prepare(
      `SELECT "item", "kind", count(*) AS count FROM "events"
       WHERE "type" = 'copy_code' AND "item" IS NOT NULL AND "kind" IS NOT NULL AND "createdAt" >= ?1 GROUP BY "item", "kind"`,
    ).bind(sinceMs),
    db.prepare(
      `SELECT "item", date("createdAt" / 1000, 'unixepoch') AS day, count(*) AS count FROM "events"
       WHERE "type" = 'copy_code' AND "item" IS NOT NULL AND "createdAt" >= ?1 GROUP BY "item", day`,
    ).bind(sinceMs),
    db.prepare(`SELECT "key" AS item, "day", "n" AS count FROM "hits" WHERE "type" = 'item_prompt' AND "day" >= ?1 AND NOT ${IS_KIT(`"key"`)}`).bind(days[0]),
  ]);
  const dayIndex = new Map(days.map((d, i) => [d, i]));
  const shaped = new Map(
    (items.results as { item: string; copies: number; users: number; lastCopied: number }[]).map((r) => [
      r.item,
      {
        item: r.item,
        copies: r.copies,
        users: r.users,
        lastCopied: new Date(r.lastCopied).toISOString(),
        kinds: {} as Record<string, number>,
        perDay: new Array<number>(span).fill(0),
      },
    ]),
  );
  for (const k of kinds.results as { item: string; kind: string; count: number }[]) {
    const it = shaped.get(k.item);
    if (it) it.kinds[k.kind] = k.count;
  }
  for (const d of perDay.results as { item: string; day: string; count: number }[]) {
    const it = shaped.get(d.item);
    const i = dayIndex.get(d.day);
    if (it && i !== undefined) it.perDay[i] = d.count;
  }
  for (const p of prompts.results as { item: string; day: string; count: number }[]) {
    // A daily total knows its day only.
    const at = `${p.day}T00:00:00.000Z`;
    const it = shaped.get(p.item) ?? { item: p.item, copies: 0, users: 0, lastCopied: at, kinds: {}, perDay: new Array<number>(span).fill(0) };
    shaped.set(p.item, it);
    it.copies += p.count;
    it.kinds.prompt_anonymous = (it.kinds.prompt_anonymous ?? 0) + p.count;
    if (at > it.lastCopied) it.lastCopied = at;
    const i = dayIndex.get(p.day);
    if (i !== undefined) it.perDay[i] += p.count;
  }
  const list = [...shaped.values()].sort((a, b) => b.copies - a.copies || a.item.localeCompare(b.item));
  return c.json({ days: span, totalCopies: list.reduce((sum, it) => sum + it.copies, 0), items: list });
});

adminRoutes.get("/users", async (c) => {
  const q = (c.req.query("q") ?? "").trim().slice(0, 100);
  const sort = SORTS[c.req.query("sort") ?? "created"] ?? SORTS.created;
  const dir = c.req.query("dir") === "asc" ? "ASC" : "DESC";
  const limit = clampInt(c.req.query("limit"), 50, 1, 1000);
  const offset = clampInt(c.req.query("offset"), 0, 0, 1_000_000);
  const like = q ? `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%` : "";
  const where = `WHERE (?1 = '' OR u."email" LIKE ?1 ESCAPE '\\' OR u."name" LIKE ?1 ESCAPE '\\')`;
  const [rows, count] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT ${USER_COLUMNS} FROM "user" u ${where} ORDER BY ${sort} ${dir}, u."id" LIMIT ?2 OFFSET ?3`).bind(like, limit, offset),
    c.env.DB.prepare(`SELECT count(*) AS total FROM "user" u ${where}`).bind(like),
  ]);
  return c.json({ total: (count.results[0] as { total: number }).total, users: (rows.results as unknown as UserRow[]).map(shapeUser) });
});

interface EventRow {
  id: number;
  type: string;
  userId: string | null;
  email: string | null;
  item: string | null;
  kind: string | null;
  provider: string | null;
  createdAt: number;
}

function eventQuery(type: string | undefined, userId: string | undefined, before: number, limit: number) {
  const t = type && EVENT_TYPES.includes(type) ? type : "";
  return {
    sql: `SELECT e."id", e."type", e."userId", u."email", e."item", e."kind", e."provider", e."createdAt"
          FROM "events" e LEFT JOIN "user" u ON u."id" = e."userId"
          WHERE (?1 = '' OR e."type" = ?1) AND (?2 = '' OR e."userId" = ?2) AND e."id" < ?3
          ORDER BY e."id" DESC LIMIT ?4`,
    params: [t, userId ?? "", before, limit],
  };
}

const shapeEvent = (e: EventRow) => ({ ...e, createdAt: new Date(e.createdAt).toISOString() });

adminRoutes.get("/events", async (c) => {
  const limit = clampInt(c.req.query("limit"), 100, 1, 500);
  const before = clampInt(c.req.query("before"), Number.MAX_SAFE_INTEGER, 1, Number.MAX_SAFE_INTEGER);
  const { sql, params } = eventQuery(c.req.query("type"), c.req.query("user"), before, limit);
  const { results } = await c.env.DB.prepare(sql).bind(...params).all<EventRow>();
  return c.json({ events: results.map(shapeEvent), nextBefore: results.length === limit ? results[results.length - 1].id : null });
});

interface SessionRow {
  id: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  userAgent: string | null;
  ipAddress: string | null;
}

/** One user in full: profile, stats, live sessions (IPs masked), most copied items and the newest 50 events. */
adminRoutes.get("/users/:id", async (c) => {
  const id = c.req.param("id");
  const db = c.env.DB;
  const recent = eventQuery(undefined, id, Number.MAX_SAFE_INTEGER, 50);
  const [userRows, sessions, topItems, events] = await db.batch([
    db.prepare(
      `SELECT ${USER_COLUMNS}, u."banExpires",
              (SELECT count(*) FROM "events" e WHERE e."userId" = u."id" AND e."type" = 'sign_in') AS "signIns",
              (SELECT min(e."createdAt") FROM "events" e WHERE e."userId" = u."id") AS "firstEvent"
       FROM "user" u WHERE u."id" = ?1`,
    ).bind(id),
    db.prepare(
      `SELECT "id", "createdAt", "updatedAt", "expiresAt", "userAgent", "ipAddress" FROM "session"
       WHERE "userId" = ?1 AND "expiresAt" > ?2 ORDER BY "createdAt" DESC, "id"`,
    ).bind(id, new Date().toISOString()),
    db.prepare(
      `SELECT "item", count(*) AS count FROM "events" WHERE "userId" = ?1 AND "type" = 'copy_code' AND "item" IS NOT NULL
       GROUP BY "item" ORDER BY count DESC, "item" LIMIT 10`,
    ).bind(id),
    db.prepare(recent.sql).bind(...recent.params),
  ]);
  const row = userRows.results[0] as (UserRow & { banExpires: unknown; signIns: number; firstEvent: number | null }) | undefined;
  if (!row) return c.json({ error: "not_found" }, 404);
  const created = Date.parse(row.createdAt);
  const firstMs = Math.min(...[created, row.firstEvent ?? Number.NaN].filter((n) => Number.isFinite(n)));
  const user = shapeUser(row);
  const current = c.get("sessionId");
  return c.json({
    user: { ...user, banExpires: toIso(row.banExpires) },
    stats: {
      copies: row.copies,
      signIns: row.signIns,
      firstSeen: Number.isFinite(firstMs) ? new Date(firstMs).toISOString() : null,
      lastSeen: user.lastSeen,
    },
    sessions: (sessions.results as unknown as SessionRow[]).map((s) => ({
      id: s.id,
      createdAt: toIso(s.createdAt),
      updatedAt: toIso(s.updatedAt),
      expiresAt: toIso(s.expiresAt),
      userAgent: s.userAgent,
      ip: maskIp(s.ipAddress),
      current: s.id === current,
    })),
    topItems: topItems.results,
    recent: (events.results as unknown as EventRow[]).map(shapeEvent),
  });
});

/** Signs one session out. Cookie-authenticated mutation: same-origin only, like POST /api/events. */
adminRoutes.delete("/sessions/:id", async (c) => {
  const origin = c.req.header("origin");
  if (!origin || !trustedOrigins(c.env).includes(origin)) return c.json({ error: "forbidden" }, 403);
  const id = c.req.param("id");
  if (id === c.get("sessionId")) return c.json({ error: "own_session" }, 409);
  const db = c.env.DB;
  const target = await db
    .prepare(`SELECT s."userId", u."email" FROM "session" s LEFT JOIN "user" u ON u."id" = s."userId" WHERE s."id" = ?1`)
    .bind(id)
    .first<{ userId: string; email: string | null }>();
  if (!target) return c.json({ error: "not_found" }, 404);
  const actor = c.get("user")!;
  await db.batch([
    db.prepare(`DELETE FROM "session" WHERE "id" = ?1`).bind(id),
    auditStatement(db, {
      action: "revoke-session",
      actorId: actor.id,
      actorEmail: actor.email,
      targetId: target.userId,
      targetEmail: target.email,
      detail: { sessionId: id },
    }),
  ]);
  return c.body(null, 204);
});

interface AuditRow {
  id: number;
  action: string;
  actorId: string | null;
  actorEmail: string | null;
  targetId: string | null;
  targetEmail: string | null;
  detail: string | null;
  createdAt: number;
}

function parseDetail(detail: string | null): Record<string, unknown> | null {
  if (!detail) return null;
  try {
    const v: unknown = JSON.parse(detail);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** The admin audit log, newest first (`nextBefore` pages back). */
adminRoutes.get("/audit", async (c) => {
  const limit = clampInt(c.req.query("limit"), 100, 1, 200);
  const before = clampInt(c.req.query("before"), Number.MAX_SAFE_INTEGER, 1, Number.MAX_SAFE_INTEGER);
  const { results } = await c.env.DB.prepare(`SELECT * FROM "admin_audit" WHERE "id" < ?1 ORDER BY "id" DESC LIMIT ?2`)
    .bind(before, limit)
    .all<AuditRow>();
  const entries = results.map((r) => ({
    id: r.id,
    action: r.action,
    actorId: r.actorId,
    actorEmail: r.actorEmail,
    targetId: r.targetId,
    targetEmail: r.targetEmail,
    detail: parseDetail(r.detail),
    createdAt: new Date(r.createdAt).toISOString(),
  }));
  return c.json({ entries, nextBefore: results.length === limit ? results[results.length - 1].id : null });
});

/** Service health for admins: mail budget, sign-in methods, sessions, table sizes, admins and non-secret config. */
adminRoutes.get("/system", async (c) => {
  const env = c.env;
  const db = env.DB;
  const day = new Date().toISOString().slice(0, 10);
  const configured = adminEmails(env);
  const [mail, counts, roleAdmins] = await db.batch([
    db.prepare(`SELECT "count" FROM "mail_quota" WHERE "key" = 'global' AND "day" = ?1`).bind(day),
    db.prepare(
      `SELECT (SELECT count(*) FROM "session" WHERE "expiresAt" > ?1) AS activeSessions,
              (SELECT count(DISTINCT "userId") FROM "session" WHERE "expiresAt" > ?1) AS sessionUsers,
              (SELECT count(*) FROM "user") AS users,
              (SELECT count(*) FROM "session") AS sessions,
              (SELECT count(*) FROM "account") AS accounts,
              (SELECT count(*) FROM "events") AS events,
              (SELECT count(*) FROM "hits") AS hits,
              (SELECT count(*) FROM "verification") AS verifications,
              (SELECT count(*) FROM "rate_limit") AS rateLimits,
              (SELECT count(*) FROM "admin_audit") AS audit`,
    ).bind(new Date().toISOString()),
    // Accounts holding the admin role, plus the accounts of configured addresses (to tell which have signed up).
    db.prepare(
      `SELECT lower("email") AS email, (',' || replace(coalesce("role", ''), ' ', '') || ',') LIKE '%,admin,%' AS isAdmin
       FROM "user" WHERE "role" LIKE '%admin%' OR lower("email") IN (SELECT value FROM json_each(?1))`,
    ).bind(JSON.stringify(configured)),
  ]);
  const n = counts.results[0] as Record<string, number>;
  const accounts = roleAdmins.results as { email: string; isAdmin: number }[];
  const withAccount = new Set(accounts.map((a) => a.email));
  const extra = accounts
    .filter((a) => a.isAdmin && !configured.includes(a.email))
    .map((a) => a.email)
    .sort();
  const smtp = smtpConfigured(env);
  return c.json({
    mail: { sentToday: (mail.results[0] as { count: number } | undefined)?.count ?? 0, cap: dailyMailCap(env), day },
    providers: { social: Object.keys(socialProviders(env)), magicLink: publicEmail(env) },
    sessions: { active: n.activeSessions, users: n.sessionUsers },
    tables: {
      users: n.users,
      sessions: n.sessions,
      accounts: n.accounts,
      events: n.events,
      hits: n.hits,
      verifications: n.verifications,
      rateLimits: n.rateLimits,
      audit: n.audit,
    },
    admins: [...new Set(configured)].concat(extra).map((email) => ({
      email,
      configured: configured.includes(email),
      hasAccount: withAccount.has(email),
    })),
    config: {
      siteUrl: new URL(env.BETTER_AUTH_URL).origin,
      replyTo: env.REPLY_TO?.trim() || null,
      // The route sendMail takes: SMTP once its credentials are stored, else the Cloudflare Email Service binding.
      mailTransport: smtp ? "smtp" : env.EMAIL && env.EMAIL_FROM?.trim() ? "cloudflare" : "none",
      smtpHost: smtp ? env.SMTP_HOST?.trim() || "smtp.gmail.com" : env.SMTP_HOST?.trim() || null,
    },
  });
});

/** CSV downloads: `table=users` (every user) or `table=events` (newest 50,000, optional type/user filters). */
adminRoutes.get("/export", async (c) => {
  const table = c.req.query("table");
  const stamp = new Date().toISOString().slice(0, 10);
  let csv: string;
  if (table === "users") {
    const { results } = await c.env.DB.prepare(`SELECT ${USER_COLUMNS} FROM "user" u ORDER BY u."createdAt" DESC`).all<UserRow>();
    const head = ["id", "name", "email", "role", "banned", "emailVerified", "providers", "copies", "createdAt", "lastSeen"];
    const lines = results.map(shapeUser).map((u) =>
      [u.id, u.name, u.email, u.role, u.banned, u.emailVerified, u.providers.join(" "), u.copies, u.createdAt, u.lastSeen ?? ""].map(csvCell).join(","),
    );
    csv = [head.join(","), ...lines].join("\r\n");
  } else if (table === "events") {
    const { sql, params } = eventQuery(c.req.query("type"), c.req.query("user"), Number.MAX_SAFE_INTEGER, 50_000);
    const { results } = await c.env.DB.prepare(sql).bind(...params).all<EventRow>();
    const head = ["id", "type", "userId", "email", "item", "kind", "provider", "createdAt"];
    const lines = results.map((e) =>
      [e.id, e.type, e.userId, e.email, e.item, e.kind, e.provider, new Date(e.createdAt).toISOString()].map(csvCell).join(","),
    );
    csv = [head.join(","), ...lines].join("\r\n");
  } else {
    return c.json({ error: "table must be users or events" }, 400);
  }
  const actor = c.get("user")!;
  await auditStatement(c.env.DB, {
    action: "export",
    actorId: actor.id,
    actorEmail: actor.email,
    targetId: null,
    targetEmail: null,
    detail: { table },
  }).run();
  return c.body(csv, 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="some-uiux-${table}-${stamp}.csv"`,
  });
});
