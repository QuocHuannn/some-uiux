"use client";
/** @registry name="template-job-board" type="block" title="Job Board" description="A job board for night work in one city, where every job is drawn as a strip of tape against the same night: read straight down to compare hours, pay counted the same way and place, with the last tram and the sunrise as lines through the list. Two handles on that clock are the filter, near misses say by how much, the search lives in the address, a job opens beside the list with J and K to step, and an application keeps its draft through failure, sending and a job that closes." */

/**
 * JobBoardTemplate: the search and the open job live in the address after the #, so a search can be sent to someone and
 * Back works without a router. Filters replace the address, opening a job adds to it. Hours are minutes on one axis that
 * runs past midnight; the list, the filter handles and the job page all measure on it.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { Input } from "@/components/ui/some-uiux/input";
import { KeyboardShortcuts } from "@/components/ui/some-uiux/keyboard-shortcuts/keyboard-shortcuts";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { NIGHTWORK, type Board, type Job } from "./job-board-data";
import { EMPTY, NOTHING, axisOf, clock, fromAddress, hoursOf, money, onAxis, parseKept, payOf, readKept, share, sift, subscribeKept, toAddress, writeKept, type Application, type Kept, type Search } from "./job-board-utils";
import { Flag, JobPanel, type JobPanelProps } from "./job-panel";
import { NightBar, WeekBoxes } from "./night-bar";

/** Reject `onSend` with this when the job closed meanwhile: the panel turns into the closed state and keeps the draft. */
export class JobClosedError extends Error {
  constructor(
    readonly on: string,
    readonly why: string,
  ) {
    super(why);
    this.name = "JobClosedError";
  }
}

