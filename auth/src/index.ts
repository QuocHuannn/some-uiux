import { Hono, type Context, type MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { AUTH_PATHS, getAuth, devOutbox, socialProviders, trustedOrigins } from "./auth";
import { CONFIRM_FIELDS, CONFIRM_HEADERS, confirmPage } from "./confirm";
import { adminRoutes } from "./admin";
import { AUDITED_AUTH_PATHS, auditDetail, auditStatement, type AuditEntry } from "./audit";
import { parseEvent } from "./events";
import { clientOf, countable, countHit, parseHit, serveKitFile } from "./hits";
import { publicEmail } from "./mail";

/** The signed-in user as the API routes see it. */
export interface SessionUser {
  id: string;
  email: string;
  role?: string | null;
  banned?: boolean | null;
}
export interface AppEnv {
  Bindings: Env;
  /** `sessionId`: the caller's own session row (admin routes mark it and refuse to revoke it). */
  Variables: { user: SessionUser | null; sessionId: string | null };
}

const MAX_EVENT_BYTES = 1024;

const app = new Hono<AppEnv>();

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "internal_error" }, 500);
});

// Cross-origin calls only come from the extra origins listed in TRUSTED_ORIGINS (local site dev). In production the
// site and this API share one origin, so no CORS headers are sent at all.
app.use("/api/*", async (c, next) => {
  const allowed = trustedOrigins(c.env).slice(1);
  if (!allowed.length) return next();
  return cors({ origin: allowed, credentials: true, allowHeaders: ["Content-Type"], maxAge: 600 })(c, next);
});

app.use("/api/*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
  c.header("X-Content-Type-Options", "nosniff");
  if (!c.res.headers.has("Referrer-Policy")) c.header("Referrer-Policy", "strict-origin-when-cross-origin");
});

/**
 * Which sign-in methods are live. `social`: a button each. `magicLink`: email sign-in works for every reader. The site
 * enforces the copy gate only while one of those is true. `adminEmail`: the admins' own addresses can always get a link.
 */
app.get("/api/auth/providers", (c) =>
  c.json({ social: Object.keys(socialProviders(c.env)), magicLink: publicEmail(c.env), adminEmail: true }),
);

// Only the endpoints the site uses reach Better Auth: unknown paths cost nothing (no rate-limit row, no handler).
// Its user-changing admin endpoints are written to the audit log after a 2xx answer.
app.all("/api/auth/*", async (c) => {
  const path = new URL(c.req.url).pathname.slice("/api/auth".length);
  if (!AUTH_PATHS.has(path)) return c.json({ error: "not_found" }, 404);
  const action = c.req.method === "POST" ? AUDITED_AUTH_PATHS[path] : undefined;
  if (!action) return getAuth(c.env).handler(c.req.raw);
  const entry = await pendingAudit(c.env, c.req.raw, action);
  const res = await getAuth(c.env).handler(c.req.raw);
  if (res.status >= 200 && res.status < 300) await auditStatement(c.env.DB, entry).run();
  return res;
});

/**
 * The audit entry for a Better Auth admin request, resolved before it runs: the actor's session (revoking one's own
 * sessions or removing a user can end it) and the target's email (gone once `remove-user` has run).
 */
async function pendingAudit(env: Env, req: Request, action: AuditEntry["action"]): Promise<AuditEntry> {
  const parsed: unknown = await req.clone().json().catch(() => null);
  const body = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  const targetId = typeof body?.userId === "string" ? body.userId : null;
  const [session, target] = await Promise.all([
    getAuth(env).api.getSession({ headers: req.headers, query: { disableCookieCache: true } }).catch(() => null),
    targetId
      ? env.DB.prepare(`SELECT "email" FROM "user" WHERE "id" = ?1`).bind(targetId).first<{ email: string }>()
      : Promise.resolve(null),
  ]);
  return {
    action,
    actorId: session?.user.id ?? null,
    actorEmail: session?.user.email ?? null,
    targetId,
    targetEmail: target?.email ?? null,
    detail: auditDetail(action, body),
  };
}

/** The emailed sign-in link lands here: a page with one button, so opening the link alone signs nobody in. */
app.get("/api/sign-in/confirm", (c) => c.body(confirmPage(new URL(c.req.url).searchParams), 200, CONFIRM_HEADERS));

/** The confirm button: checks this is the site's own form, then runs Better Auth's verify (session cookie + redirect). */
app.post("/api/sign-in/confirm", async (c) => {
  const origin = c.req.header("origin");
  if (!origin || !trustedOrigins(c.env).includes(origin)) return c.json({ error: "forbidden" }, 403);
  const form = await c.req.formData().catch(() => null);
  const token = form?.get("token");
  if (typeof token !== "string" || !token) return c.json({ error: "invalid_request" }, 400);
  const verify = new URL("/api/auth/magic-link/verify", c.req.url);
  for (const name of CONFIRM_FIELDS) {
    const v = form?.get(name);
    if (typeof v === "string" && v) verify.searchParams.set(name, v);
  }
  const headers = new Headers();
  for (const h of ["cookie", "cf-connecting-ip", "user-agent"]) {
    const v = c.req.header(h);
    if (v) headers.set(h, v);
  }
  return getAuth(c.env).handler(new Request(verify, { headers, redirect: "manual" }));
});

