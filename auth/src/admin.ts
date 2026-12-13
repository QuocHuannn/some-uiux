import { Hono } from "hono";
import type { AppEnv } from "./index";
import { csvCell } from "./util";

const DAY_MS = 86_400_000;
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
  const days = dayRange(30);
  const sinceIso = `${days[0]}T00:00:00.000Z`;
  const sinceMs = Date.parse(sinceIso);
  const db = c.env.DB;
  const [totals, newUsers, copies, providers, topItems, star, providerUsers] = await db.batch([
    db.prepare(
      `SELECT (SELECT count(*) FROM "user") AS users,
              (SELECT count(*) FROM "user" WHERE "createdAt" >= ?1) AS newUsers,
              (SELECT count(*) FROM "user" WHERE "role" LIKE '%admin%') AS admins,
              (SELECT count(*) FROM "user" WHERE "banned" = 1) AS banned,
              (SELECT count(*) FROM "events" WHERE "type" = 'copy_code' AND "createdAt" >= ?2) AS copies,
              (SELECT count(DISTINCT "userId") FROM "events" WHERE "createdAt" >= ?2) AS activeUsers`,
    ).bind(sinceIso, sinceMs),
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
      `SELECT sum("type" = 'star_prompt_shown') AS shown, sum("type" = 'star_prompt_clicked') AS clicked FROM "events"
       WHERE "type" IN ('star_prompt_shown', 'star_prompt_clicked')`,
    ),
    db.prepare(`SELECT "providerId" AS provider, count(DISTINCT "userId") AS count FROM "account" GROUP BY "providerId"`),
  ]);
  const t = totals.results[0] as Record<string, number>;
  const s = star.results[0] as { shown: number | null; clicked: number | null };
  const shown = s.shown ?? 0;
  const clicked = s.clicked ?? 0;
  return c.json({
    days: 30,
    totals: { users: t.users, newUsers: t.newUsers, admins: t.admins, banned: t.banned, copies: t.copies, activeUsers: t.activeUsers },
    newUsersPerDay: fill(days, newUsers.results as { day: string; count: number }[]),
    copiesPerDay: fill(days, copies.results as { day: string; count: number }[]),
    signInsByProvider: providers.results,
    usersByProvider: providerUsers.results,
    topItems: topItems.results,
    starPrompt: { shown, clicked, conversion: shown ? clicked / shown : 0 },
  });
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

adminRoutes.get("/events", async (c) => {
  const limit = clampInt(c.req.query("limit"), 100, 1, 500);
  const before = clampInt(c.req.query("before"), Number.MAX_SAFE_INTEGER, 1, Number.MAX_SAFE_INTEGER);
  const { sql, params } = eventQuery(c.req.query("type"), c.req.query("user"), before, limit);
  const { results } = await c.env.DB.prepare(sql).bind(...params).all<EventRow>();
  const events = results.map((e) => ({ ...e, createdAt: new Date(e.createdAt).toISOString() }));
  return c.json({ events, nextBefore: results.length === limit ? results[results.length - 1].id : null });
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
  return c.body(csv, 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="some-uiux-${table}-${stamp}.csv"`,
  });
});
