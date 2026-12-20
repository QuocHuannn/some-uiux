"use client";
/** @registry name="dns-resolution" type="ui" title="DNS Resolution" description="A lookup drawn as a sequence diagram: the question goes from the browser to a resolver, which asks the root, the TLD and the name server in turn; the address comes back, is cached with a TTL, and a repeat lookup is served by the cache." */

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AppWindow, Route, Server } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { useStory } from "@/components/ui/some-uiux/illustration-story/use-story";
import { StepScrubber, type ScrubberStep } from "@/components/ui/some-uiux/illustration-story/step-scrubber";
import { DNS_DURATIONS, DNS_FADE, DNS_PEERS, clockOf, dnsFrame, dnsMessages, dnsParts, ttlWords, type DnsPeer } from "./dns-resolution-plan";

export interface DnsResolutionPeer {
  /** One or two short words. */
  label?: string;
  /** A host or role under the name, e.g. "ISP resolver". Hidden on narrow cards. */
  meta?: string;
  icon?: ReactNode;
}

export interface DnsResolutionProps {
  /** Domain to resolve. Its TLD, its zone and the default name server host come from it. */
  domain?: string;
  /** The address the name server answers with. */
  address?: string;
  /** How long the answer may be cached, in seconds. */
  ttl?: number;
  /** Time of the full lookup, counted in the header, in ms. */
  lookupMs?: number;
  /** Time of the lookup answered from the cache, in ms. */
  cachedMs?: number;
  /** Overrides per participant. */
  nodes?: Partial<Record<DnsPeer, DnsResolutionPeer>>;
  /** Heading; also names the group. */
  title?: string;
  /** Pace multiplier; 0 holds the frame. */
  speed?: number;
  /** Holds the story; turning it off plays again. */
  paused?: boolean;
  /** Starts once half the card is on screen. With reduced motion it opens on the cached lookup and waits. */
  autoPlay?: boolean;
  /** Starts over after the cached lookup. */
  loop?: boolean;
  /** Shows the step scrubber and caption. */
  controls?: boolean;
  /** Accessible description of the drawing; written from the props when left out. */
  label?: string;
  className?: string;
  /** --su-dns-accent sets the questions, lit outlines and the TTL ring (default --chart-1). */
  style?: CSSProperties;
}

/** Height of one message row and of the gap that holds the "later" divider. */
const ROW = 32;
const GAP = 28;

function setText(el: Element | null | undefined, v: string) {
  if (el && el.textContent !== v) el.textContent = v;
}
function setAttr(el: Element | null | undefined, k: string, v: string) {
  if (el && el.getAttribute(k) !== v) el.setAttribute(k, v);
}

interface Geo {
  w: number;
  h: number;
  /** Lifeline x per participant, and where the lifelines start. */
  x: Record<DnsPeer, number>;
  top: number;
  /** Measured chip widths, to keep them inside the stage. */
  chips: number[];
}

