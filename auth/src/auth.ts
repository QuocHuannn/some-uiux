import { waitUntil } from "cloudflare:workers";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, magicLink } from "better-auth/plugins";
import { magicLinkEmail } from "./email";
import { dailyMailCap, publicEmail, sendMail } from "./mail";
import { authRateLimitStorage, withinDailyCap } from "./rate-limit";
import { deviceLabel, hashKey } from "./util";

export const MAGIC_LINK_TTL_SECONDS = 10 * 60;
/** Sign-in emails one address may get per UTC day. */
const MAIL_PER_ADDRESS_DAILY = 10;
/** Better Auth's endpoints this site uses; every other /api/auth/* path is answered 404 before Better Auth runs. */
export const AUTH_PATHS = new Set([
  "/ok",
  "/error",
  "/get-session",
  "/sign-out",
  "/sign-in/social",
  "/callback/github",
  "/callback/google",
  "/sign-in/magic-link",
  "/magic-link/verify",
  "/delete-user",
  "/admin/list-users",
  "/admin/ban-user",
  "/admin/unban-user",
  "/admin/revoke-user-sessions",
  "/admin/remove-user",
  "/admin/set-role",
]);
const AVATAR_HOST = /^(avatars\.githubusercontent\.com|[a-z0-9-]+\.googleusercontent\.com)$/;

const SEND_FAILED = () =>
  new APIError("SERVICE_UNAVAILABLE", {
    code: "EMAIL_SEND_FAILED",
    message: "We couldn't send the sign-in email right now. Try another sign-in method or try again later.",
  });

/** A display name from a provider or a sign-in form: a string, trimmed, at most 100 characters. */
function cleanName(name: unknown): string {
  return typeof name === "string" ? name.trim().slice(0, 100) : "";
}

