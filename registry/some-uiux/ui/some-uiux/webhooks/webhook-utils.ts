/** @registry part-of="webhooks" */
import type { ReactNode } from "react";

export type TimeInput = Date | string | number;

export interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  events: string[];
  description?: string;
  paused?: boolean;
  createdBy?: string;
  createdAt?: string;
  apiVersion?: string;
  /** The last characters of the secret, shown masked: whsec_••••9f3a. */
  secretHint?: string;
  /** Give it only if people may reveal the secret again; without it the secret is shown once, when it is made. */
  secret?: string;
}

export interface WebhookDelivery {
  id: string;
  endpointId: string;
  event: string;
  /** null: no answer (timeout or refused). Anything outside 2xx is a failure. */
  statusCode: number | null;
  durationMs: number;
  at: TimeInput;
  attempt?: number;
}

export interface DeliveryDetail {
  request: { payload: unknown; headers: Record<string, string> };
  response: { statusCode: number | null; durationMs: number; body?: string };
}

export interface AddInput {
  url: string;
  events: string[];
  description: string;
}

export interface WebhooksProps {
  endpoints: WebhookEndpoint[];
  deliveries: WebhookDelivery[];
  /** The events the Add endpoint form offers. */
  eventTypes: string[];
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (id: string) => void;
  onAdd?: (input: AddInput, signal: AbortSignal) => Promise<{ id: string; secret: string }>;
  onRotateSecret?: (endpoint: WebhookEndpoint, signal: AbortSignal) => Promise<string>;
  onRetry?: (delivery: WebhookDelivery, signal: AbortSignal) => Promise<number | void>;
  loadDelivery?: (id: string, signal: AbortSignal) => Promise<DeliveryDetail>;
  /** The moment times, rates and the strip count back from. Default now. */
  asOf?: TimeInput;
  /** Deliveries shown before Show more. Default 8. */
  pageSize?: number;
  description?: string;
  /** The name of the region for screen readers. Default "Webhooks". */
  title?: string;
  headingLevel?: 2 | 3 | 4;
  /** The visible heading text. Default: title. */
  heading?: ReactNode;
  className?: string;
}

export const DAY_MS = 86_400_000;
export const BUCKETS = 48;
const BUCKET_MS = DAY_MS / BUCKETS;

export const toMs = (t: TimeInput) => (t instanceof Date ? t.getTime() : typeof t === "number" ? t : new Date(t).getTime());
export const isOk = (d: Pick<WebhookDelivery, "statusCode">) => d.statusCode != null && d.statusCode >= 200 && d.statusCode < 300;

export type Health = "healthy" | "watch" | "risk" | "paused";

export interface EndpointStats {
  total: number;
  failed: number;
  /** 0 to 100, or null without deliveries. Never rounds up to 100 while something failed. */
  rate: number | null;
  health: Health;
}

/** Delivery rate and health over the last 24 hours. */
export function endpointStats(endpoint: WebhookEndpoint, deliveries: WebhookDelivery[], asOf: number): EndpointStats {
  const mine = deliveries.filter((d) => d.endpointId === endpoint.id && toMs(d.at) <= asOf && toMs(d.at) > asOf - DAY_MS);
  const failed = mine.filter((d) => !isOk(d)).length;
  const total = mine.length;
  let rate: number | null = total ? ((total - failed) / total) * 100 : null;
  if (rate != null && failed > 0) rate = Math.min(rate, 99.9);
  const health: Health = endpoint.paused ? "paused" : failed === 0 ? "healthy" : (rate ?? 0) >= 95 ? "watch" : "risk";
  return { total, failed, rate, health };
}

/** Cut, never rounded up: 97.37 reads 97.3, and only an exact 100 reads 100. */
export const formatRate = (rate: number | null) => (rate == null ? "–" : `${Math.floor(rate * 10 + 1e-9) / 10}%`);

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  return s >= 10 ? `${Math.round(s)} s` : `${(Math.round(s * 10) / 10).toFixed(1)} s`;
}

export function timeAgo(at: TimeInput, asOf: number): string {
  const m = Math.max(0, Math.round((asOf - toMs(at)) / 60_000));
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`;
}

export interface Bucket {
  ok: number;
  failed: number;
  /** End of the bucket, ms. */
  end: number;
}

/** 48 half-hour buckets, the oldest first, ending at `asOf`. */
export function buckets(list: WebhookDelivery[], asOf: number): Bucket[] {
  const start = asOf - DAY_MS;
  const out: Bucket[] = Array.from({ length: BUCKETS }, (_, i) => ({ ok: 0, failed: 0, end: start + (i + 1) * BUCKET_MS }));
  for (const d of list) {
    const t = toMs(d.at);
    if (t <= start || t > asOf) continue;
    const b = out[Math.min(BUCKETS - 1, Math.floor((t - start) / BUCKET_MS))];
    if (isOk(d)) b.ok++;
    else b.failed++;
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const clock = (t: number) => `${pad(new Date(t).getUTCHours())}:${pad(new Date(t).getUTCMinutes())}`;

/** The strip as words: delivered, failed and the worst bucket. */
export function stripSummary(b: Bucket[]): string {
  const ok = b.reduce((n, x) => n + x.ok, 0);
  const failed = b.reduce((n, x) => n + x.failed, 0);
  const worst = b.reduce<Bucket | null>((w, x) => (x.failed > (w?.failed ?? 0) ? x : w), null);
  return `Last 24 hours: ${ok} delivered, ${failed} failed${worst ? `, most failures in the hour ending ${clock(worst.end)} UTC` : ""}`;
}

export const maskedSecret = (hint?: string) => `whsec_${"•".repeat(16)}${hint ?? ""}`;
