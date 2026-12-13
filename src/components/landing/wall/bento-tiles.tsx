"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";
import { Sparkline } from "@/components/ui/some-uiux/chart/sparkline";
import { ContextWindow, type ContextSegment } from "@/components/ui/some-uiux/context-window/context-window";
import type { DropdownItem } from "@/components/ui/some-uiux/dropdown";
import { GlassSurface } from "@/components/ui/some-uiux/glass-surface/glass-surface";
import { HolographicSheen } from "@/components/ui/some-uiux/holographic-sheen/holographic-sheen";
import { useLive, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { MagicCard } from "@/components/ui/some-uiux/magic-card/magic-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SplitButton } from "@/components/ui/some-uiux/split-button/split-button";
import { SpringPlayground } from "@/components/ui/some-uiux/spring-playground/spring-playground";
import { Switch } from "@/components/ui/some-uiux/switch";
import { useIsMac } from "@/components/site/client-hooks";
import { cn } from "@/lib/some-uiux/utils";
import type { Counts } from "../data";
import { BEZEL_OUTER_SM, FOCUS } from "../section";

/**
 * One bento tile: a tray, a card inside it whose border and fill light up under the pointer, the live demo, and a
 * footer naming the item with a link to its page. The demo is interactive, so the tile itself is not a link.
 */
function Tile({ slug, name, hint, className, bodyClassName, children }: { slug: string; name: string; hint: string; className?: string; bodyClassName?: string; children: ReactNode }) {
  return (
    <li className={cn(BEZEL_OUTER_SM, "flex min-w-0 max-md:w-[86%] max-md:flex-none max-md:snap-start", className)}>
      <MagicCard size={380} className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[16px] p-0 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-20px_rgb(0_0_0/0.18)]">
        <div className={cn("relative flex min-h-0 flex-1 flex-col p-4 sm:p-5", bodyClassName)}>{children}</div>
        <div className="@container flex items-center gap-3 border-t px-4 py-2.5">
          <Link
            href={`/docs/${slug}`}
            prefetch={false}
            className={cn("group/l inline-flex min-h-7 flex-none items-center gap-1 rounded-md whitespace-nowrap text-[13.5px] font-semibold", FOCUS)}
          >
            {name}
            <span aria-hidden="true" className="text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/l:translate-x-0.5">
              →
            </span>
          </Link>
          <span className="ml-auto hidden min-w-0 truncate text-[12.5px] text-muted-foreground @[260px]:inline">{hint}</span>
        </div>
      </MagicCard>
    </li>
  );
}

/* ---------------------------------------------------------------- counts */

/** The counts the tile switches between. */
type CountKey = "total" | "components" | "blocks" | "templates";

function CountTile({ counts }: { counts: Counts }) {
  const [which, setWhich] = useState<CountKey>("total");
  const label = { total: "items", components: "components", blocks: "blocks", templates: "templates" }[which];
  return (
    <Tile slug="animated-number" name="Animated Number" hint="Digits roll" bodyClassName="justify-between gap-4">
      <SegmentedControl
        aria-label="Which count"
        size="sm"
        value={which}
        onValueChange={(v) => setWhich(v as CountKey)}
        options={[
          { value: "total", label: "All" },
          { value: "components", label: "UI" },
          { value: "blocks", label: "Blocks" },
          { value: "templates", label: "Apps" },
        ]}
        className="w-full [&>*]:flex-1"
      />
      <p className="flex flex-col">
        <AnimatedNumber value={counts[which]} className="text-[56px] leading-none font-semibold tracking-[-0.045em] tabular-nums" />
        <span className="mt-2 text-[13px] text-muted-foreground">{label} in this kit</span>
      </p>
    </Tile>
  );
}

/* ---------------------------------------------------------------- keyboard */

