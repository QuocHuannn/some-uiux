"use client";
/**
 * Hero Aurora: a full-screen opening section. Curtains of coloured light climb behind the heading and their colour runs
 * around the edge of a frosted app window. Inside, a sample bill turns up about two seconds after the section is
 * visible, gets a progress line while it is read, then shows its budget, purchase order, approver and reasons. The
 * second button, or one key, drops in another bill.
 *
 * Curtains and edge light are CSS keyframes on transforms that pause when the section is hidden or the tab is in the
 * background. React only renders on a new or booked bill, and unmount clears every pending timer.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, useFlip } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { buttonClass } from "../button";
import { Kbd } from "../kbd";
import { Spinner } from "../spinner";
import {
  HERO_AURORA_LABELS,
  SAMPLE_BUDGETS,
  SAMPLE_INCOMING,
  SAMPLE_INVOICES,
  type HeroAuroraBudget,
  type HeroAuroraIncoming,
  type HeroAuroraInvoice,
  type HeroAuroraLabels,
  type HeroAuroraMenuItem,
} from "./hero-aurora-data";

export type { HeroAuroraBudget, HeroAuroraIncoming, HeroAuroraInvoice, HeroAuroraLabels, HeroAuroraMenuItem } from "./hero-aurora-data";
export { HERO_AURORA_LABELS, SAMPLE_BUDGETS, SAMPLE_INCOMING, SAMPLE_INVOICES } from "./hero-aurora-data";

export interface HeroAuroraProps {
  /** Main heading. Plain text animates in one word at a time. */
  title?: ReactNode;
  /** The heading element of the title. Default "h1". */
  as?: "h1" | "h2" | "h3";
  description?: ReactNode;
  startLabel?: string;
  /** Makes the main button a link to this address. onStart is not used then. */
  startHref?: string;
  /** Label shown beside a check mark after onStart succeeds. */
  startDoneLabel?: string;
  /** The secondary action that sends the next sample invoice into the window. */
  sampleLabel?: string;
  /** Small print below the buttons. Success or failure text takes its place. */
  footnote?: ReactNode;
  /** Names the sample window for screen readers. */
  product?: string;
  /** Workspace name in the window's header. */
  workspace?: string;
  /** The lines of the window's sidebar. Default Inbox, Approvals, Vendors and Budgets, counting only budgets you pass. */
  menu?: HeroAuroraMenuItem[];
  /** The window's words, for a product that does not book invoices. Default HERO_AURORA_LABELS. */
  labels?: Partial<HeroAuroraLabels>;
  budgets?: HeroAuroraBudget[];
  /** Invoices already booked, newest first. New ids continue after the highest number, with the first id's prefix. */
  invoices?: HeroAuroraInvoice[];
  /** Bills waiting to come in, used in order and then from the top again. The first comes by itself about two seconds after the section is visible. */
  incoming?: HeroAuroraIncoming[];
  /** Starting value of the booked-today count. */
  bookedToday?: number;
  /** How long, in seconds, the progress line runs before a bill is booked (0.6 under reduced motion). */
  readDelay?: number;
  /** Key that drops in a sample bill. Ignored when the section is out of view, inside text fields, with modifiers held or on auto-repeat. Pass null to disable. */
  shortcut?: string | null;
  /** "pill" (default): the hero's own round, taller buttons. "standard": the look and size of the kit's large Button, to match the rest of a page. */
  buttons?: "pill" | "standard";
  /** Runs on the primary action. Resolve for the done state; reject with an Error to show its message and Try again. Leave it out and a 0.9 s fake request runs. */
  onStart?: () => void | Promise<void>;
  /** Called when an invoice is booked, with the invoice it became. */
  onBook?: (invoice: HeroAuroraInvoice) => void;
  className?: string;
}

interface Row extends HeroAuroraInvoice {
  reading?: boolean;
}

type StartState = "idle" | "busy" | "done" | "error";

