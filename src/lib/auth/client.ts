import { apiUrl, authUrl } from "./config";

/** The signed-in user as the auth Worker returns it. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
  createdAt?: string;
}

/** Sign-in methods the Worker can offer right now. */
export interface AuthProviders {
  /** Social providers with credentials: a button each. */
  social: ("github" | "google")[];
  /** Email sign-in reaches every reader. */
  magicLink: boolean;
  /** Email sign-in for the admins' own addresses (always, even before it is public). */
  adminEmail?: boolean;
}

/** What was copied, matching the Worker's list. The last two are of a style kit (item `kit-<id>`). */
export type CopyKind = "source" | "example" | "file" | "prompt" | "markdown" | "ai_handoff" | "kit_prompt" | "kit_command";

export type TrackEvent = { type: "copy_code"; item: string; kind: CopyKind } | { type: "star_prompt_shown" } | { type: "star_prompt_clicked" };

/** An error with the Worker's status and code, for messages the UI can act on (429, EMAIL_SEND_FAILED…). */
export class AuthRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: init?.body ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
  });
  if (!res.ok) {
    let body: { code?: string; message?: string; error?: string } = {};
    try {
      body = await res.json();
    } catch {
      /* not JSON */
    }
    throw new AuthRequestError(res.status, body.code ?? body.error, body.message ?? `Request failed (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  const type = res.headers.get("content-type") ?? "";
  return (type.includes("json") ? res.json() : res.text()) as Promise<T>;
}

export async function fetchSession(): Promise<AuthUser | null> {
  const data = await request<{ user: AuthUser } | null>(`${authUrl()}/get-session`);
  return data?.user ?? null;
}

export function fetchProviders(): Promise<AuthProviders> {
  return request<AuthProviders>(`${authUrl()}/providers`);
}

/** Where sign-in errors land: the account page explains them. */
function errorURL(): string {
  return `${window.location.origin}/account`;
}

/** Starts a Google or GitHub sign-in: the browser leaves for the provider and comes back to this page. */
export async function signInSocial(provider: "github" | "google"): Promise<void> {
  const here = window.location.href;
  const { url } = await request<{ url: string }>(`${authUrl()}/sign-in/social`, {
    method: "POST",
    body: JSON.stringify({ provider, callbackURL: here, newUserCallbackURL: here, errorCallbackURL: errorURL() }),
  });
  window.location.assign(url);
}

/** Emails a one-time sign-in link that brings the reader back to this page. */
export async function sendMagicLink(email: string): Promise<void> {
  const here = window.location.href;
  await request(`${authUrl()}/sign-in/magic-link`, {
    method: "POST",
    body: JSON.stringify({ email, callbackURL: here, newUserCallbackURL: here, errorCallbackURL: errorURL() }),
  });
}

export async function signOut(): Promise<void> {
  await request(`${authUrl()}/sign-out`, { method: "POST", body: "{}" });
}

/** Deletes the signed-in account with its sessions, linked sign-ins and events. Needs a session under a day old. */
export async function deleteAccount(): Promise<void> {
  await request(`${authUrl()}/delete-user`, { method: "POST", body: "{}" });
}

/** Records a product event for the signed-in user. Never throws: tracking must not break a copy. */
export function track(event: TrackEvent): void {
  if (!authUrl()) return;
  void fetch(`${apiUrl()}/events`, {
    method: "POST",
    credentials: "include",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(event),
  }).catch(() => {});
}

/** GET from the role-checked admin API (`/api/admin/...`). */
export function adminGet<T>(path: string): Promise<T> {
  return request<T>(`${apiUrl()}/admin${path}`);
}

/** The admin API's CSV export address, for a download link. */
export function adminExportUrl(table: "users" | "events", params: Record<string, string> = {}): string {
  const q = new URLSearchParams({ table, ...params });
  return `${apiUrl()}/admin/export?${q}`;
}

/** DELETE on the role-checked admin API, e.g. `/sessions/<id>` to sign one session out. Resolves on 204. */
export function adminDelete(path: string): Promise<void> {
  return request<void>(`${apiUrl()}/admin${path}`, { method: "DELETE", headers: { Accept: "application/json" } });
}

export type AdminActionName = "ban-user" | "unban-user" | "revoke-user-sessions" | "remove-user" | "set-role";

/** The body of a Better Auth admin action. Ban: `banReason` is optional and `banExpiresIn` is in seconds (left out: permanent). */
export interface AdminActionBody {
  userId: string;
  role?: "admin" | "user";
  banReason?: string;
  banExpiresIn?: number;
}

/** Better Auth's admin actions: ban-user, unban-user, revoke-user-sessions, remove-user, set-role. */
export function adminAction(action: AdminActionName, body: AdminActionBody): Promise<unknown> {
  return request(`${authUrl()}/admin/${action}`, { method: "POST", body: JSON.stringify(body) });
}
