import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { maskIp } from "../src/util";
import { ORIGIN, call, sessionOf, signIn } from "./harness";

const DAY_MS = 86_400_000;
let seq = 0;

interface Admin {
  cookie: string;
  id: string;
  email: string;
}

/** A signed-in admin: a fresh address given the role in the database (admin routes read the role uncached). */
async function makeAdmin(email: string): Promise<Admin> {
  const { cookie } = await signIn(email);
  const me = await sessionOf(cookie);
  await env.DB.prepare(`UPDATE "user" SET "role" = 'admin' WHERE "id" = ?1`).bind(me!.user.id).run();
  return { cookie, id: me!.user.id, email };
}

async function insertUser(email: string, createdAt: number): Promise<string> {
  const id = `u-${++seq}-${email}`;
  const iso = new Date(createdAt).toISOString();
  await env.DB.prepare(
    `INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt", "role") VALUES (?1, ?2, ?3, 1, ?4, ?4, 'user')`,
  )
    .bind(id, email, email, iso)
    .run();
  return id;
}

async function insertEvent(type: string, userId: string, at: number, item: string | null = null, kind: string | null = null) {
  await env.DB.prepare(`INSERT INTO "events" ("type", "userId", "item", "kind", "createdAt") VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(type, userId, item, kind, at)
    .run();
}

async function json<T>(res: Response): Promise<T> {
  expect(res.status).toBe(200);
  return (await res.json()) as T;
}

/** Calls the Worker with some bindings replaced, as a deployment with those secrets would see them. */
async function callWith(over: Partial<Env>, path: string, cookie: string) {
  const ctx = createExecutionContext();
  const res = await worker.fetch(
    new Request(`${ORIGIN}${path}`, { headers: { cookie, "cf-connecting-ip": "192.0.2.200" } }),
    { ...env, ...over },
    ctx,
  );
  await waitOnExecutionContext(ctx);
  return res;
}

interface Overview {
  days: number;
  totals: Record<"users" | "newUsers" | "admins" | "banned" | "copies" | "activeUsers" | "returningUsers", number>;
  previous: Record<"newUsers" | "copies" | "activeUsers", number>;
  copiesByKind: { kind: string; count: number }[];
  funnel: Record<"signedIn" | "copied" | "starShown" | "starClicked", number>;
  starPrompt: { shown: number; clicked: number; conversion: number };
  newUsersPerDay: { day: string; count: number }[];
  copiesPerDay: { day: string; count: number }[];
}
interface Items {
  days: number;
  totalCopies: number;
  items: { item: string; copies: number; users: number; lastCopied: string; kinds: Record<string, number>; perDay: number[] }[];
}
interface UserDetail {
  user: { id: string; email: string; banned: boolean; banExpires: string | null; createdAt: string };
  stats: { copies: number; signIns: number; firstSeen: string | null; lastSeen: string | null };
  sessions: { id: string; createdAt: string; updatedAt: string; expiresAt: string; userAgent: string | null; ip: string | null; current: boolean }[];
  topItems: { item: string; count: number }[];
  recent: { id: number; type: string; email: string | null; item: string | null; createdAt: string }[];
}
interface AuditEntry {
  id: number;
  action: string;
  actorId: string | null;
  actorEmail: string | null;
  targetId: string | null;
  targetEmail: string | null;
  detail: Record<string, unknown> | null;
  createdAt: string;
}
interface Audit {
  entries: AuditEntry[];
  nextBefore: number | null;
}

let auditReader: Promise<Admin> | undefined;

/** The audit entries naming one target, newest first, read by a separate admin. */
async function auditFor(targetId: string): Promise<AuditEntry[]> {
  auditReader ??= makeAdmin("audit-reader@example.com");
  const { entries } = await json<Audit>(await call("/api/admin/audit?limit=200", { cookie: (await auditReader).cookie }));
  return entries.filter((e) => e.targetId === targetId);
}

describe("admin console API", () => {
  it("keeps every new route to admins", async () => {
    const member = await signIn("plain-member@example.com");
    const gets = ["/api/admin/overview?days=7", "/api/admin/items", "/api/admin/users/anyone", "/api/admin/audit", "/api/admin/system"];
    for (const path of gets) {
      expect((await call(path)).status).toBe(401);
      expect((await call(path, { cookie: member.cookie })).status).toBe(403);
    }
    expect((await call("/api/admin/sessions/anything", { method: "DELETE" })).status).toBe(401);
    expect((await call("/api/admin/sessions/anything", { method: "DELETE", cookie: member.cookie })).status).toBe(403);
  });

  it("scopes the overview to the range and compares it with the window before", async () => {
    const admin = await makeAdmin("overview-admin@example.com");
    const read = async (days = "7") => json<Overview>(await call(`/api/admin/overview?days=${days}`, { cookie: admin.cookie }));
    const before = await read();
    const now = Date.now();

    const fresh = await insertUser("ov-fresh@example.com", now);
    const old = await insertUser("ov-old@example.com", now - 60 * DAY_MS);
    await insertUser("ov-prev@example.com", now - 10 * DAY_MS);
    await insertEvent("sign_in", fresh, now);
    await insertEvent("copy_code", fresh, now, "ov-item", "source");
    await insertEvent("copy_code", fresh, now, "ov-item", "source");
    await insertEvent("copy_code", old, now, "ov-item", "prompt");
    await insertEvent("star_prompt_shown", old, now);
    await insertEvent("star_prompt_shown", old, now);
    await insertEvent("star_prompt_clicked", old, now);
    await insertEvent("copy_code", old, now - 9 * DAY_MS, "ov-item", "source");

    const after = await read();
    expect(after.days).toBe(7);
    expect(after.newUsersPerDay).toHaveLength(7);
    expect(after.copiesPerDay).toHaveLength(7);
    const diff = <K extends string>(a: Record<K, number>, b: Record<K, number>) =>
      Object.fromEntries(Object.keys(a).map((k) => [k, a[k as K] - b[k as K]]));
    expect(diff(after.totals, before.totals)).toMatchObject({ users: 3, newUsers: 1, copies: 3, activeUsers: 2, returningUsers: 1 });
    expect(diff(after.previous, before.previous)).toEqual({ newUsers: 1, copies: 1, activeUsers: 1 });
    expect(diff(after.funnel, before.funnel)).toEqual({ signedIn: 1, copied: 2, starShown: 1, starClicked: 1 });
    expect(after.starPrompt.shown - before.starPrompt.shown).toBe(2);
    expect(after.starPrompt.clicked - before.starPrompt.clicked).toBe(1);
    const kinds = (o: Overview) => Object.fromEntries(o.copiesByKind.map((k) => [k.kind, k.count]));
    expect((kinds(after).source ?? 0) - (kinds(before).source ?? 0)).toBe(2);
    expect((kinds(after).prompt ?? 0) - (kinds(before).prompt ?? 0)).toBe(1);
    expect(after.copiesPerDay[6].count - before.copiesPerDay[6].count).toBe(3);

    const other = await read("13");
    expect(other.days).toBe(30);
    expect(other.copiesPerDay).toHaveLength(30);
    expect((await read("90")).newUsersPerDay).toHaveLength(90);
  });

  it("reports per-item copies with a per-day series, most copied first", async () => {
    const admin = await makeAdmin("items-admin@example.com");
    const now = Date.now();
    const a = await insertUser("items-a@example.com", now - 30 * DAY_MS);
    const b = await insertUser("items-b@example.com", now - 30 * DAY_MS);
    await insertEvent("copy_code", a, now, "zz-alpha", "source");
    await insertEvent("copy_code", b, now, "zz-alpha", "source");
    await insertEvent("copy_code", a, now - 2 * DAY_MS, "zz-alpha", "file");
    await insertEvent("copy_code", a, now - 10 * DAY_MS, "zz-alpha", "file");
    await insertEvent("copy_code", b, now, "zz-beta", "markdown");
    // Prompts copied without an account: daily totals, also of an item nobody with an account copied, and not of a kit.
    const hit = (key: string, ago: number, n: number) =>
      env.DB.prepare(`INSERT INTO "hits" ("day", "type", "key", "n") VALUES (?1, 'item_prompt', ?2, ?3)`).bind(new Date(now - ago * DAY_MS).toISOString().slice(0, 10), key, n).run();
    await hit("zz-alpha", 0, 2);
    await hit("zz-gamma", 1, 4);
    await hit("zz-gamma", 3, 5);
    await hit("zz-gamma", 20, 50);
    await hit("kit-zz", 0, 9);

    const r = await json<Items>(await call("/api/admin/items?days=7", { cookie: admin.cookie }));
    expect(r.days).toBe(7);
    const alpha = r.items.find((i) => i.item === "zz-alpha")!;
    const betaAt = r.items.findIndex((i) => i.item === "zz-beta");
    expect(alpha).toMatchObject({ copies: 5, users: 2, kinds: { source: 2, file: 1, prompt_anonymous: 2 } });
    expect(alpha.perDay).toHaveLength(7);
    expect(alpha.perDay[6]).toBe(4);
    expect(alpha.perDay[4]).toBe(1);
    expect(alpha.perDay.reduce((s, n) => s + n, 0)).toBe(5);
    const gamma = r.items.find((i) => i.item === "zz-gamma")!;
    expect(gamma).toMatchObject({ copies: 9, users: 0, kinds: { prompt_anonymous: 9 }, perDay: [0, 0, 0, 5, 0, 4, 0] });
    expect(gamma.lastCopied).toBe(`${new Date(now - DAY_MS).toISOString().slice(0, 10)}T00:00:00.000Z`);
    expect(r.items.map((i) => i.item)).not.toContain("kit-zz");
    expect(new Date(alpha.lastCopied).toISOString()).toBe(alpha.lastCopied);
    expect(r.items.indexOf(alpha)).toBeLessThan(betaAt);
    expect(r.items[betaAt]).toMatchObject({ copies: 1, users: 1, kinds: { markdown: 1 } });
    for (let i = 1; i < r.items.length; i++) expect(r.items[i - 1].copies).toBeGreaterThanOrEqual(r.items[i].copies);
    expect(r.totalCopies).toBe(r.items.reduce((s, i) => s + i.copies, 0));

    const wide = await json<Items>(await call("/api/admin/items?days=nope", { cookie: admin.cookie }));
    expect(wide.days).toBe(30);
    expect(wide.items.find((i) => i.item === "zz-alpha")!.perDay).toHaveLength(30);
  });

  it("shows one user with masked session addresses and the caller's own session marked", async () => {
    const admin = await makeAdmin("detail-admin@example.com");
    const second = await signIn("detail-admin@example.com");
    const now = Date.now();
    const insertSession = (id: string, ip: string | null, createdAt: number, expiresAt: number) =>
      env.DB.prepare(
        `INSERT INTO "session" ("id", "expiresAt", "token", "createdAt", "updatedAt", "ipAddress", "userAgent", "userId")
         VALUES (?1, ?2, ?3, ?4, ?4, ?5, 'Test Agent', ?6)`,
      )
        .bind(id, new Date(expiresAt).toISOString(), `token-${id}`, new Date(createdAt).toISOString(), ip, admin.id)
        .run();
    await insertSession("s-v4", "203.0.113.77", now - DAY_MS, now + DAY_MS);
    await insertSession("s-v6", "2001:db8:85a3::8a2e:370:7334", now - 2 * DAY_MS, now + DAY_MS);
    await insertSession("s-gone", "198.51.100.1", now - 3 * DAY_MS, now - 1000);
    await insertEvent("copy_code", admin.id, now, "detail-item", "source");
    await insertEvent("copy_code", admin.id, now, "detail-item", "example");

    const missing = await call("/api/admin/users/no-such-user", { cookie: admin.cookie });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: "not_found" });

    const d = await json<UserDetail>(await call(`/api/admin/users/${admin.id}`, { cookie: admin.cookie }));
    expect(d.user).toMatchObject({ id: admin.id, email: "detail-admin@example.com", banned: false, banExpires: null });
    expect(d.stats).toMatchObject({ copies: 2, signIns: 2 });
    expect(d.stats.firstSeen).toBe(d.user.createdAt);
    expect(d.stats.lastSeen).not.toBeNull();
    expect(d.sessions.map((s) => s.id)).not.toContain("s-gone");
    expect(d.sessions).toHaveLength(4);
    const created = d.sessions.map((s) => s.createdAt);
    expect([...created].sort().reverse()).toEqual(created);
    expect(d.sessions.find((s) => s.id === "s-v4")).toMatchObject({ ip: "203.0.113.x", userAgent: "Test Agent", current: false });
    expect(d.sessions.find((s) => s.id === "s-v6")).toMatchObject({ ip: "2001:db8:85a3::x", current: false });
    const mine = d.sessions.filter((s) => s.current);
    expect(mine).toHaveLength(1);
    expect(mine[0].ip).toBeNull();
    expect(d.topItems[0]).toEqual({ item: "detail-item", count: 2 });
    expect(d.recent[0]).toMatchObject({ type: "copy_code", email: "detail-admin@example.com", item: "detail-item" });
    expect(d.recent.some((e) => e.type === "sign_in")).toBe(true);

    // The other session sees itself as current.
    const fromSecond = await json<UserDetail>(await call(`/api/admin/users/${admin.id}`, { cookie: second.cookie }));
    const secondId = fromSecond.sessions.find((s) => s.current)!.id;
    expect(secondId).not.toBe(mine[0].id);
  });

  it("masks addresses down to the network", () => {
    expect(maskIp("192.0.2.33")).toBe("192.0.2.x");
    expect(maskIp("::ffff:192.0.2.33")).toBe("192.0.2.x");
    expect(maskIp("2001:0db8:0000:0000:0000:0000:0000:0001")).toBe("2001:db8:0::x");
    expect(maskIp("2001:db8::1")).toBe("2001:db8:0::x");
    expect(maskIp("::1")).toBe("0:0:0::x");
    expect(maskIp("fe80::1%eth0")).toBe("fe80:0:0::x");
    expect(maskIp(null)).toBeNull();
    expect(maskIp("not an ip")).toBeNull();
    expect(maskIp("1:2:3:4:5:6:7:8:9")).toBeNull();
  });

  it("revokes one session: same origin only, never the caller's own, and logs it", async () => {
    const admin = await makeAdmin("revoke-admin@example.com");
    const other = await signIn("revoke-admin@example.com");
    const d = await json<UserDetail>(await call(`/api/admin/users/${admin.id}`, { cookie: admin.cookie }));
    const own = d.sessions.find((s) => s.current)!.id;
    const target = d.sessions.find((s) => !s.current)!.id;

    const del = (id: string, init: RequestInit = {}) => call(`/api/admin/sessions/${id}`, { method: "DELETE", cookie: admin.cookie, ...init });
    expect((await del(target, { headers: { origin: "https://evil.example" } })).status).toBe(403);
    expect((await del(target, { headers: { origin: "" } })).status).toBe(403);
    const self = await del(own);
    expect(self.status).toBe(409);
    expect(await self.json()).toEqual({ error: "own_session" });
    expect((await del("no-such-session")).status).toBe(404);
    expect(await sessionOf(other.cookie)).not.toBeNull();

    const ok = await del(target);
    expect(ok.status).toBe(204);
    expect(ok.headers.get("cache-control")).toBe("no-store");
    expect(await sessionOf(other.cookie)).toBeNull();
    expect(await sessionOf(admin.cookie)).not.toBeNull();
    expect((await del(target)).status).toBe(404);

    const log = await auditFor(admin.id);
    expect(log).toEqual([
      expect.objectContaining({
        action: "revoke-session",
        actorId: admin.id,
        actorEmail: admin.email,
        targetEmail: admin.email,
        detail: { sessionId: target },
      }),
    ]);
  });

  it("logs Better Auth admin actions with the target's email, even after removal", async () => {
    const admin = await makeAdmin("acting-admin@example.com");
    const victim = await signIn("audit-target@example.com");
    const victimId = (await sessionOf(victim.cookie))!.user.id;
    const post = (path: string, body: unknown, cookie = admin.cookie) =>
      call(`/api/auth/admin/${path}`, { method: "POST", cookie, body: JSON.stringify(body) });

    // A refused action leaves no entry.
    expect((await post("set-role", { userId: admin.id, role: "user" }, victim.cookie)).status).toBe(403);

    expect((await post("set-role", { userId: victimId, role: "admin" })).status).toBe(200);
    expect((await post("set-role", { userId: victimId, role: "user" })).status).toBe(200);
    expect((await post("ban-user", { userId: victimId, banReason: "spam", banExpiresIn: 86400 })).status).toBe(200);
    const banned = await json<UserDetail>(await call(`/api/admin/users/${victimId}`, { cookie: admin.cookie }));
    expect(banned.user.banned).toBe(true);
    expect(Date.parse(banned.user.banExpires!)).toBeGreaterThan(Date.now() + DAY_MS - 60_000);
    expect((await post("unban-user", { userId: victimId })).status).toBe(200);
    expect((await post("revoke-user-sessions", { userId: victimId })).status).toBe(200);
    expect((await post("remove-user", { userId: victimId })).status).toBe(200);

    const log = await auditFor(victimId);
    expect(log.map((e) => e.action)).toEqual(["remove-user", "revoke-user-sessions", "unban-user", "ban-user", "set-role", "set-role"]);
    for (const e of log) expect(e).toMatchObject({ actorId: admin.id, actorEmail: admin.email, targetEmail: "audit-target@example.com" });
    expect(log[3].detail).toEqual({ reason: "spam", expiresIn: 86400 });
    expect(log[4].detail).toEqual({ role: "user" });
    expect(log[5].detail).toEqual({ role: "admin" });
    expect(log[0].detail).toBeNull();
    expect(new Date(log[0].createdAt).toISOString()).toBe(log[0].createdAt);
    expect(await auditFor(admin.id)).toEqual([]);

    // Revoking one's own sessions is logged with the actor resolved before the sessions went.
    expect((await post("revoke-user-sessions", { userId: admin.id })).status).toBe(200);
    expect(await auditFor(admin.id)).toEqual([expect.objectContaining({ action: "revoke-user-sessions", actorId: admin.id, targetEmail: admin.email })]);
  });

  it("logs exports and pages the audit log newest first", async () => {
    const admin = await makeAdmin("export-admin@example.com");
    expect((await call("/api/admin/export?table=events", { cookie: admin.cookie })).status).toBe(200);
    expect((await call("/api/admin/export?table=bogus", { cookie: admin.cookie })).status).toBe(400);
    const first = await json<Audit>(await call("/api/admin/audit?limit=1", { cookie: admin.cookie }));
    expect(first.entries).toEqual([expect.objectContaining({ action: "export", actorId: admin.id, detail: { table: "events" }, targetId: null })]);
    expect(first.nextBefore).toBe(first.entries[0].id);
    const next = await json<Audit>(await call(`/api/admin/audit?limit=200&before=${first.nextBefore}`, { cookie: admin.cookie }));
    expect(next.entries.length).toBeGreaterThan(0);
    expect(next.entries.every((e) => e.id < first.entries[0].id)).toBe(true);
    const ids = next.entries.map((e) => e.id);
    expect([...ids].sort((x, y) => y - x)).toEqual(ids);
    expect(next.nextBefore).toBeNull();
  });

  it("reports system health without any secret", async () => {
    const admin = await makeAdmin("system-admin@example.com");
    const secrets = {
      SMTP_HOST: "smtp.example.net",
      SMTP_USER: "smtp-user-value",
      SMTP_PASS: "smtp-pass-value",
      GITHUB_CLIENT_ID: "gh-client-id-value",
      GITHUB_CLIENT_SECRET: "gh-client-secret-value",
      GOOGLE_CLIENT_SECRET: "google-secret-value",
    };
    const res = await callWith(secrets, "/api/admin/system", admin.cookie);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const text = await res.text();
    for (const value of [env.BETTER_AUTH_SECRET, secrets.SMTP_USER, secrets.SMTP_PASS, secrets.GITHUB_CLIENT_ID, secrets.GITHUB_CLIENT_SECRET, secrets.GOOGLE_CLIENT_SECRET]) {
      expect(text).not.toContain(value);
    }
    const s = JSON.parse(text) as {
      mail: { sentToday: number; cap: number; day: string };
      providers: { social: string[]; magicLink: boolean };
      sessions: { active: number; users: number };
      tables: Record<string, number>;
      admins: { email: string; configured: boolean; hasAccount: boolean }[];
      config: { siteUrl: string; replyTo: string | null; mailTransport: string; smtpHost: string | null };
    };
    const day = new Date().toISOString().slice(0, 10);
    const quota = await env.DB.prepare(`SELECT "count" FROM "mail_quota" WHERE "key" = 'global' AND "day" = ?1`).bind(day).first<{ count: number }>();
    expect(s.mail).toEqual({ sentToday: quota?.count ?? 0, cap: 400, day });
    expect(s.providers).toEqual({ social: ["github"], magicLink: true });
    expect(s.config).toEqual({ siteUrl: ORIGIN, replyTo: env.REPLY_TO, mailTransport: "smtp", smtpHost: "smtp.example.net" });
    expect(s.sessions.active).toBeGreaterThanOrEqual(1);
    const users = await env.DB.prepare(`SELECT count(*) AS n FROM "user"`).first<{ n: number }>();
    expect(s.tables.users).toBe(users?.n);
    expect(Object.keys(s.tables).sort()).toEqual(["accounts", "audit", "events", "hits", "rateLimits", "sessions", "users", "verifications"]);
    expect(s.admins).toEqual(
      expect.arrayContaining([
        { email: "admin@example.com", configured: true, hasAccount: expect.any(Boolean) },
        { email: "ops@example.com", configured: true, hasAccount: expect.any(Boolean) },
        { email: "system-admin@example.com", configured: false, hasAccount: true },
      ]),
    );

    // Default deployment: Cloudflare Email Service, the lower cap.
    const plain = await json<{ mail: { cap: number }; config: { mailTransport: string; smtpHost: string | null } }>(
      await callWith({}, "/api/admin/system", admin.cookie),
    );
    expect(plain.mail.cap).toBe(200);
    expect(plain.config).toMatchObject({ mailTransport: "cloudflare", smtpHost: null });
  });
});
