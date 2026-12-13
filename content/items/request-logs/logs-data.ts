import type { ReleaseMarker, RequestLog } from "@/components/ui/some-uiux/blocks/logs/request-logs";
import { RAW_ROWS } from "./rows";

/** The day the previews are about, in UTC. Only the time of day is ever shown. */
const DAY0 = Date.UTC(2026, 10, 26);
const sec = (hh: number, mm: number, ss = 0) => DAY0 + (hh * 3600 + mm * 60 + ss) * 1000;

export const RELEASES: ReleaseMarker[] = [
  { id: "r1", at: sec(11, 42), label: "api v2.14.0" },
  { id: "r2", at: sec(13, 5), label: "api v2.14.1" },
];

const releaseAt = (at: number) => (at < RELEASES[0]!.at ? "api v2.13.9" : at < RELEASES[1]!.at ? "api v2.14.0" : "api v2.14.1");

/** Milliseconds the original rows do not carry; two are pinned to the numbers the page shows. */
const PINNED_MS: Record<string, number> = { "13:59:48": 720, "13:59:07": 621 };
const letters = "abcdefghijklmnopqrstuvwxyz";
const reqId = (i: number) => `req_${letters[(i * 7) % 26]}${letters[(i * 11 + 3) % 26]}${letters[(i * 5 + 9) % 26]}`;
const rand = (i: number, mod: number, salt = 0) => ((i * 2654435761 + salt * 40503) >>> 0) % mod;

const ERROR_BODY: Record<number, { code: string; message: string }> = {
  401: { code: "unauthorized", message: "The API key is missing or no longer valid." },
  404: { code: "not_found", message: "No such resource." },
  429: { code: "rate_limited", message: "Too many requests. Slow down and retry." },
  500: { code: "internal_error", message: "Something went wrong on our side." },
  502: { code: "upstream_error", message: "The payment processor did not answer in time." },
  504: { code: "gateway_timeout", message: "The upstream service took too long to respond." },
};

function requestBody(method: string, path: string, i: number): unknown {
  if (method === "POST" && path === "/v1/payments") return { order: "ord_8812", method: "card", amount: 4200 };
  if (method === "POST" && path === "/v1/orders") return { customer: `cus_${1000 + rand(i, 900)}`, items: [{ sku: `sku_${100 + rand(i, 80, 1)}`, qty: 1 + rand(i, 3, 2) }] };
  return undefined;
}

function responseBody(method: string, path: string, status: number, i: number): unknown {
  if (status === 204) return undefined;
  if (status >= 400) return { error: ERROR_BODY[status] ?? { code: "error", message: "The request failed." } };
  const id = path.match(/\/(\d+)$/)?.[1];
  if (path === "/health") return { status: "ok", uptime: 86400 + rand(i, 5000) };
  if (method === "POST" && path === "/v1/payments") return { id: "pay_5521", status: "succeeded", amount: 4200 };
  if (method === "POST" && path === "/v1/orders") return { id: `ord_${8000 + rand(i, 900)}`, status: "created" };
  if (path.startsWith("/v1/users/")) return { id: `usr_${id}`, name: "Alex Morgan", plan: "pro" };
  if (path.startsWith("/v1/orders/")) return { id: `ord_${id}`, status: "shipped", total: 1800 + rand(i, 9000) };
  if (path === "/v1/orders") return { object: "list", data: [{ id: `ord_${8000 + rand(i, 900)}`, status: "paid" }], has_more: true };
  if (path === "/v1/products") return { object: "list", data: [{ id: "prd_31", name: "Starter plan" }], has_more: false };
  return { ok: true };
}

export const LOGS: RequestLog[] = RAW_ROWS.trim()
  .split("\n")
  .map((line, i): RequestLog => {
    const [time, method, path, status, latency] = line.split(" ") as [string, string, string, string, string];
    const [hh, mm, ss] = time.split(":").map(Number) as [number, number, number];
    const at = sec(hh, mm, ss) + (PINNED_MS[time] ?? rand(i, 1000, 7));
    const code = Number(status);
    const release = releaseAt(at);
    const body = method === "POST" ? requestBody(method, path, i) : undefined;
    const res = responseBody(method, path, code, i);
    return {
      id: `req-${i}`,
      at,
      method,
      path,
      status: code,
      latencyMs: Number(latency),
      bytes: res === undefined ? 0 : 120 + JSON.stringify(res).length * 3 + rand(i, 120, 3),
      release,
      requestHeaders: {
        host: "api.example.com",
        "user-agent": "example-sdk-node/4.2.0",
        authorization: "Bearer sk_live_••••4f2a",
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        "x-request-id": reqId(i),
      },
      responseHeaders: {
        ...(res !== undefined ? { "content-type": "application/json" } : {}),
        "x-ratelimit-remaining": String(60 + rand(i, 140, 5)),
        "x-served-by": release,
      },
      requestBody: body,
      responseBody: res,
    };
  });

/** The 11:32 to 12:32 hour the controlled preview starts on. */
export const HOUR: { from: number; to: number } = { from: sec(11, 32), to: sec(12, 32) };
