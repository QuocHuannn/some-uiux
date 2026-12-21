/** @registry part-of="auth-card" */
/**
 * Pure helpers for the Auth block. No auth library here: the app maps its own errors to AuthResult.
 */

/** What the app's callbacks resolve to. `kind` picks the message style; `retryAfterS` drives a countdown. */
export type AuthResult =
  | { ok: true }
  | { ok: false; error: string; kind?: AuthErrorKind; retryAfterS?: number };

export type AuthErrorKind = "invalid" | "expired" | "locked" | "rate-limit" | "network" | "unknown";

/** Built-in OAuth providers (mark and name come with the social-button item). */
export { PROVIDER_NAME, SOCIAL_PROVIDERS, type SocialProvider } from "../../social-button/social-utils";

/** sign-in: email first. sign-up: also asks for a name (optional) and shows the terms line. */
export type AuthMode = "sign-in" | "sign-up";

/** What the email carries: a code to type, a link to click, or both. "password": no email, an email-first password step. */
export type AuthDelivery = "code" | "link" | "both" | "password";

/** The account an email belongs to, shown on the password step so people see who they are signing in as. */
export interface AuthAccount {
  name?: string;
  /** A photo URL. Without it the chip shows the initials of the name, or of the email. */
  avatar?: string;
}

/**
 * The identity provider an email's domain signs in with. `onLookup` returns it to route the email to single sign-on
 * instead of a password: `name` is what people know it by ("Harbor Directory"), `detail` a line under it.
 */
export interface AuthSso {
  name: string;
  /** Default: "Everyone at @<domain> signs in here." */
  detail?: string;
  /** Lets people use a password instead (needs `onPassword`). Leave false when the domain enforces SSO. */
  allowPassword?: boolean;
}

/**
 * What `onLookup` resolves to: the account (or nothing to show), an `sso` provider that takes over sign-in, or an
 * error such as "No account uses this email".
 */
export type AuthLookupResult = { ok: true; account?: AuthAccount; sso?: AuthSso } | Extract<AuthResult, { ok: false }>;

/** The part after the @, lower-cased, for "Everyone at @harbor.example". Empty when there is none. */
export function emailDomain(email: string): string {
  const at = email.trim().lastIndexOf("@");
  return at === -1 ? "" : email.trim().slice(at + 1).toLowerCase();
}

/** Up to two initials for the account chip: from the name, else from the part of the email before the @. */
export function accountInitials(account: AuthAccount | null | undefined, email: string): string {
  const source = account?.name?.trim() || email.trim().split("@")[0] || "?";
  const words = source.split(/[\s._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : source.slice(0, 1);
  return letters.toUpperCase();
}

/** The first word of a name, for "Hello again, Ines". Empty when there is no name. */
export function firstName(account: AuthAccount | null | undefined): string {
  return account?.name?.trim().split(/\s+/)[0] ?? "";
}

/** Sign-up names: trimmed, inner spaces collapsed, at most 80 characters. Empty is allowed (the field is optional). */
export function cleanName(s: string): string {
  return s.replace(/\s+/g, " ").trim().slice(0, 80);
}

/** The webmail inbox for an address, for an "Open Gmail" style shortcut on the link step. Null for unknown domains. */
export function inboxFor(email: string): { label: string; href: string } | null {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  if (domain === "gmail.com" || domain === "googlemail.com") return { label: "Open Gmail", href: "https://mail.google.com/mail/u/0/#inbox" };
  if (/^(outlook|hotmail|live|msn)\./.test(domain)) return { label: "Open Outlook", href: "https://outlook.live.com/mail/0/" };
  if (domain === "yahoo.com") return { label: "Open Yahoo Mail", href: "https://mail.yahoo.com/" };
  if (domain === "icloud.com" || domain === "me.com") return { label: "Open iCloud Mail", href: "https://www.icloud.com/mail" };
  if (domain === "proton.me" || domain === "protonmail.com") return { label: "Open Proton Mail", href: "https://mail.proton.me/" };
  return null;
}

/** Lenient on purpose: the server decides. Catches typos like a missing @ or domain. */
export function isEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
}

/** "45s", "1:05". */
export function formatCountdown(s: number): string {
  const n = Math.max(0, Math.ceil(s));
  return n < 60 ? `${n}s` : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}

/** Only digits, at most `length`. */
export function cleanCode(s: string, length = 6): string {
  return s.replace(/\D/g, "").slice(0, length);
}

/** A thrown error (offline, CORS, 500 HTML) as an AuthResult, so the card never gets stuck loading. */
export async function settle<R extends AuthResult | AuthLookupResult = AuthResult>(p: Promise<R>): Promise<R | Extract<AuthResult, { ok: false }>> {
  try {
    return await p;
  } catch (e) {
    return { ok: false, kind: "network", error: e instanceof Error && e.message ? e.message : "Could not reach the server. Check your connection and try again." };
  }
}
