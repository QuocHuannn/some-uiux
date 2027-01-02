/**
 * Anonymous daily totals: that a page was opened or a command copied, never who did it (auth/src/hits.ts keeps one number
 * a day). No cookie is set or sent. What this tab has already counted is remembered in the tab itself, so a reload is not
 * a second visit. Off without the auth Worker, and for browsers that ask not to be tracked (Global Privacy Control).
 */
import type { AuthUser, CopyKind } from "./auth/client";
import { apiUrl, authUrl } from "./auth/config";
import { isAdmin, sessionReady } from "./auth/store";

/** The kinds of page a visit can come from, matching the Worker's list. */
export type HitSource = "home" | "start" | "kit" | "news" | "templates" | "docs" | "other" | "direct" | "outside";

export type Hit =
  | { type: "item_view" | "item_command" | "item_prompt" | "kit_share" | "kit_report"; key: string }
  | { type: "kit_view"; key: string; detail: HitSource }
  | { type: "start_view"; detail: HitSource }
  | { type: "start_pick" }
  | { type: "gate_shown"; key: string; detail: CopyKind }
  | { type: "kit_vote"; key: string; detail: string };

/** Whether visits are counted here. Frames (a kit's live preview) and scripted browsers are not visits. */
export function counting(): boolean {
  if (typeof window === "undefined" || window.top !== window || navigator.webdriver || !authUrl()) return false;
  return !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
}

const COUNTED = "su-counted";
let counted: Set<string> | undefined;
/** True the first time this tab asks for `id`. */
function firstTime(id: string): boolean {
  if (!counted) {
    counted = new Set();
    try {
      counted = new Set(JSON.parse(sessionStorage.getItem(COUNTED) ?? "[]"));
    } catch {
      /* storage blocked: this page load only */
    }
  }
  if (counted.has(id)) return false;
  counted.add(id);
  try {
    sessionStorage.setItem(COUNTED, JSON.stringify([...counted]));
  } catch {
    /* as above */
  }
  return true;
}

const send = (body: object, credentials: RequestCredentials) =>
  void fetch(`${apiUrl()}/hits`, { method: "POST", credentials, keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});

/** Counts one thing, once a tab. Never throws, and leaves the admins' own visits out. */
export function hit(what: Hit): void {
  if (!counting()) return;
  const key = "key" in what ? what.key : "";
  // Where a visit came from does not make it another visit; another kind of copy, or another vote, does.
  const kind = what.type === "gate_shown" || what.type === "kit_vote" ? what.detail : "";
  if (!firstTime(`${what.type}|${key}|${kind}`)) return;
  void sessionReady().then(({ user }) => {
    if (!isAdmin(user)) send(what, "omit");
  });
}

/** The kind of page at an address. */
function pageKind(path: string): HitSource {
  if (path === "/") return "home";
  if (/^\/(start|kits|kits\/for\/[^/]+)\/?$/.test(path)) return "start";
  if (path.startsWith("/kits/")) return "kit";
  if (path.startsWith("/docs/whats-new")) return "news";
  if (/^\/templates(\/|$)/.test(path)) return "templates";
  if (/^\/docs(\/|$)/.test(path)) return "docs";
  return "other";
}

const samePath = (a: string, b: string) => a.replace(/\/$/, "") === b.replace(/\/$/, "");
let here: string | null = null;
let before: string | null = null;
/** Called with every page this tab shows (VisitTrail): moving inside the site leaves `document.referrer` as it was. */
export function visited(path: string): void {
  if (here !== null && samePath(here, path)) return;
  before = here;
  here = path;
}

/** The kind of page that led to this one. A page's own effects may run before or after `visited` has its address. */
function cameFrom(): HitSource {
  const last = here !== null && samePath(here, window.location.pathname) ? before : here;
  if (last !== null) return pageKind(last);
  if (!document.referrer) return "direct";
  const from = new URL(document.referrer);
  return from.origin === window.location.origin ? pageKind(from.pathname) : "outside";
}

/** Counts a visit to an item's page, a kit's page (`kit-<id>`) or the list of kits. */
export function countVisit(type: "item_view" | "kit_view" | "start_view", key?: string): void {
  if (!counting()) return;
  if (type === "start_view") return hit({ type, detail: cameFrom() });
  if (!key) return;
  if (type === "item_view") return hit({ type, key });
  const detail = cameFrom();
  hit({ type, key, detail });
  if (detail === "start") hit({ type: "start_pick" });
}

const SIGNED_UP = "su-signup-counted";
const DAY_MS = 86_400_000;
/**
 * Counts a new account once a browser, by the kind of page it was made on: signing in leads back to the page that asked.
 * The one hit that sends the session, because the Worker decides whether the account is minutes old; whose is not kept.
 */
export function countSignUp(user: AuthUser): void {
  if (!counting() || isAdmin(user) || !user.createdAt || Date.now() - Date.parse(user.createdAt) > DAY_MS) return;
  try {
    if (localStorage.getItem(SIGNED_UP)) return;
    localStorage.setItem(SIGNED_UP, "1");
  } catch {
    return;
  }
  send({ type: "sign_up", detail: pageKind(window.location.pathname) }, "include");
}
