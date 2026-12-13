import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";

const ORIGIN = "http://localhost";
const GH_ENV: Env = { ...env, GITHUB_CLIENT_ID: "gh-id", GITHUB_CLIENT_SECRET: "gh-secret" };
let ip = 0;

/** What GitHub's API answers for the signed-in GitHub user in this test. */
interface GithubUser {
  id: number;
  email: string;
  verified: boolean;
  name?: string;
  avatar?: string;
}

/** Answers GitHub's token, user and emails endpoints; every other request goes out as usual. */
function stubGithub(user: GithubUser) {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith("https://github.com/login/oauth/access_token")) {
      return Response.json({ access_token: "gh-token", token_type: "bearer", scope: "read:user,user:email" });
    }
    if (url === "https://api.github.com/user") {
      return Response.json({ id: user.id, login: `gh${user.id}`, name: user.name ?? "GitHub User", email: user.email, avatar_url: user.avatar ?? "https://avatars.githubusercontent.com/u/1" });
    }
    if (url === "https://api.github.com/user/emails") {
      return Response.json([{ email: user.email, primary: true, verified: user.verified, visibility: "public" }]);
    }
    return real(input, init);
  });
}

async function call(path: string, init: RequestInit & { cookie?: string } = {}) {
  const headers = new Headers(init.headers);
  headers.set("cf-connecting-ip", `198.18.0.${++ip}`);
  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.body) {
    if (!headers.has("content-type")) headers.set("content-type", "application/json");
    headers.set("origin", ORIGIN);
  }
  const ctx = createExecutionContext();
  const res = await worker.fetch(new Request(`${ORIGIN}${path}`, { ...init, headers, redirect: "manual" }), GH_ENV, ctx);
  await waitOnExecutionContext(ctx);
  return res;
}

const cookiesOf = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");

/** Starts a GitHub sign-in and comes back through the callback as GitHub would. */
async function githubSignIn(): Promise<Response> {
  const start = await call("/api/auth/sign-in/social", { method: "POST", body: JSON.stringify({ provider: "github", callbackURL: "/docs" }) });
  expect(start.status).toBe(200);
  const { url } = (await start.json()) as { url: string };
  const state = new URL(url).searchParams.get("state");
  expect(state).toBeTruthy();
  return call(`/api/auth/callback/github?code=gh-code&state=${encodeURIComponent(state!)}`, { cookie: cookiesOf(start) });
}

/** A verified user made through the magic link (the dev outbox), as an admin or reader would be. */
async function verifiedUser(email: string): Promise<string> {
  await call("/api/auth/sign-in/magic-link", { method: "POST", body: JSON.stringify({ email }) });
  const out = await call(`/api/_dev/outbox?email=${encodeURIComponent(email)}`);
  const link = new URL(((await out.json()) as { url: string }).url);
  const res = await call("/api/sign-in/confirm", {
    method: "POST",
    headers: { origin: ORIGIN, "content-type": "application/x-www-form-urlencoded" },
    body: link.searchParams.toString(),
  });
  expect(res.status).toBe(302);
  const row = await env.DB.prepare(`SELECT "id" FROM "user" WHERE "email" = ?1 AND "emailVerified" = 1`).bind(email).first<{ id: string }>();
  return row!.id;
}

afterEach(() => vi.restoreAllMocks());

describe("GitHub sign-in", () => {
  it("does not link a GitHub account whose email GitHub has not verified to an existing account", async () => {
    const adminId = await verifiedUser("admin@example.com");
    stubGithub({ id: 101, email: "admin@example.com", verified: false });
    const res = await githubSignIn();
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toMatch(/error=account_not_linked/);
    expect(res.headers.getSetCookie().some((c) => /session_token=[^;]{10,}/.test(c))).toBe(false);
    const linked = await env.DB.prepare(`SELECT count(*) AS n FROM "account" WHERE "userId" = ?1 AND "providerId" = 'github'`).bind(adminId).first<{ n: number }>();
    expect(linked?.n).toBe(0);
  });

  it("links when GitHub has verified the same email", async () => {
    const id = await verifiedUser("linked@example.com");
    stubGithub({ id: 102, email: "linked@example.com", verified: true });
    const res = await githubSignIn();
    expect(res.headers.getSetCookie().some((c) => /session_token=[^;]{10,}/.test(c))).toBe(true);
    const linked = await env.DB.prepare(`SELECT count(*) AS n FROM "account" WHERE "userId" = ?1 AND "providerId" = 'github'`).bind(id).first<{ n: number }>();
    expect(linked?.n).toBe(1);
  });

  it("keeps a new user's name short and drops pictures from hosts other than GitHub's and Google's", async () => {
    stubGithub({ id: 103, email: "new-gh@example.com", verified: true, name: "G".repeat(300), avatar: "https://tracker.example/pixel.png" });
    const res = await githubSignIn();
    expect(res.headers.getSetCookie().some((c) => /session_token=[^;]{10,}/.test(c))).toBe(true);
    const user = await env.DB.prepare(`SELECT length("name") AS n, "image" FROM "user" WHERE "email" = 'new-gh@example.com'`).first<{ n: number; image: string | null }>();
    expect(user).toEqual({ n: 100, image: null });
    // A sign-in event names the provider.
    const ev = await env.DB.prepare(`SELECT "provider" FROM "events" e JOIN "user" u ON u."id" = e."userId" WHERE u."email" = 'new-gh@example.com'`).first();
    expect(ev).toEqual({ provider: "github" });
  });
});
