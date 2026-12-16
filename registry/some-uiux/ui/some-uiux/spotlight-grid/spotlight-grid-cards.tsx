"use client";
/**
 * The sample cards of Spotlight Grid: a newsletter platform shown in four parts. Each card has a small preview that
 * plays while the card is pointed at or focused, and a working detail view. Copy and numbers are invented.
 */

import { useEffect, useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Odometer } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";
import { Switch } from "../switch";

export interface SpotlightGridCard {
  id: string;
  title: string;
  blurb: string;
  /** On three columns: tall spans two rows, wide spans two columns. On two columns tall and wide both span the row. */
  size?: "regular" | "tall" | "wide";
  /**
   * The small live preview, decorative. `playing` is true while the card is pointed at or focused, and always under
   * reduced motion and on touch screens; there `reduced` is true too, so draw the end state and run no loops.
   */
  preview: (state: { playing: boolean; reduced: boolean }) => ReactNode;
  /** The working view the card opens into. `announce` speaks a result in the grid's polite live region. */
  detail: (ctx: { announce: (text: string) => void; reduced: boolean }) => ReactNode;
}

/* ── Opens ── */

const RANGES = {
  hour: { label: "First hour", unit: "5 min", bars: [22, 61, 88, 74, 52, 40, 33, 27, 21, 18, 14, 12], rate: 18.4, opens: 3310, clicks: 402 },
  day: { label: "First day", unit: "2 h", bars: [64, 41, 30, 26, 38, 55, 47, 35, 22, 15, 9, 6], rate: 41.2, opens: 7416, clicks: 1288 },
  week: { label: "First week", unit: "day", bars: [92, 37, 18, 11, 8, 12, 5, 0, 0, 0, 0, 0], rate: 52.7, opens: 9486, clicks: 1730 },
} as const;
type RangeKey = keyof typeof RANGES;

