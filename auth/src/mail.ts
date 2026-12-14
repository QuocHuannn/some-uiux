import { WorkerMailer } from "worker-mailer";

export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** SMTP is on once a user and password are stored (host, port and sender have defaults). */
export function smtpConfigured(env: Env): boolean {
  return !!env.SMTP_USER?.trim() && !!env.SMTP_PASS?.trim();
}

/**
 * Whether a sign-in email can reach any reader: through SMTP, through Cloudflare Email Service on a plan that sends to
 * any recipient (EMAIL_ANY_RECIPIENT=1, Workers Paid), or the local dev outbox. Otherwise Cloudflare's free plan only
 * reaches the account's verified addresses, so email sign-in is kept for ADMIN_EMAILS.
 */
export function publicEmail(env: Env): boolean {
  return env.DEV_OUTBOX === "1" || smtpConfigured(env) || env.EMAIL_ANY_RECIPIENT === "1";
}

/** "some-uiux <a@b.c>" or a bare address → name and address. */
function parseFrom(value: string, fallbackName: string): { name: string; email: string } {
  const m = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].replace(/^"|"$/g, "") || fallbackName, email: m[2].trim() } : { name: fallbackName, email: value.trim() };
}

/** Sign-in emails allowed per UTC day for the whole service: below the provider's own quota. */
export function dailyMailCap(env: Env): number {
  const set = Number.parseInt(env.MAIL_DAILY_CAP ?? "", 10);
  return Number.isFinite(set) && set > 0 ? set : smtpConfigured(env) ? 400 : 200;
}

/** Sends one email by SMTP when configured, else through the Cloudflare Email Service binding. Throws on failure. */
export async function sendMail(env: Env, mail: Mail): Promise<void> {
  const replyTo = env.REPLY_TO?.trim();
  if (smtpConfigured(env)) {
    const user = env.SMTP_USER.trim();
    const host = env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const port = Number(env.SMTP_PORT?.trim() || 465);
    // Implicit TLS (465) only: on a STARTTLS port an on-path attacker could strip the upgrade and read the password.
    // A server on this machine (tests, local dev) may speak plain SMTP.
    const local = host === "127.0.0.1" || host === "localhost";
    if (port !== 465 && !local) throw new Error(`SMTP port ${port} refused: use 465 (implicit TLS)`);
    await WorkerMailer.send(
      {
        host,
        port,
        secure: port === 465,
        startTls: false,
        credentials: { username: user, password: env.SMTP_PASS.trim() },
        authType: ["plain", "login"],
        socketTimeoutMs: 15_000,
        responseTimeoutMs: 15_000,
      },
      { from: parseFrom(env.SMTP_FROM?.trim() || user, "some-uiux"), ...(replyTo ? { reply: replyTo } : {}), to: mail.to, subject: mail.subject, html: mail.html, text: mail.text },
    );
    return;
  }
  await env.EMAIL.send({ to: mail.to, from: { email: env.EMAIL_FROM, name: "some-uiux" }, ...(replyTo ? { replyTo } : {}), subject: mail.subject, html: mail.html, text: mail.text });
}