/** Profile pictures only from GitHub's and Google's avatar hosts, over https; anything else is dropped. */
function cleanImage(image: unknown): string | null {
  if (typeof image !== "string" || image.length > 2048) return null;
  try {
    const u = new URL(image);
    return u.protocol === "https:" && AVATAR_HOST.test(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Social providers whose client id and secret are both configured. */
export function socialProviders(env: Env) {
  const out: NonNullable<BetterAuthOptions["socialProviders"]> = {};
  if (env.GITHUB_CLIENT_ID?.trim() && env.GITHUB_CLIENT_SECRET?.trim()) {
    out.github = { clientId: env.GITHUB_CLIENT_ID.trim(), clientSecret: env.GITHUB_CLIENT_SECRET.trim() };
  }
  if (env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim()) {
    out.google = {
      clientId: env.GOOGLE_CLIENT_ID.trim(),
      clientSecret: env.GOOGLE_CLIENT_SECRET.trim(),
      prompt: "select_account",
    };
  }
  return out;
}

export function adminEmails(env: Env): string[] {
  return (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function trustedOrigins(env: Env): string[] {
  const extra = (env.TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  return [new URL(env.BETTER_AUTH_URL).origin, ...extra];
}

/** Local-only outbox for magic links (DEV_OUTBOX=1): lets `wrangler dev` and tests finish sign-in without a mailbox. */
export const devOutbox = new Map<string, string>();

/**
 * The emailed link opens a confirm page (GET /api/sign-in/confirm) instead of signing in directly, so a mail scanner
 * that pre-opens links cannot use up the single-use token; the page's button posts it.
 */
function confirmUrl(verifyUrl: string): string {
  const u = new URL(verifyUrl);
  return `${u.origin}/api/sign-in/confirm${u.search}`;
}

async function deliverMagicLink(env: Env, email: string, verifyUrl: string) {
  const url = confirmUrl(verifyUrl);
  if (env.DEV_OUTBOX === "1") {
    devOutbox.set(email.toLowerCase(), url);
    return;
  }
  // Fail closed above the service's daily budget, below the provider's own quota.
  if (!(await withinDailyCap(env, "global", dailyMailCap(env)))) throw SEND_FAILED();
  const { subject, html, text } = magicLinkEmail({ url, site: new URL(env.BETTER_AUTH_URL).origin, minutes: MAGIC_LINK_TTL_SECONDS / 60, support: env.REPLY_TO?.trim() || undefined });
  try {
    await sendMail(env, { to: email, subject, html, text });
  } catch (err) {
    // The email service refused (daily quota, a plan that only reaches verified addresses, an outage):
    // tell the dialog so it can offer the other sign-in methods instead of a generic failure.
    console.error("magic link send failed", err);
    throw SEND_FAILED();
  }
}

export function authOptions(env: Env) {
  const admins = adminEmails(env);
  const secure = env.BETTER_AUTH_URL.startsWith("https://");

  return {
    appName: "some-uiux",
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: env.DB,
    trustedOrigins: trustedOrigins(env),
    telemetry: { enabled: false },
    socialProviders: socialProviders(env),
    // Readers can delete their own account (and with it every event) from /account. Better Auth asks for a session
    // younger than a day for this; an older one signs in again first.
    user: { deleteUser: { enabled: true } },
    // The site never edits profiles; closing the endpoint keeps names and pictures to what sign-in provides.
    disabledPaths: ["/update-user"],
    account: {
      // One person, one account: Google, GitHub and the magic link land on the same user, but only when the provider
      // says the address is verified (no trusted providers: an unverified provider email never links).
      accountLinking: { enabled: true },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      // A signed, 5-minute copy of the session in a cookie: page loads check it without a D1 read.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 120,
      customRules: {
        // Every page load asks for the session: no counting there (the cookie cache keeps it cheap).
        "/get-session": false,
        "/sign-in/magic-link": { window: 60, max: 3 },
        "/magic-link/verify": { window: 60, max: 10 },
        "/sign-in/social": { window: 60, max: 10 },
      },
      customStorage: authRateLimitStorage(env),
    },
    advanced: {
      useSecureCookies: secure,
      defaultCookieAttributes: { httpOnly: true, secure, sameSite: "lax", path: "/" },
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      backgroundTasks: { handler: waitUntil },
    },
    databaseHooks: {
      user: {
        create: {
          // Only a verified address can be an admin, so an unverified provider email cannot claim the role.
          before: async (user) => ({
            data: {
              ...user,
              name: cleanName(user.name),
              image: cleanImage(user.image),
              role: user.emailVerified && admins.includes(user.email.toLowerCase()) ? "admin" : "user",
            },
          }),
        },
        update: {
          // Sign-in may refresh a profile: the same limits as on creation.
          before: async (user) => ({
            data: {
              ...user,
              ...("name" in user ? { name: cleanName(user.name) } : {}),
              ...("image" in user ? { image: cleanImage(user.image) } : {}),
            },
          }),
        },
      },
      session: {
        create: {
          // No raw IP address or user agent is kept with a session: only a coarse label ("Chrome on macOS") so an
          // admin can tell a person's sessions apart.
          before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: deviceLabel(session.userAgent) } }),
          after: async (session) => {
            // Promote an existing account whose verified email was added to ADMIN_EMAILS after it signed up.
            if (!admins.length) return;
            await env.DB.prepare(
              `UPDATE "user" SET "role" = 'admin'
               WHERE "id" = ?1 AND "emailVerified" = 1 AND lower("email") IN (SELECT value FROM json_each(?2))
               AND ("role" IS NULL OR "role" != 'admin')`,
            )
              .bind(session.userId, JSON.stringify(admins))
              .run();
          },
        },
      },
    },
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        const created = ctx.context.newSession;
        if (!created) return;
        let provider: string | null = null;
        if (ctx.path === "/magic-link/verify") provider = "email";
        else if (ctx.path === "/callback/:id" || ctx.path === "/oauth2/callback/:providerId") {
          provider = String(ctx.params?.id ?? ctx.params?.providerId ?? "oauth");
        } else if (ctx.path === "/sign-in/social" || ctx.path === "/sign-in/id-token") {
          const body: unknown = ctx.body;
          provider = body && typeof body === "object" && "provider" in body ? String(body.provider) : "oauth";
        }
        if (!provider) return;
        await env.DB.prepare(`INSERT INTO "events" ("type", "userId", "provider", "createdAt") VALUES ('sign_in', ?1, ?2, ?3)`)
          .bind(created.user.id, provider, Date.now())
          .run();
      }),
    },
    plugins: [
      admin({ defaultRole: "user", adminRoles: ["admin"] }),
      magicLink({
        expiresIn: MAGIC_LINK_TTL_SECONDS,
        storeToken: "hashed",
        rateLimit: { window: 60, max: 3 },
        sendMagicLink: async ({ email, url }) => {
          const address = email.toLowerCase();
          const key = await hashKey(env.BETTER_AUTH_SECRET, `magic:${address}`);
          // Ten a day per address, counted for every address alike so the cap reveals nothing about who is an admin.
          if (!(await withinDailyCap(env, `addr:${key}`, MAIL_PER_ADDRESS_DAILY))) throw SEND_FAILED();
          // Without a mail route that reaches everyone, only the admins' addresses get a link. Everyone else gets
          // the same answer as an admin ("a link is on its way" if the address can sign in), so admins can't be listed.
          if (!publicEmail(env) && !admins.includes(address)) return;
          const { success } = await env.EMAIL_LIMITER.limit({ key });
          // Same answer either way: never reveal whether an address is being throttled.
          if (!success) return;
          await deliverMagicLink(env, email, url);
        },
      }),
    ],
  } satisfies BetterAuthOptions;
}

function createAuth(env: Env) {
  return betterAuth(authOptions(env));
}

const instances = new WeakMap<Env, ReturnType<typeof createAuth>>();

/** One Better Auth instance per isolate and env (bindings hold no per-request I/O, so reuse is safe). */
export function getAuth(env: Env) {
  let auth = instances.get(env);
  if (!auth) {
    auth = createAuth(env);
    instances.set(env, auth);
  }
  return auth;
}