/**
 * Resolves the signed-in user (null when signed out or banned). Admin routes skip the 5-minute session cookie cache,
 * so a removed role or a ban applies at once there.
 */
function withUser(fresh: boolean): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const session = await getAuth(c.env).api.getSession({
      headers: c.req.raw.headers,
      query: fresh ? { disableCookieCache: true } : undefined,
    });
    const user: SessionUser | undefined = session?.user;
    const active = !!user && !user.banned;
    c.set("user", active ? user : null);
    c.set("sessionId", active ? session!.session.id : null);
    return next();
  };
}
app.use("/api/events", withUser(false));
app.use("/api/admin/*", withUser(true));

/**
 * The text of a small JSON body posted by the site itself, or the answer that refuses it. Better Auth checks Origin on
 * its own writes; the routes here do the same.
 */
async function smallJson(c: Context<AppEnv>): Promise<string | Response> {
  const origin = c.req.header("origin");
  if (!origin || !trustedOrigins(c.env).includes(origin)) return c.json({ error: "forbidden" }, 403);
  if (!c.req.header("content-type")?.toLowerCase().startsWith("application/json")) {
    return c.json({ error: "unsupported_media_type" }, 415);
  }
  if (Number(c.req.header("content-length") ?? "0") > MAX_EVENT_BYTES) return c.json({ error: "payload_too_large" }, 413);
  const raw = await readLimited(c.req.raw.body, MAX_EVENT_BYTES);
  return raw === null ? c.json({ error: "payload_too_large" }, 413) : raw;
}

app.post("/api/events", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: "unauthorized" }, 401);
  const raw = await smallJson(c);
  if (typeof raw !== "string") return raw;

  const { success } = await c.env.EVENTS_LIMITER.limit({ key: user.id });
  if (!success) return c.json({ error: "rate_limited" }, 429);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return c.json({ error: "invalid_json" }, 400);
  }
  const parsed = parseEvent(body);
  if (!parsed.ok) return c.json({ error: "invalid_event", detail: parsed.error }, 400);
  const e = parsed.event;
  await c.env.DB.prepare(`INSERT INTO "events" ("type", "userId", "item", "kind", "createdAt") VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(e.type, user.id, e.item ?? null, e.kind ?? null, Date.now())
    .run();
  return c.body(null, 204);
});

/** How long after an account was made a visit still counts as its sign-up. */
const SIGN_UP_MS = 15 * 60_000;

/**
 * Anonymous daily totals (src/hits.ts). Needs no session and reads none, except for `sign_up`, which only counts for an
 * account made in the last minutes; the total does not say whose. Crawlers get the same answer and are not counted.
 */
app.post("/api/hits", async (c) => {
  const raw = await smallJson(c);
  if (typeof raw !== "string") return raw;
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return c.json({ error: "invalid_json" }, 400);
  }
  const parsed = parseHit(body);
  if (!parsed.ok) return c.json({ error: "invalid_hit", detail: parsed.error }, 400);
  if (clientOf(c.req.header("user-agent") ?? "") === "crawler" || !(await countable(c.env, c.req.raw))) return c.body(null, 204);
  if (parsed.hit.type === "sign_up") {
    const session = await getAuth(c.env).api.getSession({ headers: c.req.raw.headers });
    if (!session || Date.now() - new Date(session.user.createdAt).getTime() > SIGN_UP_MS) return c.body(null, 204);
  }
  await countHit(c.env.DB, parsed.hit);
  return c.body(null, 204);
});

app.route("/api/admin", adminRoutes);

/** The body as text, or null once it passes `max` bytes (stops reading there, whatever Content-Length claimed). */
async function readLimited(body: ReadableStream<Uint8Array> | null, max: number): Promise<string | null> {
  if (!body) return "";
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.byteLength;
  }
  return new TextDecoder().decode(all);
}

/** Local-only: the last magic link "sent" to an address. Exists only when DEV_OUTBOX=1 and the host is localhost. */
app.get("/api/_dev/outbox", (c) => {
  const host = new URL(c.req.url).hostname;
  if (c.env.DEV_OUTBOX !== "1" || (host !== "localhost" && host !== "127.0.0.1")) return c.json({ error: "not_found" }, 404);
  const url = devOutbox.get((c.req.query("email") ?? "").toLowerCase());
  return url ? c.json({ url }) : c.json({ error: "not_found" }, 404);
});

app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));

export default {
  fetch: (request: Request, env: Env, ctx: ExecutionContext) => (new URL(request.url).pathname.startsWith("/api/") ? app.fetch(request, env, ctx) : serveKitFile(request, env, ctx)),
  // Daily cleanup of expired rows only; the admin audit log is kept.
  async scheduled(_controller, env) {
    const now = new Date();
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM "rate_limit" WHERE "windowStart" < ?1`).bind(Math.floor(now.getTime() / 1000) - 86400),
      env.DB.prepare(`DELETE FROM "verification" WHERE "expiresAt" < ?1`).bind(now.toISOString()),
      env.DB.prepare(`DELETE FROM "session" WHERE "expiresAt" < ?1`).bind(now.toISOString()),
      env.DB.prepare(`DELETE FROM "mail_quota" WHERE "day" < ?1`).bind(now.toISOString().slice(0, 10)),
    ]);
  },
} satisfies ExportedHandler<Env>;