function OpensPreview({ playing, reduced }: { playing: boolean; reduced: boolean }) {
  const [n, setN] = useState(4812);
  useEffect(() => {
    if (!playing || reduced) return;
    const t = window.setInterval(() => setN((v) => v + 3 + (v % 7)), 900);
    return () => window.clearInterval(t);
  }, [playing, reduced]);
  const pct = Math.min(0.99, n / 18000);
  return (
    <div className="flex h-full items-center gap-5">
      <svg viewBox="0 0 80 80" className="size-24 flex-none -rotate-90">
        <circle cx="40" cy="40" r="32" fill="none" stroke="var(--border)" strokeWidth="8" />
        <circle
          cx="40"
          cy="40"
          r="32"
          fill="none"
          stroke="var(--chart-1)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 32}
          strokeDashoffset={2 * Math.PI * 32 * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-(--su-dur-slow) ease-(--su-ease-out)"
        />
      </svg>
      <div className="min-w-0">
        <p className="text-3xl font-semibold tracking-tight tabular-nums">
          <Odometer value={n} format={(v) => v.toLocaleString("en-US")} />
        </p>
        <p className="text-xs text-muted-foreground">opens of 18,000</p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className={cn("size-1.5 rounded-full bg-[var(--chart-3)]", playing && !reduced && "motion-safe:animate-pulse")} />
          {playing ? "Counting" : "Paused"}
        </p>
      </div>
    </div>
  );
}

function OpensDetail({ announce, reduced }: { announce: (t: string) => void; reduced: boolean }) {
  const [range, setRange] = useState<RangeKey>("hour");
  const r = RANGES[range];
  const bars: readonly number[] = r.bars;
  const peak = bars.indexOf(Math.max(...bars));
  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl
        aria-label="Time range"
        size="sm"
        value={range}
        onValueChange={(v) => {
          setRange(v as RangeKey);
          announce(`${RANGES[v as RangeKey].label}: ${RANGES[v as RangeKey].rate}% opened.`);
        }}
        options={(Object.keys(RANGES) as RangeKey[]).map((k) => ({ value: k, label: RANGES[k].label }))}
        className="self-start"
      />
      <dl className="grid grid-cols-3 gap-3">
        {[
          ["Open rate", r.rate, (v: number) => `${v.toFixed(1)}%`],
          ["Opens", r.opens, (v: number) => Math.round(v).toLocaleString("en-US")],
          ["Clicks", r.clicks, (v: number) => Math.round(v).toLocaleString("en-US")],
        ].map(([k, v, f]) => (
          <div key={k as string} className="rounded-xl border p-3">
            <dt className="text-xs text-muted-foreground">{k as string}</dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight">
              <Odometer value={v as number} format={f as (n: number) => string} />
            </dd>
          </div>
        ))}
      </dl>
      <div role="img" aria-label={`Opens per ${r.unit} over the ${r.label.toLowerCase()}, highest in slot ${peak + 1}`} className="flex h-36 items-end gap-1.5 border-b pb-px">
        {r.bars.map((h, i) => (
          <span
            key={i}
            className={cn(
              "h-full flex-1 origin-bottom rounded-t-[3px]",
              i === peak ? "bg-[var(--chart-1)]" : "bg-[color-mix(in_oklab,var(--chart-1)_32%,transparent)]",
              !reduced && "transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide)",
            )}
            style={{ transform: `scaleY(${Math.max(0.02, h / 100)})`, transitionDelay: reduced ? undefined : `${i * 18}ms` }}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">One bar per {r.unit}. The darker bar is the busiest slot.</p>
    </div>
  );
}

/* ── Send time ── */

const REGIONS: [string, number, string, string][] = [
  ["Pacific", 2140, "08:00", "17:00"],
  ["Eastern", 5980, "08:00", "20:00"],
  ["Central Europe", 7310, "08:00", "02:00"],
  ["India", 1660, "08:00", "06:30"],
  ["Australia East", 910, "08:00", "11:00"],
];

function SendTimePreview({ playing }: { playing: boolean }) {
  return (
    <div className="relative flex h-full flex-col justify-center gap-2">
      <div className="relative h-14 overflow-hidden rounded-lg border bg-muted/40">
        {[8, 19, 33, 47, 58, 71, 84].map((left, i) => (
          <span
            key={left}
            className={cn("absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-[var(--chart-1)] opacity-25 transition-opacity duration-(--su-dur-base)", playing && "opacity-100")}
            style={{ left: `${left}%`, transitionDelay: playing ? `${200 + i * 260}ms` : "0ms" }}
          />
        ))}
        <span aria-hidden="true" className={cn("absolute inset-0 transition-transform ease-linear", playing ? "translate-x-[92%] duration-[2000ms]" : "translate-x-0 duration-0")}>
          <span className="absolute inset-y-0 left-0 w-px bg-foreground/60" />
        </span>
      </div>
      <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>24 UTC</span>
      </div>
    </div>
  );
}

function SendTimeDetail({ announce }: { announce: (t: string) => void }) {
  const [local, setLocal] = useState(true);
  const id = useId();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 rounded-xl border p-3">
        <label htmlFor={id} className="text-sm">
          <span className="block font-medium">Arrive at 08:00 local time</span>
          <span className="block text-xs text-muted-foreground">Off sends to everyone at 16:00 UTC.</span>
        </label>
        <Switch
          id={id}
          checked={local}
          onCheckedChange={(v) => {
            setLocal(v);
            announce(v ? "Each region gets the issue at 08:00 local time." : "Everyone gets the issue at 16:00 UTC.");
          }}
        />
      </div>
      <table className="w-full text-sm">
        <caption className="sr-only">Arrival time by region</caption>
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="pb-2 font-normal">Region</th>
            <th className="pb-2 text-right font-normal">Readers</th>
            <th className="pb-2 text-right font-normal">Arrives</th>
          </tr>
        </thead>
        <tbody>
          {REGIONS.map(([name, readers, at, fixed]) => (
            <tr key={name} className="border-t">
              <td className="py-2">{name}</td>
              <td className="py-2 text-right text-muted-foreground tabular-nums">{readers.toLocaleString("en-US")}</td>
              <td className="py-2 text-right font-mono tabular-nums">
                <span key={String(local)} className="inline-block motion-safe:animate-[su-spotlight-grid-in_200ms_ease-out]">
                  {local ? at : fixed}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── Split test ── */

function SplitPreview({ playing }: { playing: boolean }) {
  const rows: [string, number, boolean][] = [
    ["A  Your March reading list", 0.46, false],
    ["B  Nine links, one coffee", 0.71, true],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-3">
      {rows.map(([label, w, win], i) => (
        <div key={label} className="flex flex-col gap-1">
          <span className="flex items-center justify-between text-xs">
            <span className="truncate">{label}</span>
            <svg
              viewBox="0 0 16 16"
              className={cn("size-3.5 flex-none text-[var(--chart-3)] opacity-0 transition-opacity duration-(--su-dur-base)", win && playing && "opacity-100 delay-[1100ms]")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
            </svg>
          </span>
          <span className="h-2 overflow-hidden rounded-full bg-muted">
            <span
              className={cn(
                "block h-full origin-left rounded-full transition-transform duration-[900ms] ease-(--su-ease-out)",
                win ? "bg-[var(--chart-1)]" : "bg-[color-mix(in_oklab,var(--chart-1)_40%,transparent)]",
              )}
              style={{ transform: `scaleX(${playing ? w : 0.08})`, transitionDelay: playing ? `${i * 120}ms` : "0ms" }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

function SplitDetail({ announce }: { announce: (t: string) => void }) {
  const [state, setState] = useState<"running" | "sending" | "sent">("running");
  useEffect(() => {
    if (state !== "sending") return;
    const t = window.setTimeout(() => {
      setState("sent");
      announce("Subject B went to the remaining 16,200 readers.");
    }, 900);
    return () => window.clearTimeout(t);
  }, [state, announce]);
  const variants: [string, string, number, number][] = [
    ["A", "Your March reading list", 900, 23.8],
    ["B", "Nine links, one coffee", 900, 34.1],
  ];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">Each subject went to 900 readers. The rest get the winner.</p>
      {variants.map(([k, subject, n, rate]) => (
        <div key={k} className={cn("rounded-xl border p-3", k === "B" && "border-[color-mix(in_oklab,var(--chart-3)_55%,var(--border))]")}>
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-sm">
              <span className="mr-2 font-mono text-xs text-muted-foreground">{k}</span>
              {subject}
            </p>
            <p className="flex-none text-sm font-semibold tabular-nums">{rate}%</p>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full origin-left rounded-full bg-[var(--chart-1)]" style={{ transform: `scaleX(${rate / 50})` }} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {n} readers{k === "B" ? ", ahead by 10.3 points" : ""}
          </p>
        </div>
      ))}
      <Button className="self-start" loading={state === "sending"} aria-disabled={state === "sent" || undefined} onClick={() => state === "running" && setState("sending")}>
        {state === "sent" ? "Sent to 16,200 readers" : "Send B to everyone else"}
      </Button>
    </div>
  );
}

/* ── List cleanup ── */

const ADDRESSES: [string, boolean][] = [
  ["maya@larkfield.example", false],
  ["old-team@quarrybank.example", true],
  ["j.oduya@hollins.example", false],
  ["noreply@tinroof.example", true],
];

function CleanPreview({ playing }: { playing: boolean }) {
  return (
    <ul className="flex h-full flex-col justify-center gap-1.5 font-mono text-[11px]">
      {ADDRESSES.map(([a, bounced], i) => (
        <li
          key={a}
          className={cn(
            "truncate rounded-md border bg-background px-2 py-1 transition-[opacity,translate] duration-(--su-dur-slow) ease-(--su-ease-out)",
            bounced && playing && "translate-x-3 line-through opacity-35",
          )}
          style={{ transitionDelay: playing ? `${300 + i * 140}ms` : "0ms" }}
        >
          {a}
        </li>
      ))}
    </ul>
  );
}

function CleanDetail({ announce }: { announce: (t: string) => void }) {
  const [removed, setRemoved] = useState(false);
  const total = removed ? 18240 - 126 : 18240;
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border p-3">
          <dt className="text-xs text-muted-foreground">Readers on the list</dt>
          <dd className="mt-1 text-xl font-semibold tracking-tight">
            <Odometer value={total} format={(v) => Math.round(v).toLocaleString("en-US")} />
          </dd>
        </div>
        <div className="rounded-xl border p-3">
          <dt className="text-xs text-muted-foreground">Hard bounces, last 90 days</dt>
          <dd className="mt-1 text-xl font-semibold tracking-tight">
            <Odometer value={removed ? 0 : 126} />
          </dd>
        </div>
      </dl>
      <p className="text-sm text-pretty text-muted-foreground">
        {removed
          ? "Removed. Bounced addresses stop costing you sends and stop hurting delivery."
          : "These addresses bounced three times or more. Keeping them makes inbox providers trust your sends less."}
      </p>
      <Button
        variant={removed ? "secondary" : "primary"}
        className="self-start"
        onClick={() => {
          setRemoved((r) => !r);
          announce(removed ? "126 addresses restored." : "126 bounced addresses removed. Undo is available.");
        }}
      >
        {removed ? "Undo" : "Remove 126 addresses"}
      </Button>
    </div>
  );
}

export const SAMPLE_CARDS: SpotlightGridCard[] = [
  {
    id: "opens",
    title: "A live tally of every open",
    blurb: "The count climbs while the issue goes out, with rate and clicks a click away.",
    size: "tall",
    preview: ({ playing, reduced }) => <OpensPreview playing={playing} reduced={reduced} />,
    detail: ({ announce, reduced }) => <OpensDetail announce={announce} reduced={reduced} />,
  },
  {
    id: "send-time",
    title: "Morning, wherever they are",
    blurb: "Each reader gets the issue at eight in their own time zone.",
    size: "wide",
    preview: ({ playing }) => <SendTimePreview playing={playing} />,
    detail: ({ announce }) => <SendTimeDetail announce={announce} />,
  },
  {
    id: "split",
    title: "The better subject wins",
    blurb: "Two subject lines race on a small slice; the rest get the winner.",
    preview: ({ playing }) => <SplitPreview playing={playing} />,
    detail: ({ announce }) => <SplitDetail announce={announce} />,
  },
  {
    id: "clean",
    title: "A list that stays clean",
    blurb: "Addresses that keep bouncing are caught before the next send.",
    preview: ({ playing }) => <CleanPreview playing={playing} />,
    detail: ({ announce }) => <CleanDetail announce={announce} />,
  },
];