/** The keys light up as the visitor holds them; ⌘K (Ctrl K) is the site's own search shortcut, so it really opens. */
function KbdTile() {
  const mac = useIsMac();
  const [down, setDown] = useState<Set<string>>(new Set());
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!["Meta", "Control", "k"].includes(k)) return;
      setDown((s) => (s.has(k) ? s : new Set(s).add(k)));
    };
    const off = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      // A released modifier swallows the other keys' keyup on some systems: let go of everything with it.
      setDown((s) => (k === "Meta" || k === "Control" ? new Set() : s.has(k) ? new Set([...s].filter((x) => x !== k)) : s));
    };
    const clear = () => setDown(new Set());
    // Capture: the site search handles ⌘K and may stop it before it bubbles here.
    window.addEventListener("keydown", on, true);
    window.addEventListener("keyup", off, true);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", on, true);
      window.removeEventListener("keyup", off, true);
      window.removeEventListener("blur", clear);
    };
  }, []);
  const mod = mac ? "Meta" : "Control";
  const key = (k: string, label: string, wide?: boolean) => (
    <Kbd
      aria-label={k === "Meta" ? "Command" : undefined}
      className={cn(
        "h-14 min-w-14 rounded-[12px] border-b-[3px] px-3 text-[20px] text-foreground shadow-[0_1px_0_color-mix(in_oklab,var(--foreground)_6%,transparent)] transition-[translate,border-color,background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out)",
        wide && "min-w-20 text-[15px]",
        down.has(k) && "translate-y-[2px] border-b border-[color:var(--su-accent,#7c6cff)] bg-[color-mix(in_oklab,var(--su-accent,#7c6cff)_12%,var(--card))] text-[color:var(--su-accent,#7c6cff)]",
      )}
    >
      {label}
    </Kbd>
  );
  return (
    <Tile slug="kbd" name="Kbd" hint="Try it now" bodyClassName="items-center justify-center gap-4 text-center">
      <div className="flex items-center gap-2">
        {key(mod, mac ? "⌘" : "Ctrl", !mac)}
        <span aria-hidden="true" className="text-muted-foreground">
          +
        </span>
        {key("k", "K")}
      </div>
      <p className="text-[13px] text-muted-foreground">Press it: the search opens.</p>
    </Tile>
  );
}

/* ---------------------------------------------------------------- holographic pass */

function HoloTile() {
  return (
    <Tile slug="holographic-sheen" name="Holographic Sheen" hint="Hover it" className="md:row-span-2" bodyClassName="items-center justify-center p-5 sm:p-6">
      <HolographicSheen className="flex aspect-[5/7] w-full max-w-[236px] flex-col rounded-[20px] border bg-card p-5 shadow-[0_20px_40px_-24px_rgb(0_0_0/0.45)]">
        <span className="flex items-center justify-between text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          <span>Build week</span>
          <span className="tabular-nums">No. 0142</span>
        </span>
        <span className="mt-auto flex flex-col gap-1">
          <span className="text-[12px] text-muted-foreground">Pass holder</span>
          <span className="text-[22px] leading-tight font-semibold tracking-[-0.02em]">Mira Okafor</span>
        </span>
        <span className="mt-4 flex items-end justify-between border-t pt-3 text-[12px]">
          <span className="flex flex-col">
            <span className="text-muted-foreground">Day</span>
            <span className="font-medium">2 · Workshops</span>
          </span>
          <span className="flex flex-col text-right">
            <span className="text-muted-foreground">Seat</span>
            <span className="font-medium tabular-nums">14C</span>
          </span>
        </span>
      </HolographicSheen>
    </Tile>
  );
}

/* ---------------------------------------------------------------- glass over a moving gradient */

const GLASS_CSS = `
@keyframes lw-drift-a { 0%,100% { transform: translate3d(-10%, -6%, 0) scale(1); } 50% { transform: translate3d(18%, 12%, 0) scale(1.15); } }
@keyframes lw-drift-b { 0%,100% { transform: translate3d(12%, 10%, 0) scale(1.1); } 50% { transform: translate3d(-16%, -8%, 0) scale(0.95); } }
@keyframes lw-drift-c { 0%,100% { transform: translate3d(0, 14%, 0); } 50% { transform: translate3d(-8%, -14%, 0); } }
[data-lw-glass] [data-blob] { animation: 14s var(--su-ease-inout) infinite; will-change: transform; }
[data-lw-glass][data-live="false"] [data-blob] { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { [data-lw-glass] [data-blob] { animation: none; } }
`;

