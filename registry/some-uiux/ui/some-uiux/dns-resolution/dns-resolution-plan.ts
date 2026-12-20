/** The lookup story as a pure function of time: which message is drawn how far, what the cache holds, what the header says. */

export type DnsPeer = "browser" | "resolver" | "root" | "tld" | "authority";
export const DNS_PEERS: DnsPeer[] = ["browser", "resolver", "root", "tld", "authority"];

export interface DnsMessage {
  from: DnsPeer;
  to: DnsPeer;
  /** "ask" is a question (solid), "refer" points elsewhere (dashed), "answer" carries the address. */
  kind: "ask" | "refer" | "answer";
  text: string;
  /** Step that draws it. */
  step: number;
  /** Draw window inside its step, in ms at speed 1. */
  from_ms: number;
  to_ms: number;
  /** After the "later" divider: the second lookup. */
  later?: boolean;
}

export interface DnsText {
  domain: string;
  /** Last label with a leading dot, e.g. ".garden". */
  tld: string;
  /** Registered name, e.g. "fernhill.garden". */
  zone: string;
  /** Host the TLD refers to. */
  nameserver: string;
  address: string;
  /** TTL in words, e.g. "15 min". */
  ttlText: string;
}

/** Step lengths in ms at speed 1. */
export const DNS_DURATIONS = [1500, 2200, 2200, 2400, 2000, 4200];
/** The last step fades the conversation out over its final ms so the loop starts clean. */
export const DNS_FADE = 500;

export function dnsMessages(t: DnsText): DnsMessage[] {
  return [
    { from: "browser", to: "resolver", kind: "ask", text: `${t.domain}?`, step: 0, from_ms: 200, to_ms: 900 },
    { from: "resolver", to: "root", kind: "ask", text: `Who runs ${t.tld}?`, step: 1, from_ms: 100, to_ms: 800 },
    { from: "root", to: "resolver", kind: "refer", text: `Ask the ${t.tld} servers`, step: 1, from_ms: 1100, to_ms: 1800 },
    { from: "resolver", to: "tld", kind: "ask", text: `Who runs ${t.zone}?`, step: 2, from_ms: 100, to_ms: 800 },
    { from: "tld", to: "resolver", kind: "refer", text: `Ask ${t.nameserver}`, step: 2, from_ms: 1100, to_ms: 1800 },
    { from: "resolver", to: "authority", kind: "ask", text: `${t.domain}?`, step: 3, from_ms: 100, to_ms: 900 },
    { from: "authority", to: "resolver", kind: "answer", text: `${t.address} · TTL ${t.ttlText}`, step: 3, from_ms: 1200, to_ms: 2000 },
    { from: "resolver", to: "browser", kind: "answer", text: t.address, step: 4, from_ms: 100, to_ms: 800 },
    { from: "browser", to: "resolver", kind: "ask", text: `${t.domain}?`, step: 5, from_ms: 700, to_ms: 1000, later: true },
    { from: "resolver", to: "browser", kind: "answer", text: `${t.address}, cached`, step: 5, from_ms: 1150, to_ms: 1450, later: true },
  ];
}

