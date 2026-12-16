/*
 * Webhook Tester data: types, the sample events and log, signing (Standard Webhooks: base64 HMAC SHA-256 over
 * `${id}.${timestamp}.${body}`), JSON checks and the simulated endpoint used when no `onSend` is passed.
 */

export interface WebhookEventSample {
  /** Event type, e.g. "parcel.delivered". */
  type: string;
  /** Loaded into the editor when the type is picked: an object is pretty printed, a string is kept as it is. */
  payload: unknown;
}

/** What the card hands to `onSend`: everything your server needs to repeat the POST byte for byte. */
export interface SignedTestEvent {
  endpoint: string;
  eventType: string;
  /** The message id, also sent as `<prefix>-id`. */
  id: string;
  /** Unix seconds, also sent as `<prefix>-timestamp`. */
  signedAt: number;
  /** `v1,<base64>`, also sent as `<prefix>-signature`. */
  signature: string;
  headers: Record<string, string>;
  body: string;
}

/** What came back. `status: 0` means no response at all; put the reason in `error`. */
export interface EndpointReply {
  status: number;
  /** Round trip in milliseconds. */
  ms: number;
  headers?: Record<string, string>;
  body?: string;
  error?: string;
}

export interface TestDelivery {
  id: string;
  eventType: string;
  /** When it was sent: an ISO string without a zone is read as local time, so server and browser print the same. */
  at: string;
  request: SignedTestEvent;
  /** Missing while the request is in flight. */
  reply?: EndpointReply;
  /** Set on a failed delivery once it has been sent again. */
  retried?: boolean;
}

export const STATUS_TEXT: Record<number, string> = {
  0: "No response",
  200: "OK",
  201: "Created",
  202: "Accepted",
  204: "No Content",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  410: "Gone",
  422: "Unprocessable",
  429: "Too Many Requests",
  500: "Server Error",
  502: "Bad Gateway",
  503: "Unavailable",
  504: "Gateway Timeout",
};

export const statusLine = (status: number) => (status === 0 ? "No response" : `${status} ${STATUS_TEXT[status] ?? ""}`.trim());
export const isSuccess = (reply: EndpointReply | undefined) => !!reply && reply.status >= 200 && reply.status < 300;

/** https anywhere, http only on this machine. */
export function endpointProblem(url: string): string | null {
  const value = url.trim();
  if (!value) return "Enter the URL that should receive the event.";
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return "That is not a full URL. Start with https://";
  }
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(parsed.hostname);
  if (parsed.protocol === "https:" || (parsed.protocol === "http:" && local)) return null;
  return "Use https:// (plain http only works for localhost).";
}

/** Where JSON.parse gave up, as a 1-based line and column, or null when the text parses. */
export function jsonProblem(text: string): { line: number; column: number } | null {
  try {
    JSON.parse(text);
    return null;
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    const lc = /line (\d+) column (\d+)/i.exec(message);
    if (lc) return { line: Number(lc[1]), column: Number(lc[2]) };
    const pos = /position (\d+)/i.exec(message);
    const at = pos ? Math.min(Number(pos[1]), text.length) : text.length;
    const before = text.slice(0, at).split("\n");
    return { line: before.length, column: (before[before.length - 1]?.length ?? 0) + 1 };
  }
}

export const payloadText = (payload: unknown) => (typeof payload === "string" ? payload : JSON.stringify(payload, null, 2));
export const byteSize = (text: string) => new TextEncoder().encode(text).length;
export const formatBytes = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);

function base64(bytes: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s);
}

/** `v1,<base64 HMAC SHA-256>` of `${id}.${signedAt}.${body}` keyed with the secret's UTF-8 bytes. Needs WebCrypto (a secure context). */
export async function signPayload(secret: string, id: string, signedAt: number, body: string): Promise<string> {
  const subtle = typeof crypto !== "undefined" ? crypto.subtle : undefined;
  if (!subtle) return "v1,unavailable-outside-a-secure-context";
  const enc = new TextEncoder();
  const key = await subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `v1,${base64(await subtle.sign("HMAC", key, enc.encode(`${id}.${signedAt}.${body}`)))}`;
}