function GlassTile() {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root);
  const [step, setStep] = useState(3);
  return (
    <Tile slug="glass-surface" name="Glass Surface" hint="Frosted over motion" className="md:col-span-2" bodyClassName="p-0">
      <style href="lw-glass" precedence="default">
        {GLASS_CSS}
      </style>
      <div ref={root} data-lw-glass="" data-live={live} className="relative flex flex-1 items-center justify-center overflow-hidden p-5">
        <div aria-hidden="true" className="absolute inset-0 bg-[color-mix(in_oklab,var(--su-accent,#7c6cff)_10%,var(--card))]">
          <span data-blob="" className="absolute top-[-20%] left-[-10%] size-[70%] rounded-full bg-[radial-gradient(closest-side,var(--su-accent,#7c6cff),transparent)] opacity-80 [animation-name:lw-drift-a]" />
          <span data-blob="" className="absolute right-[-12%] bottom-[-30%] size-[75%] rounded-full bg-[radial-gradient(closest-side,var(--chart-3),transparent)] opacity-70 [animation-name:lw-drift-b]" />
          <span data-blob="" className="absolute top-[10%] left-[38%] size-[45%] rounded-full bg-[radial-gradient(closest-side,var(--chart-1),transparent)] opacity-70 [animation-name:lw-drift-c]" />
        </div>
        <GlassSurface material="regular" elevation="lg" className="relative w-full max-w-[380px] p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 flex-none place-items-center rounded-full bg-foreground/[0.06]">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" className="size-4">
                <path d="M3 4.5h10M3 8h7M3 11.5h5" />
              </svg>
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[14px] font-semibold">Drafting the release notes</span>
              <span className="text-[12.5px] text-muted-foreground tabular-nums" aria-live="polite">
                Step {step} of 5
              </span>
            </span>
            <Button size="sm" variant="secondary" className="ml-auto" onClick={() => setStep((s) => (s % 5) + 1)}>
              Next
            </Button>
          </div>
          <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-foreground/[0.08]">
            <div
              className="h-full origin-left rounded-full bg-[color:var(--su-accent,#7c6cff)] transition-transform duration-(--su-dur-slow) ease-(--su-ease-out)"
              style={{ transform: `scaleX(${step / 5})` }}
            />
          </div>
        </GlassSurface>
      </div>
    </Tile>
  );
}

/* ---------------------------------------------------------------- context window */

const k = (n: number) => Math.round(n * 1000);
const FILES = ["billing-spec.md", "invoice.ts", "schema.sql", "retry.ts", "webhooks.ts"];

function ContextTile() {
  const [history, setHistory] = useState(k(66));
  const [files, setFiles] = useState(2);
  const [compacting, setCompacting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const segments: ContextSegment[] = [
    { id: "system", label: "System prompt", tokens: k(5.2), kind: "system" },
    { id: "tools", label: "Tools", tokens: k(14.6), kind: "tools" },
    { id: "history", label: "Conversation", tokens: history, kind: "history" },
    { id: "files", label: "Files", tokens: 0, kind: "files", parts: FILES.slice(0, files).map((f, i) => ({ id: f, label: f, tokens: k(6 + i * 2.4) })) },
    { id: "output", label: "Output reserve", tokens: k(16), kind: "output" },
  ];
  const compact = () => {
    setCompacting(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setHistory((h) => Math.round(h * 0.35));
      setCompacting(false);
    }, 700);
  };
  const add = () => {
    setHistory((h) => h + k(14));
    setFiles((f) => Math.min(FILES.length, f + 1));
  };
  return (
    <Tile slug="context-window" name="Context Window" hint="Fill it, then compact" className="md:col-span-2" bodyClassName="justify-center">
      <ContextWindow
        segments={segments}
        limit={k(160)}
        title="Context"
        // Our own pair of actions replaces the built-in Compact button, so Compact is drawn here too.
        action={
          <span className="flex gap-1.5">
            <Button size="sm" variant="secondary" onClick={add} disabled={compacting}>
              Add a turn
            </Button>
            <Button size="sm" variant={history > k(80) ? "primary" : "secondary"} onClick={compact} loading={compacting} disabled={compacting || history <= k(20)}>
              Compact
            </Button>
          </span>
        }
        className="w-full border-0 bg-transparent p-0 shadow-none"
      />
    </Tile>
  );
}

/* ---------------------------------------------------------------- live metric */

/** A smooth, repeating demo signal: the same numbers on the server and in every visit. */
const wave = (i: number) => Math.round(820 + Math.sin(i / 3) * 160 + Math.sin(i / 1.7) * 70 + ((i * 37) % 11) * 9);
const WINDOW = 28;