export interface DnsFrame {
  /** Per message: drawn share 0–1 and whether it belongs to the current step (full colour) or an earlier one. */
  messages: { p: number; current: boolean }[];
  /** Opacity of the whole conversation (fades before the loop) and of the "later" divider. */
  fade: number;
  later: number;
  /** Peers taking part in the message being drawn. */
  active: DnsPeer[];
  /** Header: the counting lookup time, then the result. */
  header: { kind: "idle" | "resolving" | "connected" | "cached"; ms: number };
  /** Cache: empty, or holding the record with this share of its TTL left. */
  cache: { held: boolean; left: number; hit: boolean };
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Simulated wait before the second lookup, as a share of the TTL. */
const LATER_SHARE = 0.27;

export function dnsFrame(at: number, starts: readonly number[], total: number, msgs: readonly DnsMessage[], timing: { lookupMs: number; cachedMs: number }, fadeOut: boolean): DnsFrame {
  let i = 0;
  while (i + 1 < starts.length && at >= starts[i + 1]!) i += 1;
  const e = at - (starts[i] ?? 0);
  const last = starts.length - 1;
  const stepEnd = (starts[i + 1] ?? total) - (starts[i] ?? 0);

  const messages = msgs.map((m) => {
    if (m.step < i) return { p: 1, current: false };
    if (m.step > i) return { p: 0, current: false };
    return { p: ease(clamp01((e - m.from_ms) / (m.to_ms - m.from_ms))), current: true };
  });
  const drawing = msgs.findIndex((m, k) => m.step === i && messages[k]!.p > 0 && messages[k]!.p < 1);
  const lastDrawn = msgs.reduce((acc, m, k) => (m.step === i && messages[k]!.p > 0 ? k : acc), -1);
  const focus = msgs[drawing >= 0 ? drawing : lastDrawn];
  const active = focus ? [focus.from, focus.to] : i === 0 ? (["browser"] as DnsPeer[]) : [];

  // Lookup time counts from the first question to the browser receiving the address.
  const first = msgs[0]!;
  const arrive = msgs.find((m) => m.to === "browser" && !m.later)!;
  const t0 = (starts[first.step] ?? 0) + first.from_ms;
  const t1 = (starts[arrive.step] ?? 0) + arrive.to_ms;
  const second = msgs.find((m) => m.later && m.to === "browser");
  const t2 = second ? (starts[second.step] ?? 0) + second.to_ms : Infinity;
  let header: DnsFrame["header"] = { kind: "idle", ms: 0 };
  if (at >= t2) header = { kind: "cached", ms: timing.cachedMs };
  else if (at >= t1) header = { kind: "connected", ms: timing.lookupMs };
  else if (at >= t0) header = { kind: "resolving", ms: Math.round(timing.lookupMs * clamp01((at - t0) / (t1 - t0))) };

  // The record is stored when the nameserver's answer reaches the resolver.
  const store = msgs.find((m) => m.kind === "answer" && m.to === "resolver");
  const tStore = store ? (starts[store.step] ?? 0) + store.to_ms : Infinity;
  const tLater = starts[last] ?? Infinity;
  let left = 1;
  if (at >= tLater) left = 1 - LATER_SHARE * ease(clamp01((at - tLater) / 600)) - 0.04 * clamp01((at - tLater - 600) / Math.max(1, stepEnd - 600));
  else if (at >= tStore) left = 1 - 0.02 * clamp01((at - tStore) / 2400);
  const hitAt = second ? (starts[second.step] ?? 0) + second.from_ms + 250 : Infinity;

  const fade = fadeOut && i === last ? 1 - clamp01((e - (stepEnd - DNS_FADE)) / DNS_FADE) : 1;
  const later = i === last ? clamp01(e / 300) : 0;
  return { messages, fade, later, active, header, cache: { held: at >= tStore, left, hit: at >= hitAt } };
}

/** Splits a domain into what the chain needs. */
export function dnsParts(domain: string): { tld: string; zone: string } {
  const labels = domain.split(".").filter(Boolean);
  const tld = `.${labels[labels.length - 1] ?? domain}`;
  const zone = labels.slice(-2).join(".") || domain;
  return { tld, zone };
}

/** "900" → "15 min", "45" → "45 s", "7200" → "2 h". */
export function ttlWords(s: number): string {
  if (s >= 3600 && s % 3600 === 0) return `${s / 3600} h`;
  if (s >= 60 && s % 60 === 0) return `${s / 60} min`;
  return `${s} s`;
}

/** Seconds as m:ss (or h:mm:ss). */
export function clockOf(s: number): string {
  const v = Math.max(0, Math.round(s));
  const h = Math.floor(v / 3600);
  const m = Math.floor((v % 3600) / 60);
  const ss = String(v % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}
