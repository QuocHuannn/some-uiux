import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../src/index";

const ORIGIN = "http://localhost";
let ip = 0;

/** Calls the Worker with some bindings replaced (mail settings), as a deployment with those secrets would see them. */
async function callWith(over: Partial<Env>, path: string, body?: unknown) {
  const ctx = createExecutionContext();
  const headers = new Headers({ "cf-connecting-ip": `192.0.2.${++ip}` });
  if (body !== undefined) {
    headers.set("content-type", "application/json");
    headers.set("origin", ORIGIN);
  }
  const res = await worker.fetch(
    new Request(`${ORIGIN}${path}`, { method: body === undefined ? "GET" : "POST", headers, body: body === undefined ? undefined : JSON.stringify(body) }),
    { ...env, ...over },
    ctx,
  );
  await waitOnExecutionContext(ctx);
  return res;
}

/** Production-like mail settings: no dev outbox, no SMTP, Cloudflare Email Service on the free plan. */
const FREE_PLAN: Partial<Env> = { DEV_OUTBOX: "", SMTP_USER: "", SMTP_PASS: "", EMAIL_ANY_RECIPIENT: "" };
const SMTP: Partial<Env> = {
  ...FREE_PLAN,
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: env.TEST_SMTP_PORT,
  SMTP_USER: "sender@gmail.com",
  SMTP_PASS: "app-password",
};

describe("sign-in email", () => {
  it("reports email sign-in as public only when mail can reach everyone", async () => {
    expect(await (await callWith(FREE_PLAN, "/api/auth/providers")).json()).toEqual({ social: [], magicLink: false, adminEmail: true });
    expect(await (await callWith(SMTP, "/api/auth/providers")).json()).toEqual({ social: [], magicLink: true, adminEmail: true });
    expect(await (await callWith({ ...FREE_PLAN, EMAIL_ANY_RECIPIENT: "1" }, "/api/auth/providers")).json()).toMatchObject({ magicLink: true });
  });

  it("sends only to admin addresses until email is public, with the same answer for everyone", async () => {
    const reader = await callWith(FREE_PLAN, "/api/auth/sign-in/magic-link", { email: "reader@example.com" });
    const admin = await callWith(FREE_PLAN, "/api/auth/sign-in/magic-link", { email: "admin@example.com" });
    expect(reader.status).toBe(200);
    expect(admin.status).toBe(200);
    expect(await reader.json()).toEqual(await admin.json());
    // Only the admin's address was counted against the service's daily budget, i.e. actually sent.
    const sent = await env.DB.prepare(`SELECT "count" FROM "mail_quota" WHERE "key" = 'global'`).first<{ count: number }>();
    expect(sent?.count).toBe(1);
  });

  it("fails closed once the service's daily budget is spent", async () => {
    const capped = { ...FREE_PLAN, MAIL_DAILY_CAP: "1" };
    // The previous test already spent today's one email.
    const res = await callWith(capped, "/api/auth/sign-in/magic-link", { email: "ops@example.com" });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: "EMAIL_SEND_FAILED" });
  });

  it("sends the link by SMTP when SMTP secrets are set", async () => {
    const res = await callWith(SMTP, "/api/auth/sign-in/magic-link", { email: "smtp-reader@example.com", callbackURL: "/docs" });
    expect(res.status).toBe(200);
    const inbox = (await (await fetch(env.TEST_SMTP_INBOX)).json()) as { user: string; pass: string; from: string; to: string[]; data: string }[];
    const mail = inbox.find((m) => m.to.some((t) => t.includes("smtp-reader@example.com")));
    expect(mail).toBeDefined();
    expect(mail!.user).toBe("sender@gmail.com");
    expect(mail!.pass).toBe("app-password");
    expect(mail!.from).toContain("sender@gmail.com");
    expect(mail!.data).toMatch(/^From: .*some-uiux.*sender@gmail\.com/m);
    expect(mail!.data).toMatch(/^Subject: Your sign-in link for some-uiux/m);
    // The link survives the transfer encoding (soft line breaks removed, =3D decoded).
    const body = mail!.data.replace(/=\r\n/g, "").replace(/=3D/g, "=");
    expect(body).toContain(`${ORIGIN}/api/sign-in/confirm?token=`);
  });

  it("refuses SMTP without implicit TLS to a remote host", async () => {
    const res = await callWith({ ...SMTP, SMTP_HOST: "smtp.example.com", SMTP_PORT: "587" }, "/api/auth/sign-in/magic-link", { email: "starttls@example.com" });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: "EMAIL_SEND_FAILED" });
  });

  it("answers 503 EMAIL_SEND_FAILED when the SMTP server cannot be reached", async () => {
    const res = await callWith({ ...SMTP, SMTP_PORT: "1" }, "/api/auth/sign-in/magic-link", { email: "unreachable@example.com" });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: "EMAIL_SEND_FAILED" });
  });
});