function MetricTile() {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setT((x) => x + 1), 1400);
    return () => clearInterval(id);
  }, [live]);
  const values = Array.from({ length: WINDOW }, (_, i) => wave(t + i));
  const now = values[values.length - 1];
  const prev = values[values.length - 2];
  const up = now >= prev;
  return (
    <Tile slug="chart" name="Chart · Sparkline" hint="Moves while on screen" className="md:col-span-2" bodyClassName="gap-3">
      <div ref={root} className="flex items-start justify-between gap-4">
        <div className="flex flex-col">
          <span className="text-[13px] text-muted-foreground">Tokens per second</span>
          <span className="mt-1 flex items-baseline gap-2">
            <AnimatedNumber value={now} className="text-[40px] leading-none font-semibold tracking-[-0.04em] tabular-nums" />
            <span className={cn("text-[13px] font-medium tabular-nums", up ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
              {up ? "▲" : "▼"} {Math.abs(now - prev)}
            </span>
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] text-muted-foreground">
          <span className={cn("size-1.5 rounded-full", live ? "bg-emerald-500" : "bg-foreground/30")} />
          {live ? "Simulated" : "Paused"}
        </span>
      </div>
      <Sparkline values={values} label={`Tokens per second, last ${WINDOW} readings`} area smooth fluid height={96} className="mt-auto w-full" color="var(--su-accent,#7c6cff)" />
    </Tile>
  );
}

/* ---------------------------------------------------------------- split button */

const RUN_ITEMS: DropdownItem[] = [
  { id: "failed", label: "Run on failed rows", trailing: <span className="text-xs text-muted-foreground tabular-nums">7</span> },
  { id: "fast", label: "Run with a fast model" },
  { id: "nightly", label: "Schedule nightly" },
];
const OUTCOME: Record<string, string> = {
  run: "Ran 240 rows: 231 passed, 9 to review.",
  failed: "Ran the 7 failed rows: 6 pass now.",
  fast: "Ran 240 rows on the fast model: 224 passed.",
  nightly: "Scheduled for every night at 02:00.",
};

function SplitTile() {
  const [last, setLast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (id: string) => {
    setBusy(true);
    setLast(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setBusy(false);
      setLast(id);
    }, 900);
  };
  return (
    <Tile slug="split-button" name="Split Button" hint="Or open ▾" bodyClassName="items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-muted-foreground">Eval · support-replies</span>
        <span className="text-[15px] font-semibold">240 rows ready</span>
      </div>
      <SplitButton items={RUN_ITEMS} onSelect={(it) => go(it.id)} loading={busy} onClick={() => go("run")} menuLabel="More ways to run">
        Run eval
      </SplitButton>
      <p aria-live="polite" className="min-h-10 text-[13px] leading-5 text-muted-foreground">
        {busy ? "Running…" : last ? OUTCOME[last] : "Run it, or pick another way from the menu."}
      </p>
    </Tile>
  );
}

/* ---------------------------------------------------------------- switches */

function SwitchTile() {
  const [stream, setStream] = useState(true);
  const [sources, setSources] = useState(true);
  const [ask, setAsk] = useState(false);
  return (
    <Tile slug="switch" name="Switch" hint="Shape the answer" bodyClassName="gap-3">
      <div className="flex flex-col gap-2.5 text-[13.5px]">
        <Switch checked={stream} onCheckedChange={setStream} label="Stream the answer" />
        <Switch checked={sources} onCheckedChange={setSources} label="Show sources" />
        <Switch checked={ask} onCheckedChange={setAsk} label="Ask before tools" />
      </div>
      <div className="mt-auto rounded-[12px] border bg-muted/40 p-3 text-[12.5px] leading-5">
        {ask && <span className="mb-1.5 block font-medium text-amber-700 dark:text-amber-400">Wants to run search_docs · Allow?</span>}
        <span>
          Refunds post in 5 to 7 days{sources && <sup className="ml-0.5 font-semibold text-[color:var(--su-accent,#7c6cff)]">1</sup>}
          {stream && <span aria-hidden="true" className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 bg-foreground/60" />}
        </span>
      </div>
    </Tile>
  );
}

/* ---------------------------------------------------------------- grid */

/** The tiles' names in grid order, for the phone row's "3 of 9" label. */
const NAMES = ["Spring Playground", "Holographic Sheen", "Animated Number", "Kbd", "Glass Surface", "Context Window", "Chart · Sparkline", "Split Button", "Switch"];

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d={d} />
  </svg>
);

