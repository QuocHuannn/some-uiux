import { exports } from "cloudflare:workers";
import { expect } from "vitest";

export const ORIGIN = "http://localhost";
let ipSeq = 0;

/** Each call gets its own client IP unless one is given, so per-IP limits only bite where a test means them to. */
export function call(path: string, init: RequestInit & { cookie?: string; ip?: string } = {}) {
  const headers = new Headers(init.headers);
  headers.set("cf-connecting-ip", init.ip ?? `198.51.100.${++ipSeq % 250}`);
  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.method && init.method !== "GET" && !headers.has("origin")) headers.set("origin", ORIGIN);
  if (typeof init.body === "string" && !headers.has("content-type")) headers.set("content-type", "application/json");
  return exports.default.fetch(new Request(`${ORIGIN}${path}`, { ...init, headers, redirect: "manual" }));
}

/** The link "emailed" to an address (dev outbox): the confirm page's address. */
export async function linkFor(email: string): Promise<URL> {
  const outbox = await call(`/api/_dev/outbox?email=${encodeURIComponent(email)}`);
  expect(outbox.status).toBe(200);
  return new URL(((await outbox.json()) as { url: string }).url);
}

/** Presses the confirm page's button for an emailed link (a same-origin form post). */
export function confirm(link: URL, init: { cookie?: string } = {}) {
  const form = new URLSearchParams(link.searchParams);
  return call("/api/sign-in/confirm", {
    method: "POST",
    cookie: init.cookie,
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
}

/** Full magic-link sign-in: request the link, open the confirm page, press its button, return the session cookie. */
export async function signIn(email: string, name?: string): Promise<{ cookie: string; setCookie: string; location: string | null }> {
  const res = await call("/api/auth/sign-in/magic-link", { method: "POST", body: JSON.stringify({ email, name, callbackURL: "/docs" }) });
  expect(res.status).toBe(200);
  const link = await linkFor(email);
  expect(link.pathname).toBe("/api/sign-in/confirm");
  // Opening the link (as a mail scanner would) shows the button and signs nobody in.
  const page = await call(link.pathname + link.search);
  expect(page.status).toBe(200);
  expect(page.headers.get("set-cookie")).toBeNull();
  expect(await page.text()).toContain('action="/api/sign-in/confirm"');
  // "no-referrer" would make browsers send `Origin: null` on the button's POST, which the origin check refuses.
  expect(page.headers.get("referrer-policy")).toBe("same-origin");
  const verify = await confirm(link);
  expect(verify.status).toBe(302);
  const setCookie = verify.headers.get("set-cookie") ?? "";
  const token = setCookie.match(/better-auth\.session_token=[^;]+/)?.[0];
  expect(token).toBeTruthy();
  return { cookie: token!, setCookie, location: verify.headers.get("location") };
}

export async function sessionOf(cookie: string) {
  const res = await call("/api/auth/get-session", { cookie });
  return (await res.json()) as { user: { id: string; email: string; role: string } } | null;
}
