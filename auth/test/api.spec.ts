import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../src/index";

const ORIGIN = "http://localhost";
let ipSeq = 0;

/** Each call gets its own client IP unless one is given, so per-IP limits only bite where a test means them to. */
function call(path: string, init: RequestInit & { cookie?: string; ip?: string } = {}) {
  const headers = new Headers(init.headers);
  headers.set("cf-connecting-ip", init.ip ?? `198.51.100.${++ipSeq % 250}`);
  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.method && init.method !== "GET" && !headers.has("origin")) headers.set("origin", ORIGIN);
  if (typeof init.body === "string" && !headers.has("content-type")) headers.set("content-type", "application/json");
  return exports.default.fetch(new Request(`${ORIGIN}${path}`, { ...init, headers, redirect: "manual" }));
}

/** The link "emailed" to an address (dev outbox): the confirm page's address. */
async function linkFor(email: string): Promise<URL> {
  const outbox = await call(`/api/_dev/outbox?email=${encodeURIComponent(email)}`);
  expect(outbox.status).toBe(200);
  return new URL(((await outbox.json()) as { url: string }).url);
}

/** Presses the confirm page's button for an emailed link (a same-origin form post). */
function confirm(link: URL, init: { cookie?: string } = {}) {
  const form = new URLSearchParams(link.searchParams);
  return call("/api/sign-in/confirm", {
    method: "POST",
    cookie: init.cookie,
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
}

/** Full magic-link sign-in: request the link, open the confirm page, press its button, return the session cookie. */
async function signIn(email: string, name?: string): Promise<{ cookie: string; setCookie: string; location: string | null }> {
  const res = await call("/api/auth/sign-in/magic-link", { method: "POST", body: JSON.stringify({ email, name, callbackURL: "/docs" }) });
  expect(res.status).toBe(200);
  const link = await linkFor(email);
  expect(link.pathname).toBe("/api/sign-in/confirm");
  // Opening the link (as a mail scanner would) shows the button and signs nobody in.
  const page = await call(link.pathname + link.search);
  expect(page.status).toBe(200);
  expect(page.headers.get("set-cookie")).toBeNull();
  expect(await page.text()).toContain('action="/api/sign-in/confirm"');
  const verify = await confirm(link);
  expect(verify.status).toBe(302);
  const setCookie = verify.headers.get("set-cookie") ?? "";
  const token = setCookie.match(/better-auth\.session_token=[^;]+/)?.[0];
  expect(token).toBeTruthy();
  return { cookie: token!, setCookie, location: verify.headers.get("location") };
}

async function sessionOf(cookie: string) {
  const res = await call("/api/auth/get-session", { cookie });
  return (await res.json()) as { user: { id: string; email: string; role: string } } | null;
}

describe("auth service", () => {
  it("reports health and the live sign-in methods", async () => {
    const ok = await call("/api/auth/ok");
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true });

    expect((await call("/api/auth/update-user", { method: "POST", body: "{}" })).status).toBe(404);
    expect((await call("/api/auth/no-such-endpoint")).status).toBe(404);

    const none = await call("/api/auth/providers");
    expect(await none.json()).toEqual({ social: [], magicLink: true, adminEmail: true });

    // Providers appear once both halves of their credentials exist.
    const ctx = createExecutionContext();
    const withGithub = await worker.fetch(
      new Request(`${ORIGIN}/api/auth/providers`),
      { ...env, GITHUB_CLIENT_ID: "id", GITHUB_CLIENT_SECRET: "secret", GOOGLE_CLIENT_ID: "only-id" },
      ctx,
    );
    await waitOnExecutionContext(ctx);
    expect(await withGithub.json()).toEqual({ social: ["github"], magicLink: true, adminEmail: true });
  });

  it("signs in with a magic link: single-use token, first-party session cookie, sign_in event", async () => {
    const email = "reader@example.com";
    const { cookie, setCookie, location } = await signIn(email);
    expect(location).toBe(`${ORIGIN}/docs`);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    expect(setCookie).toMatch(/Path=\//i);

    const session = await sessionOf(cookie);
    expect(session?.user.email).toBe(email);
    expect(session?.user.role).toBe("user");

    const ev = await env.DB.prepare(`SELECT "type", "provider" FROM "events" WHERE "userId" = ?1`).bind(session!.user.id).all();
    expect(ev.results).toEqual([{ type: "sign_in", provider: "email" }]);

    // No raw IP or user agent is stored with the session.
    const row = await env.DB.prepare(`SELECT "ipAddress", "userAgent" FROM "session" WHERE "userId" = ?1`).bind(session!.user.id).first();
    expect(row).toEqual({ ipAddress: null, userAgent: null });
  });

  it("refuses a callback URL on another origin", async () => {
    const res = await call("/api/auth/sign-in/magic-link", {
      method: "POST",
      body: JSON.stringify({ email: "phish@example.com", callbackURL: "https://evil.example/steal" }),
    });
    expect(res.status).toBe(403);
  });

  it("rejects a reused magic link and a confirm posted from another site", async () => {
    const email = "twice@example.com";
    await call("/api/auth/sign-in/magic-link", { method: "POST", body: JSON.stringify({ email, callbackURL: "/docs" }) });
    const link = await linkFor(email);
    const forged = await call("/api/sign-in/confirm", {
      method: "POST",
      headers: { origin: "https://evil.example", "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(link.searchParams).toString(),
    });
    expect(forged.status).toBe(403);
    const first = await confirm(link);
    expect(first.headers.get("set-cookie")).toMatch(/session_token=/);
    const second = await confirm(link);
    expect(second.headers.get("set-cookie") ?? "").not.toMatch(/session_token=[^;]{10,}/);
  });

  it("keeps a reader's name short and counts no database rows for session reads or unknown paths", async () => {
    const { cookie } = await signIn("long-name@example.com", "N".repeat(500));
    expect((await sessionOf(cookie))?.user).toMatchObject({ email: "long-name@example.com" });
    const row = await env.DB.prepare(`SELECT length("name") AS n FROM "user" WHERE "email" = 'long-name@example.com'`).first<{ n: number }>();
    expect(row?.n).toBe(100);

    const before = await env.DB.prepare(`SELECT count(*) AS n FROM "rate_limit"`).first<{ n: number }>();
    for (let i = 0; i < 5; i++) {
      await call("/api/auth/get-session", { cookie });
      await call(`/api/auth/random-${i}`);
      await call("/api/auth/ok");
    }
    const after = await env.DB.prepare(`SELECT count(*) AS n FROM "rate_limit"`).first<{ n: number }>();
    expect(after?.n).toBe(before?.n);
  });

  it("caps sign-in emails per address per day", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const res = await call("/api/auth/sign-in/magic-link", { method: "POST", body: JSON.stringify({ email: "daily@example.com" }) });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 10).every((s) => s === 200)).toBe(true);
    expect(statuses[10]).toBe(503);
  });

  it("rate-limits magic-link requests per client", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) {
      const res = await call("/api/auth/sign-in/magic-link", {
        method: "POST",
        ip: "203.0.113.9",
        body: JSON.stringify({ email: `burst${i}@example.com` }),
      });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 3)).toEqual([200, 200, 200]);
    expect(statuses[3]).toBe(429);
    // Limiter keys are hashed, never the raw address.
    const keys = await env.DB.prepare(`SELECT "key" FROM "rate_limit"`).all<{ key: string }>();
    expect(keys.results.length).toBeGreaterThan(0);
    for (const { key } of keys.results) expect(key).toMatch(/^[0-9a-f]{64}$/);
  });

  it("validates and records events for signed-in users only", async () => {
    const { cookie } = await signIn("copier@example.com");
    const good = JSON.stringify({ type: "copy_code", item: "dot-ripple", kind: "source" });

    expect((await call("/api/events", { method: "POST", body: good })).status).toBe(401);
    expect((await call("/api/events", { method: "POST", body: good, cookie, headers: { origin: "https://evil.example" } })).status).toBe(403);
    expect((await call("/api/events", { method: "POST", body: good, cookie, headers: { "content-type": "text/plain" } })).status).toBe(415);

    const bad = [
      { type: "sign_in" },
      { type: "copy_code", item: "Bad Slug!", kind: "source" },
      { type: "copy_code", item: "dot-ripple", kind: "everything" },
      { type: "copy_code", item: "dot-ripple", kind: "source", extra: 1 },
      { type: "star_prompt_shown", item: "x" },
      [],
    ];
    for (const body of bad) expect((await call("/api/events", { method: "POST", body: JSON.stringify(body), cookie })).status).toBe(400);
    expect((await call("/api/events", { method: "POST", body: "{not json", cookie })).status).toBe(400);
    const huge = JSON.stringify({ type: "copy_code", item: "a".repeat(2000), kind: "source" });
    expect((await call("/api/events", { method: "POST", body: huge, cookie })).status).toBe(413);

    expect((await call("/api/events", { method: "POST", body: good, cookie })).status).toBe(204);
    expect((await call("/api/events", { method: "POST", body: JSON.stringify({ type: "star_prompt_shown" }), cookie })).status).toBe(204);
    const user = await sessionOf(cookie);
    const rows = await env.DB.prepare(`SELECT "type", "item", "kind" FROM "events" WHERE "userId" = ?1 AND "type" != 'sign_in' ORDER BY "id"`)
      .bind(user!.user.id)
      .all();
    expect(rows.results).toEqual([
      { type: "copy_code", item: "dot-ripple", kind: "source" },
      { type: "star_prompt_shown", item: null, kind: null },
    ]);
  });

  it("keeps the admin API to admins", async () => {
    const member = await signIn("member@example.com");
    const memberUser = await sessionOf(member.cookie);
    for (const path of ["/api/admin/overview", "/api/admin/users", "/api/admin/events", "/api/admin/export?table=users"]) {
      expect((await call(path)).status).toBe(401);
      expect((await call(path, { cookie: member.cookie })).status).toBe(403);
    }
    const listAsMember = await call("/api/auth/admin/list-users", { cookie: member.cookie });
    expect(listAsMember.status).toBe(403);
    const banAsMember = await call("/api/auth/admin/ban-user", {
      method: "POST",
      cookie: member.cookie,
      body: JSON.stringify({ userId: memberUser!.user.id }),
    });
    expect(banAsMember.status).toBe(403);

    // Listed admin emails get the role on their first verified sign-in.
    const admin = await signIn("admin@example.com");
    expect((await sessionOf(admin.cookie))?.user.role).toBe("admin");

    const overview = await call("/api/admin/overview", { cookie: admin.cookie });
    expect(overview.status).toBe(200);
    const o = (await overview.json()) as { totals: { users: number }; newUsersPerDay: unknown[]; signInsByProvider: { provider: string }[] };
    expect(o.totals.users).toBeGreaterThanOrEqual(2);
    expect(o.newUsersPerDay).toHaveLength(30);
    expect(o.signInsByProvider[0].provider).toBe("email");

    const users = await call("/api/admin/users?q=member&sort=lastSeen&dir=desc", { cookie: admin.cookie });
    const u = (await users.json()) as { total: number; users: { email: string; providers: string[]; lastSeen: string | null }[] };
    expect(u.total).toBe(1);
    expect(u.users[0].email).toBe("member@example.com");
    expect(u.users[0].lastSeen).not.toBeNull();

    const events = await call(`/api/admin/events?type=sign_in&user=${memberUser!.user.id}`, { cookie: admin.cookie });
    const e = (await events.json()) as { events: { type: string; email: string }[] };
    expect(e.events).toEqual([expect.objectContaining({ type: "sign_in", email: "member@example.com" })]);

    const csv = await call("/api/admin/export?table=users", { cookie: admin.cookie });
    expect(csv.headers.get("content-type")).toMatch(/text\/csv/);
    expect(await csv.text()).toMatch(/^id,name,email,role/);

    // Admin actions go through Better Auth's role-checked admin endpoints.
    const ban = await call("/api/auth/admin/ban-user", {
      method: "POST",
      cookie: admin.cookie,
      body: JSON.stringify({ userId: memberUser!.user.id, banReason: "test" }),
    });
    expect(ban.status).toBe(200);
    expect(await sessionOf(member.cookie)).toBeNull();
    const unban = await call("/api/auth/admin/unban-user", {
      method: "POST",
      cookie: admin.cookie,
      body: JSON.stringify({ userId: memberUser!.user.id }),
    });
    expect(unban.status).toBe(200);
    const promote = await call("/api/auth/admin/set-role", {
      method: "POST",
      cookie: admin.cookie,
      body: JSON.stringify({ userId: memberUser!.user.id, role: "admin" }),
    });
    expect(promote.status).toBe(200);
    const remove = await call("/api/auth/admin/remove-user", {
      method: "POST",
      cookie: admin.cookie,
      body: JSON.stringify({ userId: memberUser!.user.id }),
    });
    expect(remove.status).toBe(200);
    const left = await env.DB.prepare(`SELECT count(*) AS n FROM "events" WHERE "userId" = ?1`).bind(memberUser!.user.id).first<{ n: number }>();
    expect(left?.n).toBe(0);
  });

  it("lets a reader delete their own account and its events", async () => {
    const { cookie } = await signIn("leaver@example.com");
    const me = await sessionOf(cookie);
    const res = await call("/api/auth/delete-user", { method: "POST", cookie, body: "{}" });
    expect(res.status).toBe(200);
    expect(await sessionOf(cookie)).toBeNull();
    const left = await env.DB.prepare(`SELECT (SELECT count(*) FROM "user" WHERE "id" = ?1) + (SELECT count(*) FROM "events" WHERE "userId" = ?1) AS n`)
      .bind(me!.user.id)
      .first<{ n: number }>();
    expect(left?.n).toBe(0);
  });

  it("hides the dev outbox off localhost and answers unknown API paths with 404", async () => {
    const res = await exports.default.fetch(new Request("https://someuiux.ventrarocket.vn/api/_dev/outbox?email=reader@example.com"));
    expect(res.status).toBe(404);
    expect((await call("/api/nope")).status).toBe(404);
  });
});