/** A small stable hash, used for message ids and the simulated timings. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export async function buildRequest({ endpoint, eventType, body, secret, prefix, sender, seq }: { endpoint: string; eventType: string; body: string; secret: string; prefix: string; sender: string; seq: number }): Promise<SignedTestEvent> {
  const signedAt = Math.floor(Date.now() / 1000);
  const id = `msg_${(hash(`${signedAt}.${seq}.${eventType}`) % 36 ** 6).toString(36).padStart(6, "0")}${seq.toString(36)}`;
  const signature = await signPayload(secret, id, signedAt, body);
  return {
    endpoint: endpoint.trim(),
    eventType,
    id,
    signedAt,
    signature,
    body,
    headers: {
      "content-type": "application/json",
      "user-agent": `${sender.replace(/\s+/g, "")}-Webhooks/1.0`,
      [`${prefix}-id`]: id,
      [`${prefix}-timestamp`]: String(signedAt),
      [`${prefix}-signature`]: signature,
    },
  };
}

/** The request as it goes over the wire, for the Raw request tab. */
export function rawRequest(r: SignedTestEvent): string {
  let path = r.endpoint;
  let host = "";
  try {
    const u = new URL(r.endpoint);
    path = `${u.pathname}${u.search}`;
    host = u.host;
  } catch {
    /* shown as typed */
  }
  const head = [`POST ${path} HTTP/1.1`, host ? `host: ${host}` : "", ...Object.entries(r.headers).map(([k, v]) => `${k}: ${v}`)].filter(Boolean);
  return `${head.join("\n")}\n\n${r.body}`;
}