export interface JobBoardTemplateProps {
  /** The board: its city, its clock, its trades and its jobs. Default: a made-up board for night work. */
  board?: Board;
  /** The search a visitor starts from when the address has none. */
  defaultSearch?: Partial<Search>;
  /** Jobs saved on a first visit. */
  defaultSaved?: string[];
  /** Sends an application and returns its reference. Reject with an Error to keep the form, or with JobClosedError. */
  onSend?: (job: Job, application: Application, cv: File | null) => Promise<string>;
  onWithdraw?: (job: Job) => Promise<void>;
  /** localStorage key for saved jobs, drafts and sent applications. Null keeps them in memory only. */
  storageKey?: string | null;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Wet concrete by day, asphalt by night, and one colour: the orange of the vest and of the street lamps. */
const LIGHT: PaletteVars = {
  "--background": "#eceeed",
  "--foreground": "#16130f",
  "--card": "#fafbfa",
  "--card-foreground": "#16130f",
  "--popover": "#fafbfa",
  "--popover-foreground": "#16130f",
  "--muted": "#dcdfdd",
  "--muted-foreground": "#4d4b47",
  "--border": "rgb(22 19 15 / 0.2)",
  "--input": "rgb(22 19 15 / 0.34)",
  "--secondary": "#dcdfdd",
  "--secondary-foreground": "#16130f",
  "--accent": "#dcdfdd",
  "--accent-foreground": "#16130f",
  "--primary": "#16130f",
  "--primary-foreground": "#fafbfa",
  "--destructive": "#b3261e",
  "--ring": "#16130f",
  "--tape": "var(--tape-day)",
  "--tape-ink": "var(--tape-day-ink)",
  "--tape-edge": "#16130f",
  "--tape-line": "#16130f",
  "--vest": "var(--tape-day)",
  "--vest-ink": "var(--tape-day-ink)",
  "--reflect-a": "#e6ebec",
  "--reflect-b": "#cbd3d6",
};
const DARK: PaletteVars = {
  "--background": "#111314",
  "--foreground": "#f1eee9",
  "--card": "#191c1d",
  "--card-foreground": "#f1eee9",
  "--popover": "#1f2324",
  "--popover-foreground": "#f1eee9",
  "--muted": "#272b2c",
  "--muted-foreground": "#aeaaa4",
  "--border": "rgb(241 238 233 / 0.17)",
  "--input": "rgb(241 238 233 / 0.28)",
  "--secondary": "#272b2c",
  "--secondary-foreground": "#f1eee9",
  "--accent": "#272b2c",
  "--accent-foreground": "#f1eee9",
  "--primary": "var(--tape-night)",
  "--primary-foreground": "var(--tape-night-ink)",
  "--destructive": "#ff9b8f",
  "--ring": "var(--tape-night)",
  "--tape": "var(--tape-night)",
  "--tape-ink": "var(--tape-night-ink)",
  "--tape-edge": "transparent",
  "--tape-line": "var(--tape-night)",
  "--vest": "#1a1d1e",
  "--vest-ink": "#f1eee9",
  "--reflect-a": "#f2f6f7",
  "--reflect-b": "#c9d2d5",
};
const CSS = `${paletteCss("nightwork", LIGHT, DARK)}
[data-su-vest]{--background:var(--vest);--foreground:var(--vest-ink);--card:color-mix(in oklab,var(--vest) 60%,#fff);--muted:color-mix(in oklab,var(--vest) 86%,#000);--muted-foreground:color-mix(in oklab,var(--vest-ink) 82%,var(--vest));--border:color-mix(in srgb,var(--vest-ink) 34%,transparent);--input:color-mix(in srgb,var(--vest-ink) 46%,transparent);--primary:var(--vest-ink);--primary-foreground:var(--vest);--su-accent:var(--vest-ink);--su-accent-foreground:var(--vest);--ring:var(--vest-ink);background:var(--vest);color:var(--vest-ink)}
:where(.dark) [data-su-vest],[data-theme="dark"] [data-su-vest]{--card:#24282a;--muted:#2b3032}
[data-theme="light"] [data-su-vest]{--card:color-mix(in oklab,var(--vest) 60%,#fff);--muted:color-mix(in oklab,var(--vest) 86%,#000)}
[data-su-reflect]{--foreground:#16130f;--muted-foreground:#33383a;--border:rgb(22 19 15/.4);--primary:#16130f;--ring:#16130f;--card:#fff;--muted:#a3adb1;color:#16130f;background-color:var(--reflect-b);background-image:radial-gradient(circle at 50% 50%,var(--reflect-a) 34%,transparent 36%),radial-gradient(circle at 50% 50%,var(--reflect-a) 34%,transparent 36%),linear-gradient(var(--reflect-a),var(--reflect-b));background-size:8px 8px,8px 8px,100% 100%;background-position:0 0,4px 4px,0 0}
[data-su-reflect] [role=slider]{border-radius:3px;background:#16130f;box-shadow:0 0 0 2px var(--reflect-a);border-color:#16130f}
[data-su-extra]{background:repeating-linear-gradient(115deg,transparent 0 5px,color-mix(in srgb,var(--tape-ink) 24%,transparent) 5px 8px)}
[data-su-out]{background:repeating-linear-gradient(115deg,color-mix(in srgb,var(--foreground) 9%,transparent) 0 2px,transparent 2px 6px)}`;

/** Road signs and number plates are set in DIN, and most systems carry a cut of it. */
const DISPLAY = "[font-family:'DIN_Alternate',Bahnschrift,'DIN_Condensed','Roboto_Condensed','Arial_Narrow',sans-serif-condensed,ui-sans-serif,system-ui,sans-serif] font-bold tracking-[-0.01em]";

const demoSend = async (j: Job) => {
  await new Promise((done) => setTimeout(done, 1200));
  return `NW-${j.id.slice(0, 2).toUpperCase()}${String(j.id.length * 137).padStart(4, "0")}`;
};
const demoWithdraw = async () => {
  await new Promise((done) => setTimeout(done, 700));
};

const ADDRESS = "su-nightwork-address";
const subscribeAddress = (cb: () => void) => {
  addEventListener("hashchange", cb);
  addEventListener(ADDRESS, cb);
  return () => {
    removeEventListener("hashchange", cb);
    removeEventListener(ADDRESS, cb);
  };
};
const readAddress = () => location.hash;
const NARROW = "(max-width: 71.99rem)";
const subscribeNarrow = (cb: () => void) => {
  const mq = matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const jobsWord = (n: number) => `${n} ${n === 1 ? "job" : "jobs"}`;

export function JobBoardTemplate({ board: b = NIGHTWORK, defaultSearch, defaultSaved, onSend = demoSend, onWithdraw = demoWithdraw, storageKey, theme = "auto", className }: JobBoardTemplateProps) {
  const axis = useMemo(() => axisOf(b), [b]);

  /* The address. Typing and dragging show at once and reach the address a moment later. */
  const address = useSyncExternalStore(subscribeAddress, readAddress, () => "");
  const parsed = useMemo(() => {
    const p = fromAddress(address, b);
    return address === "" && defaultSearch ? { ...p, search: { ...EMPTY, ...defaultSearch } } : p;
  }, [address, b, defaultSearch]);
  const [live, setLive] = useState<Search | null>(null);
  const timer = useRef(0);
  const search = live ?? parsed.search;
  const openId = parsed.job;
  // "#?" is an empty search on purpose; no # at all is a first visit.
  const hrefFor = (s: Search, job: string | null) => `#${toAddress(s, job) || "?"}`;
  const patch = (p: Partial<Search>) => {
    const next = { ...search, ...p };
    setLive(next);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      history.replaceState(history.state, "", hrefFor(next, openId));
      dispatchEvent(new Event(ADDRESS));
      setLive(null);
    }, 180);
  };
  /** Opening and closing add to the history; stepping from job to job does not, so Back leaves the job in one press. */
  const visit = useCallback(
    (job: string | null, how: "push" | "replace" = "push") => {
      clearTimeout(timer.current);
      const at = (s: Search, j: string | null) => `#${toAddress(s, j) || "?"}`;
      // A filter that has not reached the address yet belongs to the entry we are leaving.
      if (how === "push" && live) history.replaceState(history.state, "", at(live, openId));
      if (how === "push") location.hash = at(search, job);
      else {
        history.replaceState(history.state, "", at(search, job));
        dispatchEvent(new Event(ADDRESS));
      }
      setLive(null);
    },
    [search, live, openId],
  );
  useEffect(() => () => clearTimeout(timer.current), []);

