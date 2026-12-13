import { REPO_URL } from "@/lib/site";

/**
 * Where the auth Worker lives, e.g. "/api/auth" (same origin in production). Unset: the sign-in gate is off and code
 * copies straight away (local dev, forks, previews).
 */
const BUILD_AUTH_URL = (process.env.NEXT_PUBLIC_AUTH_URL ?? "").replace(/\/+$/, "");
/** The build turned the gate on: server markup may reserve room for the account control. */
export const AUTH_IN_BUILD = BUILD_AUTH_URL !== "";

/** Development only: `?auth=http://localhost:8787/api/auth` points this tab at a local Worker; `?auth=off` clears it. */
const DEV_KEY = "su-auth-url-dev";

/** The auth base URL for this page, or "" when the gate is off. Read on the client only. */
export function authUrl(): string {
  if (BUILD_AUTH_URL) return BUILD_AUTH_URL;
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return "";
  try {
    const param = new URLSearchParams(window.location.search).get("auth");
    if (param === "off") sessionStorage.removeItem(DEV_KEY);
    else if (param && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(param)) sessionStorage.setItem(DEV_KEY, param.replace(/\/+$/, ""));
    return sessionStorage.getItem(DEV_KEY) ?? "";
  } catch {
    return "";
  }
}

/** The API root next to the auth routes ("/api/auth" → "/api"): events and the admin API. */
export function apiUrl(): string {
  return authUrl().replace(/\/auth$/, "");
}

/** The repository the star prompt points at, as "owner/name". */
export const STAR_REPO = REPO_URL.replace(/^https:\/\/github\.com\//, "").replace(/\/+$/, "");
export const STAR_REPO_URL = `https://github.com/${STAR_REPO}`;