/**
 * The bento: nine small live demos, each one interaction, each linking to its item. Four columns from 1024px with
 * fixed row heights (no shift as demos change), two from 768px. On a phone the nine stacked would be four screens
 * tall, so they become one row that swipes and snaps a tile at a time, every tile still live, with previous / next
 * buttons and a "3 of 9" line that follows the swipe.
 */
export function BentoTiles({ counts }: { counts: Counts }) {
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);

  // The tile whose left edge is nearest the row's start is the current one: measured on scroll, one frame at a time.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const tiles = [...el.children] as HTMLElement[];
      const start = el.scrollLeft + tiles[0].offsetLeft;
      let best = 0;
      tiles.forEach((t, i) => {
        if (Math.abs(t.offsetLeft - start) < Math.abs(tiles[best].offsetLeft - start)) best = i;
      });
      // The last tile cannot reach the start: at the end of the row, it is the current one.
      setAt(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 ? tiles.length - 1 : best);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const go = (i: number) => {
    const el = list.current;
    const tiles = el ? ([...el.children] as HTMLElement[]) : [];
    if (!el || !tiles[i]) return;
    el.scrollTo({ left: tiles[i].offsetLeft - tiles[0].offsetLeft, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div>
      <ul
        ref={list}
        id={listId}
        className={cn(
          "grid grid-cols-1 gap-3 md:grid-flow-dense md:grid-cols-2 lg:auto-rows-[minmax(264px,auto)] lg:grid-cols-4",
          // A phone: one row that swipes, a tile and a bit of the next in view, snapping to each tile's start.
          "max-md:-mx-4 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:overflow-x-auto max-md:scroll-px-4 max-md:px-4 max-md:pb-1 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden",
          "max-md:sm:-mx-6 max-md:sm:scroll-px-6 max-md:sm:px-6",
        )}
      >
        <Tile slug="spring-playground" name="Spring Playground" hint="Tune stiffness, damping, mass" className="md:col-span-2 lg:row-span-2" bodyClassName="p-3 sm:p-4">
          <SpringPlayground code={false} graph={false} presets={[]} className="min-h-0 flex-1 border-0 bg-transparent p-1 shadow-none" />
        </Tile>
        <HoloTile />
        <CountTile counts={counts} />
        <KbdTile />
        <GlassTile />
        <ContextTile />
        <MetricTile />
        <SplitTile />
        <SwitchTile />
      </ul>
      <div className="mt-4 flex items-center justify-between gap-3 md:hidden">
        <button
          type="button"
          onClick={() => go((at + NAMES.length - 1) % NAMES.length)}
          aria-controls={listId}
          aria-label="Previous tile"
          className={cn("grid size-11 flex-none place-items-center rounded-full border bg-card text-muted-foreground transition-colors duration-(--su-dur-fast) hover:text-foreground", FOCUS)}
        >
          <Arrow d="M10 3.5 5.5 8l4.5 4.5" />
        </button>
        <div className="flex min-w-0 flex-col items-center gap-2">
          <span aria-hidden="true" className="flex gap-1.5">
            {NAMES.map((n, i) => (
              <span
                key={n}
                className={cn(
                  "h-1.5 rounded-full transition-[width,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                  i === at ? "w-5 bg-foreground/70" : "w-1.5 bg-foreground/20",
                )}
              />
            ))}
          </span>
          <p aria-live="polite" className="truncate text-[13px] text-muted-foreground tabular-nums">
            <span className="text-foreground">{NAMES[at]}</span> · {at + 1} of {NAMES.length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => go((at + 1) % NAMES.length)}
          aria-controls={listId}
          aria-label="Next tile"
          className={cn("grid size-11 flex-none place-items-center rounded-full border bg-card text-muted-foreground transition-colors duration-(--su-dur-fast) hover:text-foreground", FOCUS)}
        >
          <Arrow d="M6 3.5 10.5 8 6 12.5" />
        </button>
      </div>
    </div>
  );
}