  /* What is kept. */
  const key = storageKey ?? `su-nightwork:${b.name}`;
  const stored = storageKey !== null;
  const raw = useSyncExternalStore(subscribeKept, () => readKept(key, stored), () => null);
  const kept = useMemo<Kept>(() => parseKept(raw, defaultSaved ? { ...NOTHING, saved: defaultSaved } : NOTHING, b.jobs), [raw, defaultSaved, b.jobs]);
  // Read fresh when writing: a draft lands after a pause, and something else may have been kept meanwhile.
  const keep = (change: (k: Kept) => Kept) => writeKept(key, stored, change(parseKept(readKept(key, stored), kept, b.jobs)));
  const without = <T,>(o: Record<string, T>, id: string) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== id));

  /* Jobs that closed while the page was open count as closed everywhere. */
  const [closedNow, setClosedNow] = useState<Record<string, NonNullable<Job["closed"]>>>({});
  const board = useMemo<Board>(() => ({ ...b, jobs: b.jobs.map((j) => (closedNow[j.id] ? { ...j, closed: closedNow[j.id] } : j)) }), [b, closedNow]);
  const { fit, near } = useMemo(() => sift(board, search), [board, search]);
  const byId = (id: string) => board.jobs.find((j) => j.id === id);
  const shown = useMemo(() => {
    const some = (ids: string[]) => ids.flatMap((id) => board.jobs.find((j) => j.id === id) ?? []);
    return search.view === "saved" ? some(kept.saved) : search.view === "sent" ? some(Object.keys(kept.sent)) : fit;
  }, [search.view, kept, fit, board]);
  const nearShown = search.view === "open" ? near : [];
  const order = useMemo(() => [...shown, ...(search.view === "open" ? near.map((n) => n.job) : [])], [shown, near, search.view]);
  const open = openId ? (byId(openId) ?? null) : null;
  const at = open ? order.findIndex((j) => j.id === open.id) : -1;
  const openCount = fit.filter((j) => !j.closed).length;

  const [said, setSaid] = useState("");
  const toggleSave = (j: Job) => {
    const on = kept.saved.includes(j.id);
    keep((k) => ({ ...k, saved: on ? k.saved.filter((i) => i !== j.id) : [...k.saved, j.id] }));
    setSaid(`${j.title} ${on ? "taken off your list" : "saved"}.`);
  };

  /* The job page. */
  const narrow = useSyncExternalStore(subscribeNarrow, () => matchMedia(NARROW).matches, () => false);
  const [mode, setMode] = useState<{ id: string; mode: "read" | "apply" }>({ id: "", mode: "read" });
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLHeadingElement>(null);
  /** For buttons that go away once pressed: the count of what is left takes the focus. */
  const toResults = () => requestAnimationFrame(() => results.current?.focus({ preventScroll: true }));
  const aside = useRef<HTMLElement>(null);
  const land = () => requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  const last = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const was = last.current;
    last.current = openId;
    if (was === openId) return;
    const row = list.current?.querySelector<HTMLElement>(`[data-job="${openId ?? was}"]`);
    // Beside the list, the page moves so the job stands in the window whole, its Apply button included.
    if (openId && !narrow) {
      const y = aside.current?.getBoundingClientRect().top ?? 0;
      if (y) scrollBy({ top: y, behavior: "instant" });
      row?.closest("li")?.scrollIntoView({ block: "nearest" });
    }
    // First paint: nothing was asked for yet, so the focus stays where it is.
    if (was === undefined) return;
    if (openId) {
      heading.current?.closest("[data-su-scroll]")?.scrollTo({ top: 0 });
      heading.current?.focus({ preventScroll: true });
    } else (row ?? results.current)?.focus({ preventScroll: narrow });
  }, [openId, narrow]);

  const step = useCallback(
    (by: 1 | -1) => {
      const to = at < 0 ? order[0] : order[at + by];
      if (to) visit(to.id, at < 0 ? "push" : "replace");
    },
    [at, order, visit],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable], [role=slider], [role=listbox], [role=radiogroup], [role=alertdialog]")) return;
      // Another dialog (the key list, a menu) has the keys while it is open.
      const top = [...document.querySelectorAll("dialog[open]")].pop();
      if (top && !top.querySelector("[data-su-scroll]")) return;
      const k = e.key.toLowerCase();
      if (k === "j" || k === "k") step(k === "j" ? 1 : -1);
      else if (k === "s" && open) toggleSave(open);
      else if (k === "a" && open && !open.closed && !kept.sent[open.id]) {
        setMode({ id: open.id, mode: "apply" });
        land();
      } else if (e.key === "Escape" && open && !narrow) visit(null);
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const follow = (e: MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    visit(id);
  };

  /* An application on its way outlives the form it came from. */
  const [sending, setSending] = useState<string[]>([]);
  const [failures, setFailures] = useState<Record<string, string>>({});
  const send = async (j: Job, a: Application, cv: File | null) => {
    setSending((s) => [...s, j.id]);
    setFailures((f) => without(f, j.id));
    try {
      const reference = await onSend(j, a, cv);
      keep((k) => ({ ...k, drafts: without(k.drafts, j.id), sent: { ...k.sent, [j.id]: { reference, name: a.name, email: a.email } } }));
      setSaid(`Your application for ${j.title} is sent.`);
    } catch (err) {
      if (!(err instanceof JobClosedError)) {
        setFailures((f) => ({ ...f, [j.id]: err instanceof Error && err.message ? err.message : "It did not go through. Nothing is lost: your draft is kept here." }));
        return;
      }
      setClosedNow((c) => ({ ...c, [j.id]: { on: err.on, why: err.why } }));
    } finally {
      setSending((s) => s.filter((id) => id !== j.id));
    }
    setMode((m) => (m.id === j.id ? { id: j.id, mode: "read" } : m));
    // Someone who has moved on to another job stays there.
    if (last.current !== j.id) return;
    heading.current?.closest("[data-su-scroll]")?.scrollTo({ top: 0 });
    land();
  };

  const panel: JobPanelProps | null = open && {
    board,
    job: open,
    axis,
    position: at >= 0 ? `${at + 1} of ${order.length}` : null,
    onPrevious: at > 0 ? () => step(-1) : null,
    onNext: at >= 0 && at < order.length - 1 ? () => step(1) : null,
    onClose: () => visit(null),
    saved: kept.saved.includes(open.id),
    onSave: () => toggleSave(open),
    mode: mode.id === open.id ? mode.mode : "read",
    onMode: (m) => {
      setMode({ id: open.id, mode: m });
      heading.current?.closest("[data-su-scroll]")?.scrollTo({ top: 0 });
      land();
    },
    draft: kept.drafts[open.id],
    onDraft: (a) => keep((k) => ({ ...k, drafts: { ...k.drafts, [open.id]: a } })),
    onDiscard: () => {
      keep((k) => ({ ...k, drafts: without(k.drafts, open.id) }));
      setMode({ id: open.id, mode: "read" });
      land();
    },
    sent: kept.sent[open.id],
    onSend: (a, cv) => void send(open, a, cv),
    sending: sending.includes(open.id),
    failure: failures[open.id] ?? null,
    onWithdraw: async () => {
      await onWithdraw(open);
      // Let the button show its check before the state it lives in goes.
      setTimeout(() => {
        keep((k) => ({ ...k, sent: without(k.sent, open.id) }));
        if (last.current === open.id) land();
      }, 600);
    },
    alike: board.jobs
      .filter((j) => j.id !== open.id && !j.closed && !kept.sent[j.id])
      .map((j) => ({ j, far: Math.abs(hoursOf(j, axis)[0] - hoursOf(open, axis)[0]) + Math.abs(hoursOf(j, axis)[1] - hoursOf(open, axis)[1]) + (j.trade === open.trade ? 0 : 150) }))
      .sort((x, y) => x.far - y.far)
      .slice(0, 3)
      .map((x) => x.j),
    hrefOf: (id) => hrefFor(search, id),
    headingRef: heading,
    display: DISPLAY,
  };

  /* Ways out of an empty search: each filter that is on, and what the board shows without it. */
  const count = (s: Search) => sift(board, s).fit.filter((j) => !j.closed).length;
  const best = Math.max(0, ...b.jobs.map((j) => payOf(j, axis).hour));
  const cents = (new Intl.NumberFormat(b.locale, { style: "currency", currency: b.currency }).resolvedOptions().maximumFractionDigits ?? 0) > 0;
  const payStep = cents ? 0.5 : 10 ** Math.max(0, Math.floor(Math.log10(best || 1)) - 1);
  const none = search.view === "open" ? openCount === 0 : shown.length === 0;
  const typed = search.q.trim();
  const filters: { label: string; without: Search }[] = [
    ...(typed ? [{ label: `“${typed.length > 28 ? `${typed.slice(0, 27)}…` : typed}”`, without: { ...search, q: "" } }] : []),
    ...(search.trades.length ? [{ label: search.trades.map((t) => b.trades.find((x) => x.id === t)?.label).join(", "), without: { ...search, trades: [] } }] : []),
    ...(search.area ? [{ label: `${b.areas.find((x) => x.id === search.area)?.label}`, without: { ...search, area: "" } }] : []),
    ...(search.from !== null || search.until !== null ? [{ label: "your hours", without: { ...search, from: null, until: null } }] : []),
    ...(search.pay ? [{ label: `${money(search.pay, b)} an hour`, without: { ...search, pay: 0 } }] : []),
    ...(search.taught ? [{ label: "only jobs they teach", without: { ...search, taught: false } }] : []),
  ];
  const ways = filters.map((f) => ({ ...f, n: count(f.without) })).filter((f) => f.n > 0);

  const wrap = "mx-auto max-w-[92rem] px-4 @min-[40rem]/jb:px-8";
  const link = cn("rounded-[2px] py-1 underline-offset-[5px] hover:underline", focusRing);
  /* One grid for the clock and for every row, so the bars stand under the hours. */
  const cols = "@min-[58rem]/jl:grid @min-[58rem]/jl:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_9rem_7rem_2.75rem] @min-[58rem]/jl:items-center @min-[58rem]/jl:gap-x-6";
  const hourTicks = Array.from({ length: Math.floor((axis.to - axis.from) / 60) + 1 }, (_, i) => axis.from + i * 60);
  const anyHours = search.from === null && search.until === null;

  const row = (j: Job, why?: string) => {
    const pay = payOf(j, axis);
    const sent = kept.sent[j.id];
    const draft = kept.drafts[j.id];
    const area = b.areas.find((x) => x.id === j.area)?.label;
    const tag = j.closed ? j.closed.on : sent ? "Sent" : draft ? "Draft" : j.isNew ? "New" : null;
    const on = open?.id === j.id;
    return (
      <li key={j.id} className={cn("relative scroll-my-40 border-b border-border", on ? "bg-card shadow-[inset_6px_0_0_var(--tape-line)]" : "hover:bg-card/70")}>
        <div className={cn("px-4 py-3.5 @min-[40rem]/jb:px-8 @min-[58rem]/jl:py-2.5", cols)}>
          <div className="flex items-start justify-between gap-4 @min-[58rem]/jl:block">
            <div className="min-w-0">
              <h3 className="text-[17px] leading-6 font-semibold">
                <a
                  href={hrefFor(search, j.id)}
                  data-job={j.id}
                  aria-current={on || undefined}
                  onClick={(e) => follow(e, j.id)}
                  className="outline-none before:absolute before:inset-0 focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-ring focus-visible:before:outline-solid hover:underline hover:underline-offset-4"
                >
                  {j.title}
                </a>
                {tag && <span className={cn("ml-2 inline-block rounded-[2px] px-1.5 align-[1px] text-[12px] leading-[1.125rem] font-semibold whitespace-nowrap", j.closed ? "bg-muted text-foreground" : sent || draft ? "bg-foreground text-background" : "bg-(--tape) text-(--tape-ink)")}>{tag}</span>}
              </h3>
              <p className="text-[15px] leading-6 text-muted-foreground">
                {j.employer}, <span className="font-medium text-foreground">{area}</span>
              </p>
              {why && <p className="text-[14px] leading-6 font-semibold">{why}</p>}
            </div>
            <p className="flex-none text-right @min-[58rem]/jl:hidden">
              <span className={cn(DISPLAY, "block text-[24px] leading-6 tabular-nums")}>{money(pay.hour, b)}</span>
              <span className="text-[13px] text-muted-foreground">an hour</span>
            </p>
          </div>
          <div className="@max-[58rem]/jl:mt-2.5">
            <span className="sr-only">
              {j.start} to {j.end}
            </span>
            <NightBar board={b} job={j} axis={axis} from={search.from} until={search.until} />
          </div>
          <div className="flex items-center justify-between gap-4 @max-[58rem]/jl:mt-2 @max-[58rem]/jl:pr-12 @min-[58rem]/jl:block">
            <WeekBoxes job={j} />
            <span className="text-[14px] whitespace-nowrap text-muted-foreground tabular-nums @min-[58rem]/jl:hidden">{money(pay.week, b, 0)} a week</span>
          </div>
          <p className="hidden text-right @min-[58rem]/jl:block">
            <span className={cn(DISPLAY, "block text-[24px] leading-6 tabular-nums")}>{money(pay.hour, b)}</span>
            <span className="text-[13px] leading-5 text-muted-foreground tabular-nums">{money(pay.week, b, 0)} a week</span>
          </p>
          <Button variant="ghost" aria-pressed={kept.saved.includes(j.id)} aria-label={`${kept.saved.includes(j.id) ? "Saved" : "Save"} ${j.title}`} icon={<Flag filled={kept.saved.includes(j.id)} />} onClick={() => {
              toggleSave(j);
              // In the saved view the row goes with it.
              if (search.view === "saved") toResults();
            }} className="relative @max-[58rem]/jl:absolute @max-[58rem]/jl:right-2 @max-[58rem]/jl:bottom-2 @min-[40rem]/jb:@max-[58rem]/jl:right-6" />
        </div>
      </li>
    );
  };

  return (
    <div
      data-palette="nightwork"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/jb min-h-dvh bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--tape-day": b.tape.day[0], "--tape-day-ink": b.tape.day[1], "--tape-night": b.tape.night[0], "--tape-night-ink": b.tape.night[1], "--su-accent": "var(--primary)", "--su-accent-foreground": "var(--primary-foreground)" } as CSSProperties}
    >
      <style href="su-job-board" precedence="default">
        {CSS}
      </style>
      <p role="status" className="sr-only">
        {said}
      </p>

      <header data-su-vest="">
        <div className={cn(wrap, "flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4 text-[16px]")}>
          <p>
            <a href="#?" className={cn(DISPLAY, "rounded-[2px] text-[24px]", focusRing)}>
              {b.name}
            </a>{" "}
            <span className="ml-1 text-muted-foreground">{b.city}</span>
          </p>
          <nav aria-label="Main">
            <ul className="flex gap-x-6">
              <li>
                <a href="#about" className={link} onClick={(e) => {
                  // The address belongs to the search, so this one only scrolls.
                  e.preventDefault();
                  document.getElementById("about")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
                }}>
                  How we count
                </a>
              </li>
              <li>
                <a href={b.contact.href} className={link}>
                  {b.contact.label}
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <div className={cn(wrap, "grid items-end gap-x-16 gap-y-6 pt-4 pb-8 @min-[64rem]/jb:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @min-[64rem]/jb:pt-8")}>
          <div>
            <h1 className={cn(DISPLAY, "text-[44px] leading-[0.95] text-balance @min-[40rem]/jb:text-[72px] @min-[80rem]/jb:text-[88px] dark:text-(--tape)")}>{b.headline}</h1>
            <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-pretty">{b.lead}</p>
          </div>
          <form role="search" aria-label="Jobs" onSubmit={(e) => e.preventDefault()} className="grid gap-4">
            <Input
              size="lg"
              type="search"
              aria-label="Job, employer or place"
              placeholder="Job, employer or place"
              value={search.q}
              onChange={(e) => patch({ q: e.target.value })}
              prefix={
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" className="size-4">
                  <circle cx="7" cy="7" r="4.2" />
                  <path d="m10.3 10.3 3.2 3.2" />
                </svg>
              }
            />
            <ChipGroup label="Kind of work" options={b.trades.map((t) => ({ value: t.id, label: `${t.label} (${count({ ...search, trades: [t.id] })})` }))} value={search.trades} onValueChange={(trades) => patch({ trades })} />
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3 text-[14px]">
              <label className="grid gap-1.5">
                <span className="font-medium">Where</span>
                <Select value={search.area} onChange={(e) => patch({ area: e.target.value })} options={[{ value: "", label: `Anywhere in ${b.city}` }, ...b.areas.map((x) => ({ value: x.id, label: `${x.label} (${count({ ...search, area: x.id })})` }))]} className="w-52" />
              </label>
              <label className="grid gap-1.5">
                <span className="font-medium">At least, an hour</span>
                <NumberField value={search.pay || null} min={0} max={Math.ceil((best * 1.5) / payStep) * payStep} step={payStep} placeholder="Any" formatOptions={{ style: "currency", currency: b.currency }} locale={b.locale} onValueChange={(n) => patch({ pay: n ?? 0 })} className="w-36" />
              </label>
              <Switch label="They teach you" checked={search.taught} onCheckedChange={(taught) => patch({ taught })} className="min-h-8" />
            </div>
          </form>
        </div>
      </header>

      <main className={cn("mx-auto max-w-[92rem]", !narrow && open && "grid grid-cols-[minmax(0,1fr)_minmax(27rem,34rem)] items-start")}>
        <div ref={list} className="@container/jl min-w-0">
          {/* The reflective strip: the night itself, with the two handles of the hours filter on it. */}
          <div data-su-reflect="" className="sticky top-0 z-10 overflow-x-clip">
            <div className={cn("px-4 py-2.5 @min-[40rem]/jb:px-8", cols)}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[15px] leading-5 @min-[58rem]/jl:block">
                <p>
                  {b.ends.from} <span className="font-semibold tabular-nums">{search.from === null ? "any time" : clock(search.from)}</span>
                </p>
                <p>
                  {b.ends.until} <span className="font-semibold tabular-nums">{search.until === null ? "any time" : clock(search.until)}</span>
                </p>
              </div>
              <div className="relative pt-9 pb-5 @max-[58rem]/jl:mt-1">
                <div aria-hidden="true" className="absolute inset-0 text-[12px] leading-4 font-semibold tabular-nums">
                  {b.marks.map((m, i) => (
                    <span key={m.label} className={cn("absolute w-px", i % 2 ? "top-4 bottom-4" : "top-0 bottom-4")} style={{ left: `${share(onAxis(m.at, axis), axis) * 100}%` }}>
                      <span className="absolute inset-y-0 left-0 w-px bg-foreground/60" />
                      <span className={cn("absolute whitespace-nowrap", share(onAxis(m.at, axis), axis) > 0.72 ? "left-1.5 @max-[58rem]/jl:right-1.5 @max-[58rem]/jl:left-auto" : "left-1.5")}>
                        {m.label} <span className="font-normal @max-[30rem]/jl:hidden @min-[58rem]/jl:@max-[88rem]/jl:hidden">{m.at}</span>
                      </span>
                    </span>
                  ))}
                  {hourTicks.map((m, i) => (
                    <span key={m} className={cn("absolute bottom-0 -translate-x-1/2 font-normal", i === 0 && "translate-x-0", i === hourTicks.length - 1 && "-translate-x-full", i % 2 && "hidden @min-[80rem]/jl:block", i % 4 === 2 && "@max-[26rem]/jl:hidden")} style={{ left: `${share(m, axis) * 100}%` }}>
                      {clock(m).slice(0, 2)}
                    </span>
                  ))}
                </div>
                {/* The slider pads its track by half a handle; pulled out by as much, its ends are the ends of the clock. */}
                <div className="relative -mx-[9px]">
                  <Slider
                    aria-label="Hours you can work"
                    min={axis.from}
                    max={axis.to}
                    step={30}
                    largeStep={120}
                    value={[search.from ?? axis.from, search.until ?? axis.to] as [number, number]}
                    onValueChange={([from, until]) => {
                      // The handle that moves stops an hour short of the other one, which stays where it is.
                      const [f, u] = [search.from ?? axis.from, search.until ?? axis.to];
                      const next = from !== f ? [Math.min(from, u - 60), u] : [f, Math.max(until, f + 60)];
                      patch({ from: next[0]! <= axis.from ? null : next[0]!, until: next[1]! >= axis.to ? null : next[1]! });
                    }}
                    formatValue={(m) => (m <= axis.from || m >= axis.to ? "any time" : clock(m))}
                    thumbLabels={[b.ends.from, b.ends.until]}
                  />
                </div>
              </div>
              <p className="hidden text-[13px] leading-[1.3] @min-[58rem]/jl:block">{b.shift[1].charAt(0).toUpperCase() + b.shift[1].slice(1)}</p>
              <p className="hidden text-right text-[13px] leading-[1.3] @min-[58rem]/jl:block">An hour, all counted</p>
              <Button variant="ghost" size="sm" disabled={anyHours} aria-label="Any hours" onClick={() => {
                patch({ from: null, until: null });
                toResults();
              }} className={cn("@max-[58rem]/jl:hidden", anyHours && "invisible")} icon={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-4 py-4 @min-[40rem]/jb:px-8">
            <div>
              <h2 ref={results} tabIndex={-1} className={cn(DISPLAY, "rounded-[2px] text-[26px] leading-7 outline-none")} aria-live="polite">
                {search.view === "saved" ? `${jobsWord(shown.length)} saved` : search.view === "sent" ? `${jobsWord(shown.length)} applied for` : `${jobsWord(openCount)} ${filters.length ? (openCount === 1 ? "fits" : "fit") : "open"}`}
              </h2>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-4 text-[14px] text-muted-foreground">
                <span>
                <span className="mr-1.5 inline-block h-3 w-6 bg-(--tape) align-[-1px] outline outline-(--tape-edge)">
                  <span data-su-extra="" className="block size-full" />
                </span>
                Striped hours pay extra.
                </span>
                {search.view === "open" && filters.length > 0 && shown.length > 0 && (
                  <button type="button" onClick={() => {
                    patch({ ...EMPTY, sort: search.sort });
                    toResults();
                  }} className={cn("rounded-[2px] py-0.5 font-medium text-foreground underline underline-offset-4", focusRing)}>
                    Clear the search
                  </button>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SegmentedControl
                aria-label="Which jobs"
                value={search.view}
                onValueChange={(v) => patch({ view: v as Search["view"] })}
                options={[
                  { value: "open", label: "Board" },
                  { value: "saved", label: `Saved ${kept.saved.length}` },
                  { value: "sent", label: `Sent ${Object.keys(kept.sent).length}` },
                ]}
              />
              {search.view === "open" && (
                <Select
                  aria-label="Order"
                  value={search.sort}
                  onChange={(e) => patch({ sort: e.target.value as Search["sort"] })}
                  options={[
                    { value: "start", label: "Earliest start" },
                    { value: "pay", label: "Best paid" },
                    { value: "new", label: "Newest" },
                  ]}
                  className="w-36"
                />
              )}
              <CopyButton value={() => `${location.href.split("#")[0]}${hrefFor(search, null)}`} label="Copy this search" />
            </div>
          </div>

          {parsed.gone && !live && (
            <p role="status" className="border-b border-border bg-card px-4 py-3 text-[15px] @min-[40rem]/jb:px-8">
              That link was to a job that is no longer on the board. The rest of the search still stands.
            </p>
          )}
          {none && (
            <div className="border-b border-border px-4 py-8 @min-[40rem]/jb:px-8">
              {search.view === "saved" ? (
                <p className="max-w-[54ch] text-[16px] leading-relaxed">Nothing saved yet. The flag at the end of a row, or the S key, keeps a job here on this device.</p>
              ) : search.view === "sent" ? (
                <p className="max-w-[54ch] text-[16px] leading-relaxed">You have not applied for anything yet. What you send, and its reference, will be here.</p>
              ) : (
                <>
                  <p className="text-[17px] font-semibold">Nothing on the board fits all of that{nearShown.length ? ", but look below." : "."}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {ways.map((w) => (
                      <Button key={w.label} variant="secondary" onClick={() => {
                        patch(w.without);
                        toResults();
                      }}>
                        Without {w.label}: {jobsWord(w.n)}
                      </Button>
                    ))}
                    <Button variant={ways.length ? "ghost" : "secondary"} onClick={() => {
                      patch({ ...EMPTY, sort: search.sort });
                      toResults();
                    }}>
                      Clear everything
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
          <ul aria-label="Jobs">{shown.map((j) => row(j))}</ul>

          {nearShown.length > 0 && (
            <section aria-labelledby="near-title">
              <h2 id="near-title" className={cn(DISPLAY, "border-b border-border px-4 pt-10 pb-3 text-[22px] @min-[40rem]/jb:px-8")}>
                Just missed
              </h2>
              <ul aria-label="Jobs that nearly fit">{nearShown.map((n) => row(n.job, n.why))}</ul>
            </section>
          )}
          <p className="hidden px-4 py-6 text-[14px] text-muted-foreground @min-[40rem]/jb:px-8 pointer-fine:block">
            Press J and K to walk through the jobs, or{" "}
            <kbd className="rounded-[3px] border border-border bg-card px-1.5 font-sans">?</kbd> for the other keys.
          </p>
        </div>

        {panel && !narrow && (
          <aside ref={aside} aria-label={panel.job.title} data-su-scroll="" className="@container/jp sticky top-0 h-dvh overflow-y-auto overscroll-contain border-x border-border bg-card">
            <JobPanel {...panel} />
          </aside>
        )}
      </main>
      {narrow && (
        <Sheet open={!!panel} onOpenChange={(o) => !o && visit(null)} side="right" bare label={open?.title ?? "Job"} className="w-full max-w-[40rem] border-0 bg-card text-foreground">
          <div data-su-scroll="" className="@container/jp h-full overflow-y-auto overscroll-contain">
            {panel && <JobPanel {...panel} />}
          </div>
        </Sheet>
      )}
      <KeyboardShortcuts
        filter={false}
        groups={[
          {
            title: "Jobs",
            shortcuts: [
              { keys: "j", description: "Next job" },
              { keys: "k", description: "Previous job" },
              { keys: "s", description: "Save or unsave the open job" },
              { keys: "a", description: "Apply for the open job" },
              { keys: "esc", description: "Close the job" },
            ],
          },
        ]}
      />

      <footer id="about" data-su-vest="" className="mt-16">
        <div className={cn(wrap, "py-14")}>
          <h2 className={cn(DISPLAY, "text-[34px] leading-none")}>How we count</h2>
          <div className="mt-6 grid gap-x-12 gap-y-8 @min-[48rem]/jb:grid-cols-3">
            {b.notes.map((n) => (
              <div key={n.title}>
                <h3 className="text-[17px] font-semibold">{n.title}</h3>
                <p className="mt-1.5 max-w-[52ch] text-[16px] leading-relaxed text-pretty">{n.text}</p>
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