/** Resolves after `ms`, or rejects with an AbortError when `signal` aborts. */
export function pause(ms: number, signal: AbortSignal): Promise<void> {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

/**
 * The stand-in endpoint: a handler that knows the four sample types. It answers 202 with a queued job, and 422 when
 * the body names an event it has no handler for or does not parse. Timing varies with the body.
 */
export async function simulateEndpoint(request: SignedTestEvent, knownTypes: string[], signal: AbortSignal): Promise<EndpointReply> {
  const ms = 70 + (hash(`${request.body}.${request.signedAt}`) % 290);
  await pause(ms, signal);
  const job = `job_${(hash(request.id) % 9000) + 1000}`;
  const headers = { "content-type": "application/json", "x-request-id": `req_${(hash(request.signature) % 36 ** 8).toString(36)}`, "server-timing": `handler;dur=${Math.round(ms * 0.6)}` };
  let type: unknown;
  try {
    const parsed: unknown = JSON.parse(request.body);
    type = parsed && typeof parsed === "object" && "type" in parsed ? parsed.type : undefined;
  } catch {
    return { status: 422, ms, headers, body: JSON.stringify({ error: "body_not_json" }, null, 2) };
  }
  if (typeof type !== "string" || !knownTypes.includes(type)) {
    return { status: 422, ms, headers, body: JSON.stringify({ error: "no_handler", type: typeof type === "string" ? type : null }, null, 2) };
  }
  return { status: 202, ms, headers, body: JSON.stringify({ ok: true, queued_as: job }, null, 2) };
}

export const SAMPLE_SECRET = "demo-signing-secret-7f3a91c2e8b4";
export const SAMPLE_ENDPOINT = "https://hooks.tallyroute.example/parcel-events";

export const SAMPLE_EVENTS: WebhookEventSample[] = [
  {
    type: "parcel.delivered",
    payload: {
      id: "evt_4MwQ81",
      type: "parcel.delivered",
      created_at: "2026-12-16T09:41:07Z",
      data: { parcel_id: "pcl_7Q2MZD", signed_by: "R. Alves", left_at: "front desk", proof_photo: false },
    },
  },
  {
    type: "parcel.label_created",
    payload: {
      id: "evt_4MwP02",
      type: "parcel.label_created",
      created_at: "2026-12-16T08:02:55Z",
      data: { parcel_id: "pcl_7Q2MZD", service: "ground", weight_grams: 1840, ship_to: { city: "Porto", country: "PT" } },
    },
  },
  {
    type: "parcel.in_transit",
    payload: {
      id: "evt_4MwP77",
      type: "parcel.in_transit",
      created_at: "2026-12-16T08:57:31Z",
      data: { parcel_id: "pcl_7Q2MZD", scan: { facility: "Hub 14", kind: "departed" }, eta: "2026-12-16" },
    },
  },
  {
    type: "parcel.returned",
    payload: {
      id: "evt_4MwN19",
      type: "parcel.returned",
      created_at: "2026-12-15T17:20:03Z",
      data: { parcel_id: "pcl_6XK0TA", reason: "address_unknown", attempts: 3 },
    },
  },
];

function sampleRequest(eventType: string, at: string, seq: number, signature: string): SignedTestEvent {
  const body = payloadText(SAMPLE_EVENTS.find((e) => e.type === eventType)?.payload ?? {});
  const signedAt = Math.floor(Date.UTC(2026, 11, 16, 9, Number(at.slice(14, 16)), Number(at.slice(17, 19))) / 1000);
  const id = `msg_sample${seq}`;
  return {
    endpoint: SAMPLE_ENDPOINT,
    eventType,
    id,
    signedAt,
    signature,
    body,
    headers: { "content-type": "application/json", "user-agent": "Tallyroute-Webhooks/1.0", "webhook-id": id, "webhook-timestamp": String(signedAt), "webhook-signature": signature },
  };
}

/** Three earlier tests, newest first: a rejected signature from before the secret was rotated, then two that landed. */
export const SAMPLE_LOG: TestDelivery[] = [
  {
    id: "d-3",
    eventType: "parcel.in_transit",
    at: "2026-12-16T09:38:52",
    request: sampleRequest("parcel.in_transit", "2026-12-16T09:38:52", 3, "v1,8sJq0Vb2bW3cJ6m0kq0x5m0n7yXgJ2i9cY8bqfQe4tA="),
    reply: { status: 401, ms: 41, headers: { "content-type": "application/json", "x-request-id": "req_k2x81fz0" }, body: JSON.stringify({ error: "signature_mismatch", hint: "secret rotated at 09:30" }, null, 2) },
  },
  {
    id: "d-2",
    eventType: "parcel.label_created",
    at: "2026-12-16T09:21:14",
    request: sampleRequest("parcel.label_created", "2026-12-16T09:21:14", 2, "v1,Q1d0b2Zr8pXcW6vT4mJ0a9sL3eYkN7uH5gR2fC8iBzo="),
    reply: { status: 202, ms: 64, headers: { "content-type": "application/json", "x-request-id": "req_0mvy3c7a" }, body: JSON.stringify({ ok: true, queued_as: "job_5120" }, null, 2) },
  },
  {
    id: "d-1",
    eventType: "parcel.delivered",
    at: "2026-12-16T09:05:47",
    request: sampleRequest("parcel.delivered", "2026-12-16T09:05:47", 1, "v1,Zx4T2nP9qL0wE7rY3uI6oA1sD8fG5hJ2kK9lM4nB0cV="),
    reply: { status: 202, ms: 171, headers: { "content-type": "application/json", "x-request-id": "req_9q2wd8re" }, body: JSON.stringify({ ok: true, queued_as: "job_5093" }, null, 2) },
  },
];

/** HH:MM:SS of a stored time, read as local time on both server and browser. */
export function clockOf(at: string): string {
  const m = /T(\d{2}):(\d{2}):(\d{2})/.exec(at);
  return m ? `${m[1]}:${m[2]}:${m[3]}` : at;
}

/** A stored time for now, local, no zone. Call in handlers only. */
export function localStamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
