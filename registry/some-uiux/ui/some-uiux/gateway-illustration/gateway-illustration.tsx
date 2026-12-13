"use client";
/** @registry name="gateway-illustration" type="ui" title="Gateway Illustration" description="A small card drawing of an AI gateway: one endpoint fanning out to providers with requests balanced between them, or a ring of providers where a failed call falls back to the next. Theme-aware SVG, pauses offscreen, still under reduced motion." */

// Adapted from nolly-studio/cult-ui (MIT, © 2023 Jordan-Gilliam) apps/www/registry/default/ui/gateway-endpoint-illustration.tsx and gateway-route-illustration.tsx @d71b142.

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { hueAt } from "@/components/ui/some-uiux/illustrations/illust-utils";
import { MOTION_GATE, useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface GatewayProvider {
  /** Provider or model name, read in the label. Its first letter is the bubble's monogram. */
  name: string;
  /** Your own mark instead of the monogram (an SVG sized to its box). */
  icon?: ReactNode;
}

export interface GatewayIllustrationProps {
  /**
   * "endpoint": one endpoint on the left, the gateway in the middle, 2 to 4 providers fanning out on the right;
   * requests are balanced between them in turn. "route": up to 3 providers on a ring round the gateway; a light
   * runs round the ring to the provider in use, and a failed call falls back to the next one.
   */
  variant?: "endpoint" | "route";
  /** The providers. Endpoint takes 2 to 4, route takes 3. Default four invented providers. */
  providers?: GatewayProvider[];
  /** Endpoint only: every third request fails on its first provider and is retried on the next. Default false. */
  failover?: boolean;
  /** Your gateway's mark in the middle. Default a neutral routing glyph. */
  hub?: ReactNode;
  /** Name of the gateway, for the accessible label. Default "Gateway". */
  hubLabel?: string;
  /** Playback speed. 1 = about one request every 2 seconds. */
  speed?: number;
  paused?: boolean;
  /** Accessible description. Default describes the drawing. */
  label?: string;
  className?: string;
}

const W = 264;
const H = 120;

export const DEFAULT_PROVIDERS: GatewayProvider[] = [{ name: "Aster" }, { name: "Borealis" }, { name: "Cirrus" }, { name: "Delta" }];

type Seat = { at: { x: number; y: number }; d: string };

/** Endpoint seats: where each provider bubble sits (its centre) and the route from the gateway's edge to it. */
const SEATS: Record<"tl" | "tr" | "mr" | "br" | "bl", Seat> = {
  tl: { at: { x: 196, y: 20 }, d: "M151.2 55.5H167.79C173.63 55.5 179 52.32 181.81 47.21L191 30.5" },
  tr: { at: { x: 242, y: 36 }, d: "M151.5 58.5H215.97C220.45 58.5 224.72 56.62 227.75 53.33L240 40" },
  mr: { at: { x: 242, y: 60 }, d: "M152 60H226" },
  br: { at: { x: 242, y: 84 }, d: "M151.5 61.5H215.97C220.45 61.5 224.72 63.38 227.75 66.67L240 80" },
  bl: { at: { x: 196, y: 100 }, d: "M151.2 64.5H167.79C173.63 64.5 179 67.68 181.81 72.79L191 89.5" },
};

/** Which seats 2, 3 or 4 providers take, top to bottom. */
export function endpointSeats(n: number): Seat[] {
  const k = Math.min(4, Math.max(2, Math.round(n)));
  const order = k === 2 ? (["tl", "bl"] as const) : k === 3 ? (["tl", "mr", "bl"] as const) : (["tl", "tr", "br", "bl"] as const);
  return order.map((s) => SEATS[s]);
}

/** Route variant: the ring's centre and radius, and each provider's angle on it (degrees, clockwise from 3 o'clock). */
const RING = { x: 132, y: 65, r: 47 };
const RING_ANGLES = [-90, 32.5, 147.5];
const ringPoint = (deg: number, r = RING.r) => ({ x: RING.x + r * Math.cos((deg * Math.PI) / 180), y: RING.y + r * Math.sin((deg * Math.PI) / 180) });

export interface GatewayHop {
  /** Index of the provider tried. */
  provider: number;
  /** Whether the call succeeded. A failed hop is followed by the next one. */
  ok: boolean;
}

/**
 * The calls one request makes, deterministic for its number `r`. Endpoint: round-robin over `n` providers; with
 * `failover`, every third request fails on its provider and succeeds on the next. Route: the first provider is
 * primary; one request in three falls back to the second, one in three falls through to the third.
 */
export function requestHops(variant: "endpoint" | "route", r: number, n: number, failover = false): GatewayHop[] {
  const k = Math.max(1, n);
  if (variant === "route") {
    const m = r % 3;
    if (m === 0 || k < 2) return [{ provider: 0, ok: true }];
    if (m === 1 || k < 3) return [{ provider: 0, ok: false }, { provider: 1, ok: true }];
    return [{ provider: 0, ok: false }, { provider: 1, ok: false }, { provider: 2, ok: true }];
  }
  const target = r % k;
  if (failover && r % 3 === 2 && k > 1) return [{ provider: target, ok: false }, { provider: (target + 1) % k, ok: true }];
  return [{ provider: target, ok: true }];
}

/** Clockwise degrees from angle `from` to angle `to`, in [0, 360). */
export function clockwise(from: number, to: number): number {
  return (((to - from) % 360) + 360) % 360;
}

type Timed = GatewayHop & { start: number; arrive: number };

/** When each hop starts and arrives (ms after the request begins), and when the request is over. */
export function schedule(variant: "endpoint" | "route", hops: GatewayHop[], beat: number, fromAngle: number): { timed: Timed[]; end: number; angles: number[] } {
  const timed: Timed[] = [];
  const angles: number[] = [];
  let t = variant === "endpoint" ? beat * 0.4 : 0;
  let angle = fromAngle;
  for (const h of hops) {
    let travel = beat * 0.4;
    if (variant === "route") {
      const target = RING_ANGLES[h.provider] ?? 0;
      const turn = clockwise(angle, target);
      travel = Math.max(beat * 0.35, (turn / 360) * beat * 1.4);
      angle += turn;
      angles.push(angle);
    }
    timed.push({ ...h, start: t, arrive: t + travel });
    t += travel + (h.ok ? 0 : beat * 0.3);
  }
  return { timed, end: t + beat * 0.35, angles };
}

function RouteGlyph() {
  // A neutral mark: one line in, three out.
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="4.5" cy="12" r="2" />
      <path d="M6.5 12H10c2.6 0 3-6 6.2-6H17.5M10 12h7.5M10 12c2.6 0 3 6 6.2 6H17.5" />
      <circle cx="19.5" cy="6" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="19.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="19.5" cy="18" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

const pct = (p: { x: number; y: number }): CSSProperties => ({ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` });

const BUBBLE =
  "bg-card text-muted-foreground [border:1px_solid_color-mix(in_srgb,var(--foreground)_11%,transparent)] shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:[background:color-mix(in_srgb,var(--card)_80%,#000)]";

function Badge({ ok, delay }: { ok: boolean; delay: number }) {
  return (
    <span
      aria-hidden="true"
      data-gw-badge
      className={cn("absolute -top-[1.3cqw] -right-[1.3cqw] grid size-[4.6cqw] place-items-center rounded-full text-white", ok ? "bg-emerald-600" : "bg-destructive")}
      style={{ animationDelay: `${delay}ms` }}
    >
      <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-[2.8cqw]">
        {ok ? <path d="M3 6.3 5.1 8.4 9 3.8" /> : <path d="M3.8 3.8l4.4 4.4M8.2 3.8 3.8 8.2" />}
      </svg>
    </span>
  );
}

/**
 * An AI gateway, drawn for a feature or bento card (264 × 120, scaling with its container). "endpoint" shows one
 * endpoint fanning out to providers, with each request travelling in and out to the next provider in turn;
 * "route" shows providers on a ring, with a light that runs round to the one in use and on to a fallback when a
 * call fails. Decorative: one image to assistive tech. CSS motion that pauses offscreen and in hidden tabs; with
 * reduced motion it is the still drawing.
 */
export function GatewayIllustration({ variant = "endpoint", providers = DEFAULT_PROVIDERS, failover = false, hub, hubLabel = "Gateway", speed = 1, paused, label, className }: GatewayIllustrationProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(root, paused);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const list = variant === "route" ? providers.slice(0, 3) : providers.slice(0, 4);
  const n = variant === "route" ? list.length : Math.max(2, list.length);
  const seats = endpointSeats(n);
  const beat = 2000 / Math.min(4, Math.max(0.25, speed || 1));
  const moving = live && !reduced;

  // One request at a time. `req` keys the animated parts, so each request restarts them; `from` is where the
  // ring's light stood when the request began, so the plan does not change while the light moves.
  // `prev` keeps the last request's hits, so a provider's check stays up while the next request starts.
  const [{ req, from, prev }, setRun] = useState<{ req: number; from: number; prev: Timed[] }>({ req: 0, from: RING_ANGLES[0] ?? -90, prev: [] });
  const [angle, setAngle] = useState(RING_ANGLES[0] ?? -90);
  const [turn, setTurn] = useState(0);
  const hops = requestHops(variant, req, list.length, failover);
  const plan = schedule(variant, hops, beat, from);

  useEffect(() => {
    if (!moving) return;
    const timers: number[] = [];
    if (variant === "route") {
      plan.timed.forEach((h, i) => {
        timers.push(
          window.setTimeout(() => {
            setTurn(h.arrive - h.start);
            setAngle(plan.angles[i] ?? 0);
          }, h.start),
        );
      });
    }
    const last = plan.angles[plan.angles.length - 1] ?? from;
    timers.push(window.setTimeout(() => setRun((s) => ({ req: s.req + 1, from: last, prev: plan.timed })), plan.end));
    return () => timers.forEach((t) => window.clearTimeout(t));
    // The plan is derived from req and the props in the deps; recomputing it must not restart the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moving, req, from, variant, beat, list.length, failover]);

  const names = list.map((p) => p.name);
  const described =
    label ??
    (variant === "route"
      ? `${hubLabel} with providers on a ring: ${names.join(", ")}. A failed call falls back to the next provider.`
      : `${hubLabel} routing requests from one endpoint to ${names.join(", ")}${failover ? ", retrying a failed call on the next provider" : ""}.`);

  return (
    <div
      ref={root}
      data-su-ill="gateway-illustration"
      data-live={live}
      data-variant={variant}
      role="img"
      aria-label={described}
      className={cn("relative mx-auto aspect-[264/120] w-full max-w-[528px] select-none [container-type:inline-size]", className)}
    >
      <style href="su-ill-gateway" precedence="default">
        {MOTION_GATE}
      </style>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="absolute inset-0 size-full" fill="none">
        <defs>
          <linearGradient id={`${uid}-in`} x1="0" y1="0" x2="112" y2="0" gradientUnits="userSpaceOnUse">
            <stop style={{ stopColor: "var(--foreground)" }} stopOpacity={0} />
            <stop offset="1" style={{ stopColor: "var(--foreground)" }} stopOpacity={0.28} />
          </linearGradient>
          {[39.5, 75.5, 111.5].map((r, i) => (
            <linearGradient key={r} id={`${uid}-c${i}`} x1={132 + r} y1="0" x2={132 - r} y2="0" gradientUnits="userSpaceOnUse">
              <stop offset={0.5} style={{ stopColor: "var(--foreground)" }} stopOpacity={0.1} />
              <stop offset={i === 2 ? 0.7 : 1} style={{ stopColor: "var(--foreground)" }} stopOpacity={0} />
            </linearGradient>
          ))}
          <linearGradient id={`${uid}-comet`} x1={ringPoint(-100).x} y1={ringPoint(-100).y} x2={ringPoint(0).x} y2={ringPoint(0).y} gradientUnits="userSpaceOnUse">
            <stop style={{ stopColor: "var(--su-gw-accent)" }} stopOpacity={0} />
            <stop offset="1" style={{ stopColor: "var(--su-gw-accent)" }} stopOpacity={0.95} />
          </linearGradient>
        </defs>

        {variant === "endpoint" ? (
          <>
            {[39.5, 75.5, 111.5].map((r, i) => (
              <circle key={r} cx="132" cy="60" r={r} stroke={`url(#${uid}-c${i})`} />
            ))}
            <path d="M112 60H0" stroke={`url(#${uid}-in)`} />
            {seats.map((s, i) => (
              <path key={i} d={s.d} stroke={hueAt(i)} strokeOpacity={0.42} />
            ))}
            {moving && (
              <g key={req}>
                <path d="M0 60H112" pathLength={100} stroke="var(--foreground)" strokeOpacity={0.55} strokeWidth={1.5} strokeLinecap="round" data-gw-pulse style={{ animationDuration: `${beat * 0.4}ms` }} />
                <circle cx="132" cy="60" r="20" stroke="var(--foreground)" strokeOpacity={0.3} data-gw-ping style={{ animationDelay: `${beat * 0.34}ms`, animationDuration: `${beat * 0.6}ms` }} />
                {plan.timed.map((h, j) => {
                  const seat = seats[h.provider];
                  if (!seat) return null;
                  return (
                    <g key={j}>
                      {[5, 1.75].map((w) => (
                        <path
                          key={w}
                          d={seat.d}
                          pathLength={100}
                          stroke={hueAt(h.provider)}
                          strokeOpacity={w === 5 ? 0.18 : 0.95}
                          strokeWidth={w}
                          strokeLinecap="round"
                          data-gw-pulse
                          style={{ animationDelay: `${h.start}ms`, animationDuration: `${h.arrive - h.start}ms` }}
                        />
                      ))}
                    </g>
                  );
                })}
              </g>
            )}
            <circle cx="132" cy="60" r="20" className="fill-card" stroke="var(--foreground)" strokeOpacity={0.22} />
          </>
        ) : (
          <>
            <circle cx={RING.x} cy={RING.y} r={RING.r} stroke="var(--foreground)" strokeOpacity={0.09} />
            {RING_ANGLES.slice(0, list.length).map((a, i) => {
              const next = RING_ANGLES[(i + 1) % RING_ANGLES.length] ?? a;
              const from = ringPoint(a + 16);
              const to = ringPoint(next - 16);
              const large = clockwise(a + 16, next - 16) > 180 ? 1 : 0;
              return <path key={a} d={`M${from.x.toFixed(2)} ${from.y.toFixed(2)}A${RING.r} ${RING.r} 0 ${large} 1 ${to.x.toFixed(2)} ${to.y.toFixed(2)}`} stroke={hueAt(i)} strokeOpacity={0.45} />;
            })}
            {/* The comet: a 100° arc with a fading tail, turned round the ring to the provider in use. */}
            <g
              data-gw-comet
              style={{
                transform: `rotate(${angle}deg)`,
                transformOrigin: `${RING.x}px ${RING.y}px`,
                transition: moving ? `transform ${turn}ms cubic-bezier(.45,0,.25,1)` : "none",
              }}
            >
              {[6, 2.25].map((w) => (
                <path
                  key={w}
                  d={`M${ringPoint(-100).x.toFixed(2)} ${ringPoint(-100).y.toFixed(2)}A${RING.r} ${RING.r} 0 0 1 ${RING.x + RING.r} ${RING.y}`}
                  stroke={`url(#${uid}-comet)`}
                  strokeOpacity={w > 3 ? 0.22 : 1}
                  strokeWidth={w}
                  strokeLinecap="round"
                />
              ))}
              <circle cx={RING.x + RING.r} cy={RING.y} r={2.6} style={{ fill: "var(--su-gw-accent)" }} />
            </g>
            {moving && <circle key={req} cx={RING.x} cy={RING.y} r="20" stroke="var(--foreground)" strokeOpacity={0.3} data-gw-ping style={{ animationDuration: `${beat * 0.6}ms` }} />}
            <circle cx={RING.x} cy={RING.y} r="20" className="fill-card" stroke="var(--foreground)" strokeOpacity={0.22} />
          </>
        )}
      </svg>

      {/* The gateway */}
      <div aria-hidden="true" className="absolute grid size-[10cqw] -translate-x-1/2 -translate-y-1/2 place-items-center text-foreground" style={pct(variant === "route" ? RING : { x: 132, y: 60 })}>
        <span className="grid size-[6.4cqw] place-items-center [&_svg]:size-full">{hub ?? <RouteGlyph />}</span>
      </div>

      {/* Providers */}
      {list.map((p, i) => {
        const at = variant === "route" ? ringPoint(RING_ANGLES[i] ?? 0) : seats[i]?.at;
        if (!at) return null;
        // This request's hit on the provider, and the last request's, which may still be fading out.
        const marks = moving
          ? [
              { r: req - 1, hit: prev.findLast((h) => h.provider === i) },
              { r: req, hit: plan.timed.findLast((h) => h.provider === i) },
            ]
          : [];
        return (
          <div
            key={`${p.name}-${i}`}
            aria-hidden="true"
            className={cn("absolute grid size-[12.2cqw] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full", BUBBLE)}
            style={{ ...pct(at), ["--hue" as string]: hueAt(i) }}
          >
            {p.icon ? <span className="grid size-[5.4cqw] place-items-center [&_svg]:size-full">{p.icon}</span> : <span className="text-[4.4cqw] leading-none font-semibold">{p.name.trim().charAt(0).toUpperCase()}</span>}
            {marks.map(({ r, hit }) =>
              hit ? (
                <span key={r} className="contents">
                  <span data-gw-flash className="pointer-events-none absolute -inset-px rounded-full" style={{ animationDelay: `${hit.arrive}ms`, boxShadow: `0 0 0 1.5px ${hit.ok ? "var(--hue)" : "var(--destructive)"}` }} />
                  <Badge ok={hit.ok} delay={hit.arrive} />
                </span>
              ) : null,
            )}
          </div>
        );
      })}
    </div>
  );
}

export default GatewayIllustration;