export function DnsResolution({
  domain = "docs.fernhill.garden",
  address = "198.51.100.42",
  ttl = 900,
  lookupMs = 63,
  cachedMs = 2,
  nodes,
  title = "Looking up a name",
  speed = 1,
  paused = false,
  autoPlay = true,
  loop = true,
  controls = true,
  label,
  className,
  style,
}: DnsResolutionProps) {
  const { tld, zone } = dnsParts(domain);
  const defaults: Record<DnsPeer, Required<DnsResolutionPeer>> = {
    browser: { label: "Browser", meta: "New tab", icon: <AppWindow /> },
    resolver: { label: "Resolver", meta: "ISP resolver", icon: <Route /> },
    root: { label: "Root", meta: "Root zone", icon: <Server /> },
    tld: { label: "TLD", meta: `${tld} zone`, icon: <Server /> },
    authority: { label: "Name server", meta: `ns1.${zone}`, icon: <Server /> },
  };
  const peer = (k: DnsPeer) => ({ ...defaults[k], ...nodes?.[k] });
  const nameserver = nodes?.authority?.meta ?? `ns1.${zone}`;
  const ttlText = ttlWords(ttl);
  const laterS = Math.round(ttl * 0.27);
  const laterText = laterS < 90 ? `${laterS} s later` : laterS < 5400 ? `${Math.round(laterS / 60)} min later` : `${Math.round(laterS / 3600)} h later`;
  const msgs = useMemo(() => dnsMessages({ domain, tld, zone, nameserver, address, ttlText }), [domain, tld, zone, nameserver, address, ttlText]);
  const n = (k: DnsPeer) => peer(k).label;

  const steps: ScrubberStep[] = [
    { label: "Ask", text: `The browser asks ${nodes?.resolver?.label ?? "the resolver"} for ${domain}. Nothing is cached yet.` },
    { label: n("root"), text: `A root server does not know the address, only who runs ${tld}.` },
    { label: n("tld"), text: `Asked about ${zone}, the TLD replies with a referral: the zone lives on ${nameserver}.` },
    { label: n("authority"), text: `${nameserver} answers with ${address}, which may be kept for ${ttlText}.` },
    { label: "Connect", text: `The resolver stores the record and passes it on. The browser connects after ${lookupMs} ms.` },
    { label: "Cache", text: `${laterText[0]!.toUpperCase()}${laterText.slice(1)}, the same question is answered from the cache in ${cachedMs} ms.` },
  ];
  const description =
    label ??
    `${title}. The browser asks a resolver for ${domain}. The resolver asks a root server, which refers it to the ${tld} servers; they refer it to ${nameserver}, which answers ${address} with a time to live of ${ttlText}. The resolver caches the record and the browser connects after ${lookupMs} ms. A later lookup for the same name is answered from the cache in ${cachedMs} ms.`;

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const els = useRef<{ head: Partial<Record<DnsPeer, HTMLElement>>; line: SVGLineElement[]; tip: SVGPathElement[]; dot: SVGCircleElement[]; chip: HTMLElement[] }>({ head: {}, line: [], tip: [], dot: [], chip: [] });
  const convo = useRef<HTMLDivElement>(null);
  const divider = useRef<HTMLDivElement>(null);
  const headerText = useRef<HTMLSpanElement>(null);
  const cacheRing = useRef<SVGCircleElement>(null);
  const cacheBox = useRef<HTMLDivElement>(null);
  const cacheRecord = useRef<HTMLSpanElement>(null);
  const cacheLeft = useRef<HTMLSpanElement>(null);
  const [geo, setGeo] = useState<Geo | null>(null);

  const rowY = useCallback((k: number, top: number) => top + 12 + k * ROW + ROW / 2 + (msgs[k]?.later ? GAP : 0), [msgs]);
  const laterCount = msgs.filter((m) => m.later).length;
  const rowsHeight = 12 + msgs.length * ROW + (laterCount ? GAP : 0) + 8;

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const read = () => {
      const heads = Object.fromEntries([...el.querySelectorAll<HTMLElement>("[data-peer]")].map((h) => [h.dataset.peer, h])) as Record<DnsPeer, HTMLElement>;
      els.current.head = heads;
      els.current.chip = [...el.querySelectorAll<HTMLElement>("[data-chip]")];
      const box = el.getBoundingClientRect();
      const x = {} as Record<DnsPeer, number>;
      let top = 0;
      for (const k of DNS_PEERS) {
        const r = heads[k]?.getBoundingClientRect();
        if (!r) return;
        x[k] = r.left + r.width / 2 - box.left;
        top = Math.max(top, r.bottom - box.top);
      }
      const chips = els.current.chip.map((c) => c.offsetWidth);
      setGeo((g) => (g && g.w === box.width && g.h === box.height && g.top === top && DNS_PEERS.every((k) => g.x[k] === x[k]) && g.chips.every((c, i) => c === chips[i]) && g.chips.length === chips.length ? g : { w: box.width, h: box.height, x, top, chips }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    void document.fonts?.ready.then(read);
    return () => ro.disconnect();
  }, [msgs]);

  const draw = useCallback(
    (at: number) => {
      const f = dnsFrame(at, DNS_STARTS, DNS_TOTAL, msgs, { lookupMs, cachedMs }, loop);
      const E = els.current;
      if (convo.current) convo.current.style.opacity = f.fade.toFixed(3);
      if (divider.current) divider.current.style.opacity = f.later.toFixed(3);
      for (const k of DNS_PEERS) setAttr(E.head[k], "data-on", String(f.active.includes(k)));
      setText(headerText.current, f.header.kind === "idle" ? "Not started" : f.header.kind === "resolving" ? `Elapsed ${f.header.ms} ms` : f.header.kind === "connected" ? `Address in ${f.header.ms} ms` : `Cached answer in ${f.header.ms} ms`);
      setAttr(cacheBox.current, "data-state", f.cache.hit ? "hit" : f.cache.held ? "held" : "empty");
      setText(cacheRecord.current, f.cache.held ? `${domain} → ${address}` : "Empty");
      setText(cacheLeft.current, f.cache.held ? `${f.cache.hit ? "Hit · " : ""}${clockOf(ttl * f.cache.left)} left` : "");
      setAttr(cacheRing.current, "stroke-dashoffset", (f.cache.held ? 1 - f.cache.left : 1).toFixed(4));
      if (!geo) return;
      f.messages.forEach((m, k) => {
        const msg = msgs[k]!;
        const x1 = geo.x[msg.from];
        const x2 = geo.x[msg.to];
        const xe = x1 + (x2 - x1) * m.p;
        const line = E.line[k];
        setAttr(line, "x2", xe.toFixed(1));
        setAttr(line, "opacity", m.p > 0 ? "1" : "0");
        setAttr(line, "data-current", String(m.current));
        const dot = E.dot[k];
        setAttr(dot, "cx", xe.toFixed(1));
        setAttr(dot, "opacity", m.p > 0 && m.p < 1 ? "1" : "0");
        setAttr(E.tip[k], "opacity", m.p >= 1 ? "1" : "0");
        setAttr(E.tip[k], "data-current", String(m.current));
        const chip = E.chip[k];
        if (chip) {
          chip.style.opacity = Math.min(1, Math.max(0, (m.p - 0.35) / 0.4)).toFixed(3);
          chip.dataset.current = String(m.current);
        }
      });
    },
    [geo, msgs, lookupMs, cachedMs, loop, domain, address, ttl],
  );

  const story = useStory({ root, durations: DNS_DURATIONS, draw, speed, paused, autoPlay, loop, still: stillAt });

  return (
    <div
      ref={root}
      role="group"
      aria-label={title}
      data-su-ill="dns-resolution"
      data-live={story.live}
      style={{ "--su-dns-accent": "var(--chart-1)", "--su-story-accent": "var(--su-dns-accent)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[720px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <div className="p-4 @min-[480px]:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 text-[15px] font-semibold">{title}</h3>
          <span ref={headerText} aria-hidden="true" className="flex-none text-[12.5px] text-muted-foreground tabular-nums" />
        </div>

        <div ref={stage} role="img" aria-label={description} className="relative mt-4">
          <div className="grid grid-cols-5 gap-1 @min-[480px]:gap-2">
            {DNS_PEERS.map((k) => {
              const p = peer(k);
              return (
                <div key={k} data-peer={k} className="group/head flex min-w-0 flex-col items-center gap-1.5 text-center">
                  <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-[9px] bg-muted text-muted-foreground shadow-[0_0_0_1px_var(--border)] transition-[box-shadow,color] duration-(--su-dur-slow) group-data-[on=true]/head:text-foreground group-data-[on=true]/head:shadow-[0_0_0_1.5px_var(--su-dns-accent)] motion-reduce:transition-none [&_svg]:size-4">
                    {p.icon}
                  </span>
                  <span className="line-clamp-2 min-h-8 w-full text-[11px] leading-4 font-medium hyphens-auto [overflow-wrap:break-word] @min-[480px]:text-[12px] @min-[560px]:min-h-4 @min-[560px]:truncate @min-[560px]:text-[12.5px]">{p.label}</span>
                  <span className="hidden w-full truncate font-mono text-[11px] leading-4 text-muted-foreground @min-[560px]:block">{p.meta}</span>
                </div>
              );
            })}
          </div>
          <div style={{ height: rowsHeight }} />

          {geo && (
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width={geo.w} height={geo.h}>
              {DNS_PEERS.map((k) => (
                <line key={k} x1={geo.x[k]} x2={geo.x[k]} y1={geo.top + 6} y2={geo.h - 4} stroke="var(--border)" strokeWidth={1.5} strokeDasharray="2 4" />
              ))}
            </svg>
          )}
          <div ref={convo} className="pointer-events-none absolute inset-0">
            {geo && (
              <svg aria-hidden="true" className="absolute inset-0 overflow-visible" width={geo.w} height={geo.h}>
                {msgs.map((m, k) => {
                  const y = rowY(k, geo.top);
                  const x1 = geo.x[m.from];
                  const dir = Math.sign(geo.x[m.to] - x1);
                  const x2 = geo.x[m.to] - dir * 1;
                  const tone = m.kind === "ask" ? "stroke-(--su-dns-accent)" : m.kind === "answer" ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-muted-foreground";
                  return (
                    <g key={k}>
                      <line
                        ref={(el) => {
                          if (el) els.current.line[k] = el;
                        }}
                        x1={x1}
                        x2={x1}
                        y1={y}
                        y2={y}
                        opacity={0}
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeDasharray={m.kind === "refer" ? "4 3" : undefined}
                        className={cn(tone, "transition-[stroke-opacity] duration-(--su-dur) data-[current=false]:[stroke-opacity:0.45] motion-reduce:transition-none")}
                      />
                      <path
                        ref={(el) => {
                          if (el) els.current.tip[k] = el;
                        }}
                        d={`M ${x2 - dir * 6} ${y - 4} L ${x2} ${y} L ${x2 - dir * 6} ${y + 4}`}
                        fill="none"
                        opacity={0}
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={cn(tone, "transition-[stroke-opacity] duration-(--su-dur) data-[current=false]:[stroke-opacity:0.45] motion-reduce:transition-none")}
                      />
                      <circle
                        ref={(el) => {
                          if (el) els.current.dot[k] = el;
                        }}
                        cx={x1}
                        cy={y}
                        r={3.5}
                        opacity={0}
                        className={m.kind === "ask" ? "fill-(--su-dns-accent)" : m.kind === "answer" ? "fill-emerald-600 dark:fill-emerald-400" : "fill-muted-foreground"}
                      />
                    </g>
                  );
                })}
              </svg>
            )}
            {msgs.map((m, k) => {
              const w = geo?.chips[k] ?? 0;
              const mid = geo ? (geo.x[m.from] + geo.x[m.to]) / 2 : 0;
              const x = geo ? Math.min(Math.max(mid, w / 2 + 2), geo.w - w / 2 - 2) : 0;
              const y = geo ? rowY(k, geo.top) : 0;
              return (
                <span
                  key={k}
                  data-chip=""
                  data-current="true"
                  aria-hidden="true"
                  style={{ transform: `translate(${x.toFixed(1)}px, ${(y - 3).toFixed(1)}px) translate(-50%, -100%)`, opacity: 0 }}
                  className={cn(
                    "absolute top-0 left-0 max-w-full truncate px-1 text-[11px] leading-4 whitespace-nowrap transition-colors duration-(--su-dur) data-[current=false]:text-muted-foreground motion-reduce:transition-none @min-[480px]:text-[11.5px]",
                    m.kind === "answer" ? "font-medium tabular-nums data-[current=true]:text-emerald-700 dark:data-[current=true]:text-emerald-400" : m.kind === "ask" ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {m.text}
                </span>
              );
            })}
            {laterCount > 0 && geo && (
              <div ref={divider} aria-hidden="true" className="absolute inset-x-0 flex items-center gap-2 text-[11px] leading-4 text-muted-foreground" style={{ top: rowY(msgs.findIndex((m) => m.later), geo.top) - ROW / 2 - GAP / 2 - 8, opacity: 0 }}>
                <span className="h-px flex-1 bg-border" />
                <span className="bg-card px-1">{laterText}</span>
                <span className="h-px flex-1 bg-border" />
              </div>
            )}
          </div>
        </div>

        <div ref={cacheBox} data-state="empty" aria-hidden="true" className="group/cache mt-2 flex items-center gap-3 rounded-[10px] bg-muted/50 px-3 py-2.5 shadow-[0_0_0_1px_var(--border)]">
          <svg width="28" height="28" viewBox="0 0 28 28" className="flex-none -rotate-90">
            <circle cx="14" cy="14" r="11" fill="none" stroke="var(--border)" strokeWidth="3" />
            <circle ref={cacheRing} cx="14" cy="14" r="11" fill="none" stroke="var(--su-dns-accent)" strokeWidth="3" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
          </svg>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] leading-4 text-muted-foreground">{n("resolver")} cache</span>
            <span ref={cacheRecord} className="line-clamp-2 font-mono text-[12px] leading-5 [overflow-wrap:anywhere] group-data-[state=empty]/cache:font-sans group-data-[state=empty]/cache:text-muted-foreground" />
          </span>
          <span ref={cacheLeft} className="flex-none text-[12px] leading-4 text-muted-foreground tabular-nums group-data-[state=hit]/cache:font-medium group-data-[state=hit]/cache:text-emerald-700 dark:group-data-[state=hit]/cache:text-emerald-400" />
        </div>
      </div>
      {controls && (
        <div className="border-t border-border px-4 py-3 @min-[480px]:px-6">
          <StepScrubber
            steps={steps}
            step={story.step}
            playing={story.playing}
            onToggle={story.toggle}
            onStep={story.go}
            labels={{ play: "Play", pause: "Pause", group: "Lookup steps" }}
            stepName={(i, count, l) => `Step ${i + 1} of ${count}: ${l}`}
          />
        </div>
      )}
    </div>
  );
}

const DNS_STARTS = DNS_DURATIONS.map((_, i) => DNS_DURATIONS.slice(0, i).reduce((a, b) => a + b, 0));
const DNS_TOTAL = DNS_DURATIONS.reduce((a, b) => a + b, 0);
/** Settled frame of a step: its end, or just before the fade on the last one. */
const stillAt = (i: number) => (DNS_STARTS[i] ?? 0) + (DNS_DURATIONS[i] ?? 0) - (i === DNS_DURATIONS.length - 1 ? DNS_FADE + 100 : 1);