const MAX_ROWS = 8;
const FIRST_ARRIVAL = 2200;

/** The highest trailing number among the ids, so new invoices continue the sequence. */
const highestNumber = (rows: HeroAuroraInvoice[]) => rows.reduce((m, r) => Math.max(m, Number(/(\d+)$/.exec(r.id)?.[1] ?? 0)), 0);

/** Fills in the words in braces. */
const fill = (text: string, words: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, k: string) => words[k] ?? all);

const dotOf = (budget?: HeroAuroraBudget) => budget?.color ?? `oklch(0.68 0.14 ${budget?.hue ?? 0})`;

export function HeroAurora(props: HeroAuroraProps) {
  // The sample product fills the window when none of the window's data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { budgets: SAMPLE_BUDGETS, invoices: SAMPLE_INVOICES, incoming: SAMPLE_INCOMING, bookedToday: 23, workspace: "Harbor & Co", menu: undefined });
  return <Hero key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function Hero({ data, sample }: { data: HeroAuroraProps; sample: boolean }) {
  const {
    title = "Invoices that file themselves",
    as: Heading = "h1",
    product = sample ? "Ferrule" : "",
    description = sample ? `${product} reads every bill the moment it lands, finds the purchase order behind it and books it to the right budget. Approvers only see what needs a decision.` : undefined,
    startLabel = "Get started",
    startHref,
    startDoneLabel = "You're in",
    sampleLabel = "Send a sample invoice",
    footnote = sample ? "Free for 30 days on your own invoices. Cancel any time." : undefined,
    workspace,
    menu,
    labels,
    budgets = NONE,
    invoices = NONE,
    incoming = NONE,
    bookedToday,
    readDelay = 1.6,
    shortcut = "i",
    buttons = "pill",
    onStart,
    onBook,
    className,
  } = data;
  const text = { ...HERO_AURORA_LABELS, ...labels };
  const idPrefix = invoices[0]?.id.replace(/\d+$/, "") ?? "INV-";
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const [rows, setRows] = useState<Row[]>(() => invoices.slice(0, MAX_ROWS));
  const [count, setCount] = useState(bookedToday ?? 0);
  const [picked, setSelected] = useState<string | null>(null);
  const selected = picked ?? invoices[0]?.id ?? null;
  // Invoices and a count that come after mount, or change outside, take their place under what arrived here.
  const [given, setGiven] = useState({ invoices, bookedToday });
  if (given.invoices !== invoices || given.bookedToday !== bookedToday) {
    setGiven({ invoices, bookedToday });
    setRows((rs) => [...rs.filter((r) => ![...given.invoices, ...invoices].some((i) => i.id === r.id)), ...invoices].slice(0, MAX_ROWS));
    if (given.bookedToday !== bookedToday) setCount(bookedToday ?? 0);
  }
  const [wide, setWide] = useState(false);
  const [start, setStart] = useState<StartState>("idle");
  const [error, setError] = useState("");
  const [announce, setAnnounce] = useState("");
  const timers = useRef(new Set<number>());
  const seq = useRef(0);
  const sent = useRef(0);
  const lastNo = useRef(0);
  // Not read in `send`: an invoice list built on every render would start the wait for the first bill over and over.
  useEffect(() => {
    lastNo.current = Math.max(lastNo.current, highestNumber(invoices));
  }, [invoices]);
  const touched = useRef(false);
  const alive = useRef(true);
  const focusedRow = useRef<string | null>(null);
  const sampleBtn = useRef<HTMLButtonElement>(null);
  const startBusy = useRef(false);

  useFlip(listRef, { selector: ":scope > [data-su-flip]" });

  // A focused row that drops out of the capped list hands focus to the newest selectable row, or to the send action
  // when every row is still being read.
  useLayoutEffect(() => {
    const id = focusedRow.current;
    if (!id || rows.some((r) => r.id === id)) return;
    focusedRow.current = null;
    (listRef.current?.querySelector<HTMLButtonElement>("button") ?? sampleBtn.current)?.focus();
  }, [rows]);

  useEffect(() => {
    alive.current = true;
    const t = timers.current;
    return () => {
      alive.current = false;
      t.forEach((id) => window.clearTimeout(id));
      t.clear();
    };
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      if (alive.current) fn();
    }, ms);
    timers.current.add(id);
  }, []);

  // Selectable rows and the side pane need at least 860px of window.
  useEffect(() => {
    const el = win.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 860));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const arrived = labels?.arrived ?? HERO_AURORA_LABELS.arrived;
  const bookedText = labels?.booked ?? HERO_AURORA_LABELS.booked;
  const send = useCallback(
    (byUser: boolean) => {
      if (!incoming.length) return;
      if (byUser) touched.current = true;
      const item = incoming[sent.current % incoming.length];
      sent.current += 1;
      const key = `reading-${++seq.current}`;
      setRows((rs) => [{ ...item, id: key, age: "now", reading: true }, ...rs].slice(0, MAX_ROWS));
      if (byUser) setAnnounce(fill(arrived, { vendor: item.vendor }));
      later(
        () => {
          lastNo.current += 1;
          const id = `${idPrefix}${lastNo.current}`;
          const booked: HeroAuroraInvoice = { ...item, id, age: "now" };
          setRows((rs) => rs.map((r) => (r.id === key ? booked : r)));
          setCount((c) => c + 1);
          setSelected((s) => (byUser || s === key ? id : s));
          const budget = budgets.find((b) => b.id === item.budget)?.name ?? item.budget;
          if (byUser) setAnnounce(fill(bookedText, { vendor: item.vendor, budget, approver: item.approver, po: item.po ? `, ${item.po}` : "" }));
          onBook?.(booked);
        },
        (reduced ? 0.6 : readDelay) * 1000,
      );
    },
    [incoming, later, readDelay, reduced, budgets, onBook, idPrefix, arrived, bookedText],
  );

  // The first invoice arrives on its own once the hero is seen, unless the visitor already sent one.
  const autoDone = useRef(false);
  useEffect(() => {
    // With nothing to send yet it waits: what comes in can be there after mount.
    if (!inView || !visible || autoDone.current || !incoming.length) return;
    const id = window.setTimeout(() => {
      autoDone.current = true;
      if (!touched.current) send(false);
    }, FIRST_ARRIVAL);
    return () => window.clearTimeout(id);
  }, [inView, visible, send, incoming.length]);

  // The shortcut key: only on screen, never in a field, never with modifiers or key repeat.
  useEffect(() => {
    if (!shortcut || !inView) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== shortcut.toLowerCase()) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      send(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shortcut, inView, send]);

  const runStart = async () => {
    if (startBusy.current || start === "done") return;
    touched.current = true;
    startBusy.current = true;
    setStart("busy");
    setError("");
    try {
      if (onStart) await onStart();
      else await new Promise<void>((r) => later(r, 900));
      if (!alive.current) return;
      setStart("done");
      setAnnounce(onStart ? `${startDoneLabel}.` : `${startDoneLabel}. ${text.demo}`);
    } catch (e) {
      if (!alive.current) return;
      const msg = e instanceof Error && e.message ? e.message : text.failed;
      setStart("error");
      setError(msg);
      setAnnounce(`${msg}. ${text.retry}.`);
    } finally {
      startBusy.current = false;
    }
  };

  const live = inView && visible && !reduced;
  const words = typeof title === "string" ? title.split(" ") : null;
  const rise = (i: number): CSSProperties | undefined =>
    reduced
      ? undefined
      : {
          animation: `su-hero-aurora-word 760ms cubic-bezier(0.2, 0, 0, 1) ${i * 70}ms backwards`,
        };
  const after = (words?.length ?? 2) * 70;
  const shown = rows.find((r) => r.id === selected) ?? rows.find((r) => !r.reading) ?? null;
  const budgetOf = (id: string) => budgets.find((b) => b.id === id);
  const confirm = start === "done" ? (onStart ? `${startDoneLabel}. ${text.done}` : text.demo) : start === "error" ? `${error}. ${text.retry}.` : null;
  const reading = rows.filter((r) => r.reading).length;
  const lines: HeroAuroraMenuItem[] = menu ?? [{ label: "Inbox" }, { label: "Approvals", count: sample ? 4 : undefined }, { label: "Vendors" }, { label: "Budgets", count: budgets.length || undefined }];
  const startLook = cn(
    buttons === "standard"
      ? buttonClass("primary", "lg", false, "inline-grid")
      : "inline-grid h-11 cursor-pointer place-items-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-[opacity,scale] duration-(--su-dur-fast) hover:opacity-90 active:scale-[0.98]",
    focusRing,
  );

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-h`}
      data-paused={live ? undefined : ""}
      className={cn(
        "group/ha @container relative isolate flex min-h-svh flex-col overflow-hidden bg-background text-foreground",
        "[--su-ha-a:var(--chart-4)] [--su-ha-b:var(--chart-5)] [--su-ha-c:var(--su-brand,var(--chart-1))] dark:[--su-ha-a:var(--chart-3)] dark:[--su-ha-b:var(--su-brand,var(--chart-1))] dark:[--su-ha-c:oklch(0.72_0.13_195)]",
        className,
      )}
    >
      <MotionStyle />
      <Aurora reduced={reduced} />

      <div className="relative mx-auto w-full max-w-6xl px-5 pt-16 text-center @3xl:px-10 @3xl:pt-24 @5xl:text-left">
        <Heading id={`${uid}-h`} className="font-heading mx-auto max-w-[14ch] text-4xl leading-[1.05] font-semibold tracking-tight text-balance @lg:text-5xl @3xl:text-6xl @5xl:mx-0">
          {words
            ? words.map((w, i) => (
                <span key={i} className="inline-block whitespace-pre" style={rise(i)}>
                  {w}
                  {i < words.length - 1 ? " " : ""}
                </span>
              ))
            : title}
        </Heading>
        {description ? (
          <p
            className="mx-auto mt-5 max-w-xl text-base text-pretty text-muted-foreground @3xl:text-lg @5xl:mx-0"
            style={
              reduced
                ? undefined
                : {
                    animation: `su-hero-aurora-word 700ms cubic-bezier(0.2, 0, 0, 1) ${after + 80}ms backwards`,
                  }
            }
          >
            {description}
          </p>
        ) : null}
        <div
          className="mt-8 flex flex-col items-stretch justify-center gap-3 whitespace-nowrap @md:flex-row @md:items-center @5xl:justify-start"
          style={
            reduced
              ? undefined
              : {
                  animation: `su-hero-aurora-word 700ms cubic-bezier(0.2, 0, 0, 1) ${after + 180}ms backwards`,
                }
          }
        >
          {startHref !== undefined ? (
            <a href={startHref} className={startLook}>
              {startLabel}
            </a>
          ) : (
            <button type="button" onClick={runStart} aria-busy={start === "busy" || undefined} className={startLook}>
              {/* Every label sits in the same cell, so the button keeps its width through busy and done. */}
              {/* Only the visible label is exposed, so the button's name is the state it shows. */}
              <span aria-hidden={start === "busy" || start === "done" || undefined} className={cn("col-start-1 row-start-1 transition-opacity", start === "idle" || start === "error" ? "" : "opacity-0")}>
                {start === "error" ? text.retry : startLabel}
              </span>
              <span aria-hidden="true" className="invisible col-start-1 row-start-1">
                {startLabel}
              </span>
              <span aria-hidden={start !== "busy" || undefined} className={cn("col-start-1 row-start-1 transition-opacity", start === "busy" ? "" : "opacity-0")}>
                <Spinner className="size-4" label={text.starting} />
              </span>
              <span
                aria-hidden={start !== "done" || undefined}
                className={cn("col-start-1 row-start-1 inline-flex items-center gap-1.5 transition-opacity", start === "done" ? "" : "opacity-0")}
              >
                <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                </svg>
                {startDoneLabel}
              </span>
            </button>
          )}
          {incoming.length > 0 && <button
            ref={sampleBtn}
            type="button"
            onClick={() => send(true)}
            aria-keyshortcuts={shortcut ? shortcut.toUpperCase() : undefined}
            className={cn(
              buttons === "standard"
                ? buttonClass("secondary", "lg")
                : "inline-flex h-11 cursor-pointer items-center justify-center gap-2.5 rounded-full border bg-background/60 px-5 text-sm font-medium backdrop-blur-md transition-colors duration-(--su-dur-fast) hover:bg-background/90",
              focusRing,
            )}
          >
            {sampleLabel}
            {shortcut ? (
              <Kbd size="sm" aria-hidden="true" className="uppercase">
                {shortcut}
              </Kbd>
            ) : null}
          </button>}
        </div>
        <p
          className="mt-4 min-h-5 text-xs text-muted-foreground"
          style={
            reduced
              ? undefined
              : {
                  animation: `su-hero-aurora-word 700ms cubic-bezier(0.2, 0, 0, 1) ${after + 260}ms backwards`,
                }
          }
        >
          <span
            key={start}
            className={cn(confirm && "inline-block", start === "error" && "text-destructive")}
            style={confirm && !reduced ? { animation: "su-hero-aurora-in 220ms ease-out" } : undefined}
          >
            {confirm ?? footnote}
          </span>
        </p>
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
      </div>

      {/* The window is taller than the room under the text, so the section's lower edge cuts it off. */}
      <div className="relative mt-12 flex-1 px-3 [perspective:1600px] @3xl:mt-16 @3xl:px-10">
        <div
          className="relative mx-auto max-w-6xl origin-bottom"
          style={
            reduced
              ? undefined
              : {
                  animation: `su-hero-aurora-tilt 1300ms cubic-bezier(0.2, 0, 0, 1) ${after + 200}ms backwards`,
                }
          }
        >
          <div
            aria-hidden="true"
            className="absolute -inset-x-10 -top-24 h-48 rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--su-ha-c)_45%,transparent),transparent)] opacity-60 blur-2xl"
          />
          <div className="relative overflow-hidden rounded-t-[22px] p-[1.5px]">
            <div
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,color-mix(in_oklab,var(--su-ha-a)_90%,white)_40deg,transparent_100deg,transparent_180deg,color-mix(in_oklab,var(--su-ha-c)_90%,white)_220deg,transparent_290deg)] opacity-80 motion-safe:animate-[su-hero-aurora-rim_16s_linear_infinite] group-data-[paused]/ha:[animation-play-state:paused]"
            />
            <div
              ref={win}
              role="group"
              aria-label={fill(text.window, { product }).trim()}
              className="@container relative h-[480px] overflow-hidden rounded-t-[20.5px] bg-background/85 backdrop-blur-xl @3xl:h-[560px]"
            >
              <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                <div className="flex min-w-0 items-center gap-2 text-sm">
                  <span aria-hidden="true" className="size-2.5 flex-none rounded-full bg-[var(--su-ha-c)]" />
                  {workspace && <span className="truncate font-medium">{workspace}</span>}
                  {workspace && <span className="text-muted-foreground">/</span>}
                  <span className={workspace ? "text-muted-foreground" : "font-medium"}>{text.list}</span>
                </div>
                {bookedToday !== undefined && <p className="flex-none text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    <Odometer value={count} />
                  </span>{" "}
                  {text.counter}
                </p>}
              </div>
              <div className="flex h-full">
                <div aria-hidden="true" className="hidden w-44 flex-none flex-col gap-0.5 border-r p-2 text-[13px] @min-[620px]:flex">
                  {lines.map((m, i) => (
                    <span key={m.label} className={cn("flex items-center justify-between rounded-md px-2.5 py-1.5", i === 0 ? "bg-muted font-medium" : "text-muted-foreground")}>
                      {m.label}
                      <span className="text-xs text-muted-foreground tabular-nums">{m.count ?? (i === 0 && reading > 0 ? reading : "")}</span>
                    </span>
                  ))}
                  {text.status && (
                    <span className="mt-3 flex items-center gap-1.5 px-2.5 text-xs text-muted-foreground">
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--chart-3)]" />
                      {text.status}
                    </span>
                  )}
                </div>
                <ul ref={listRef} aria-label={text.list} className="min-w-0 flex-1 overflow-hidden p-1.5">
                  {rows.length === 0 && <li className="px-2.5 py-10 text-center text-[13px] text-muted-foreground">{text.empty}</li>}
                  {rows.map((r) => {
                    const b = budgetOf(r.budget);
                    const on = wide && shown?.id === r.id;
                    const inner = (
                      <>
                        <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-md bg-muted text-[11px] font-semibold">
                          {r.vendor.slice(0, 1)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium">{r.vendor}</span>
                          <span className="block truncate text-xs text-muted-foreground">{r.reading ? text.reading : `${r.id} · ${r.ref}`}</span>
                        </span>
                        {r.reading ? (
                          <span className="hidden w-28 flex-none text-xs text-muted-foreground @min-[620px]:block">{text.matching}</span>
                        ) : (
                          <span
                            key="b"
                            className="hidden w-28 flex-none items-center gap-1.5 text-xs @min-[620px]:flex"
                            style={
                              reduced
                                ? undefined
                                : {
                                    animation: "su-hero-aurora-in 320ms ease-out",
                                  }
                            }
                          >
                            <span
                              aria-hidden="true"
                              className="size-2 flex-none rounded-full"
                              style={{ background: dotOf(b) }}
                            />
                            <span className="truncate">{b?.name ?? r.budget}</span>
                          </span>
                        )}
                        <span className="w-20 flex-none text-right text-[13px] tabular-nums">{r.amount}</span>
                        <span className="hidden w-9 flex-none text-right text-xs text-muted-foreground @min-[620px]:block">{r.age}</span>
                        {r.reading ? (
                          <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-0.5 overflow-hidden rounded-full bg-muted">
                            <span
                              className="block h-full origin-left bg-[var(--su-ha-c)]"
                              style={{
                                animation: `su-hero-aurora-read ${(reduced ? 0.6 : readDelay) * 1000}ms linear forwards`,
                              }}
                            />
                          </span>
                        ) : null}
                      </>
                    );
                    return (
                      <li
                        key={r.id}
                        data-su-flip={r.id}
                        className="relative"
                        style={
                          r.reading && !reduced
                            ? {
                                animation: "su-hero-aurora-drop 360ms cubic-bezier(0.2, 0, 0, 1)",
                              }
                            : undefined
                        }
                      >
                        {wide && !r.reading ? (
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => setSelected(r.id)}
                            onFocus={() => (focusedRow.current = r.id)}
                            onBlur={(e) => {
                              // Removal also blurs; only a row still on the page really lost focus.
                              const el = e.currentTarget;
                              queueMicrotask(() => {
                                if (el.isConnected && focusedRow.current === r.id) focusedRow.current = null;
                              });
                            }}
                            className={cn(
                              "relative flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-(--su-dur-fast)",
                              on ? "bg-muted" : "hover:bg-muted/50",
                              focusRing,
                            )}
                          >
                            {inner}
                          </button>
                        ) : (
                          <div className={cn("relative flex items-center gap-3 rounded-lg px-2.5 py-2", on && "bg-muted")}>{inner}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {wide && shown ? <Detail invoice={shown} budget={budgetOf(shown.budget)} labels={text} reduced={reduced} /> : null}
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </div>
    </section>
  );
}

function Detail({ invoice, budget, labels, reduced }: { invoice: Row; budget?: HeroAuroraBudget; labels: HeroAuroraLabels; reduced: boolean }) {
  const po = invoice.po ?? labels.noPo;
  const [before, after = ""] = labels.next.split("{approver}");
  return (
    <section aria-label={fill(labels.detail, { vendor: invoice.vendor })} className="w-72 flex-none border-l p-4">
      <div key={invoice.id} style={reduced ? undefined : { animation: "su-hero-aurora-in 240ms ease-out" }}>
        <p className="text-xs text-muted-foreground">
          {invoice.id} · {invoice.ref}
        </p>
        <p className="mt-1 truncate text-sm font-medium">{invoice.vendor}</p>
        {invoice.amount && <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{invoice.amount}</p>}
        <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5">
            <span aria-hidden="true" className="size-2 rounded-full" style={{ background: dotOf(budget) }} />
            {budget?.name ?? invoice.budget}
          </span>
          {po && <span className="rounded-full border px-2 py-0.5 text-muted-foreground">{po}</span>}
        </div>
        <p className="mt-5 text-xs font-medium text-muted-foreground">{labels.reasons}</p>
        <ul className="mt-2 space-y-2 text-[13px]">
          {invoice.reasons.map((r, i) => (
            <li
              key={r}
              className="flex gap-2"
              style={
                reduced
                  ? undefined
                  : {
                      animation: `su-hero-aurora-in 280ms ease-out ${120 + i * 90}ms backwards`,
                    }
              }
            >
              <svg
                viewBox="0 0 16 16"
                className="mt-0.5 size-3.5 flex-none text-[var(--chart-3)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
              </svg>
              <span className="text-pretty">{r}</span>
            </li>
          ))}
        </ul>
        {invoice.approver && (
          <p className="mt-5 border-t pt-3 text-xs text-muted-foreground">
            {before}
            <span className="font-medium text-foreground">{invoice.approver}</span>
            {after}
          </p>
        )}
      </div>
    </section>
  );
}

/** Seven soft curtains of light, swaying on long offset loops; the layer rises from the horizon once on load. */
function Aurora({ reduced }: { reduced: boolean }) {
  const curtains: [number, number, number, number, string][] = [
    // left %, width %, tilt deg, loop s, colour var
    [-6, 22, -14, 19, "--su-ha-a"],
    [10, 16, -6, 23, "--su-ha-c"],
    [24, 20, 4, 17, "--su-ha-b"],
    [42, 14, -3, 27, "--su-ha-a"],
    [55, 22, 8, 21, "--su-ha-c"],
    [72, 16, 14, 25, "--su-ha-b"],
    [86, 22, 20, 18, "--su-ha-a"],
  ];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 origin-bottom overflow-hidden"
      style={
        reduced
          ? undefined
          : {
              animation: "su-hero-aurora-rise 2200ms cubic-bezier(0.2, 0, 0, 1) backwards",
            }
      }
    >
      {curtains.map(([left, width, tilt, loop, color], i) => (
        <div
          key={i}
          className="absolute top-[-10%] h-[95%] origin-bottom opacity-45 blur-3xl motion-safe:animate-[su-hero-aurora-sway_var(--su-loop)_ease-in-out_infinite_alternate] group-data-[paused]/ha:[animation-play-state:paused] dark:opacity-55"
          style={
            {
              left: `${left}%`,
              width: `${width}%`,
              "--su-tilt": `${tilt}deg`,
              "--su-loop": `${loop}s`,
              animationDelay: `-${i * 3.7}s`,
              transform: `rotate(${tilt}deg)`,
              background: `linear-gradient(to top, transparent 5%, color-mix(in oklab, var(${color}) 85%, transparent) 45%, transparent 95%)`,
            } as CSSProperties
          }
        />
      ))}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background via-background/70 to-transparent" />
    </div>
  );
}

export default HeroAurora;
