"use client";
/** @registry name="ai-search-bar" type="block" title="AI Search Bar" description="A search card that lists grouped results as you type and, on Tab, streams a short answer above them whose numbered citations point at the results below. Recent searches and suggested questions when empty, combobox keyboard navigation, matched words highlighted, ticket statuses, copy, retry and a fixed-size body." */

/*
 * AI Search Bar. The field is a combobox: focus never leaves it, and the arrow keys move an active option through
 * one flat list (the answer row, then every result in group order; with nothing typed, the history and the questions to
 * try). Every keystroke recomputes the results; while a promised list is pending the old rows stay up and a spinner
 * stands in for the magnifier. Asking streams the answer through a buffer drained every 34ms in 3 to 8 word chunks that fade in,
 * so a bursty source still reads evenly. Citations map [n] to the nth source id; the matching result gets a number
 * badge and lights while its citation is hovered or focused. The answer slot grows and shrinks with its text on a glide
 * spring inside a fixed-height body, so the card itself never resizes. The sample plays a short scripted search on
 * a clock that stops off screen and in hidden tabs, and ends for good when the reader touches the card.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CircleAlert, CircleCheck, CircleDashed, CircleDot, Clock3, CornerDownLeft, FileText, History, LoaderCircle, Package, RotateCcw, Search, Sparkles, Ticket, X } from "lucide-react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, createSpring } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import {
  DEMO_QUERY,
  SAMPLE_RECENT,
  SAMPLE_SUGGESTIONS,
  citedNumbers,
  demoAnswer,
  highlightParts,
  nextChunk,
  parseInline,
  plainAnswer,
  searchSamples,
  streamDemoAnswer,
  type AiSearchAnswerChunk,
  type AiSearchAnswerRequest,
  type AiSearchResult,
  type AiSearchStatus,
} from "./ai-search-bar-utils";

export type { AiSearchAnswerChunk, AiSearchAnswerRequest, AiSearchResult, AiSearchStatus } from "./ai-search-bar-utils";

export interface AiSearchGroup {
  id: string;
  label: string;
  /** Default 16px icon for results in this group. */
  icon?: ReactNode;
  /** Where the group comes from, shown at the right of its heading. */
  origin?: ReactNode;
}

export interface AiSearchBarProps {
  /** Results for a query, best first. While a returned promise is pending the old rows stay; stop when `signal` aborts. */
  search?: (query: string, signal: AbortSignal) => AiSearchResult[] | Promise<AiSearchResult[]>;
  /** The answer: an async iterable of { sources } then { text } pieces, or a promise of { sources, text }. Throw to show the error. Without it only the sample answers; your own search has no answer row. */
  answer?: (request: AiSearchAnswerRequest) => AsyncIterable<AiSearchAnswerChunk> | Promise<{ sources: string[]; text: string }>;
  groups?: AiSearchGroup[];
  /** History listed while nothing is typed; choosing an entry searches for it. Questions and opened results are added this session, up to three. */
  recent?: string[];
  /** Questions listed while nothing is typed; choosing one asks it straight away. */
  suggestions?: string[];
  model?: { name: string; mark?: ReactNode };
  placeholder?: string;
  /** Plays a scripted search while on screen until the reader touches the card. Default true for the sample. */
  autoPlay?: boolean;
  /** Opens a result (Enter or click). Without it the open is announced as simulated. */
  onSelect?: (result: AiSearchResult) => void;
  /** Called with the question just before an answer starts. */
  onAsk?: (query: string) => void;
  className?: string;
}

const DEFAULT_GROUPS: AiSearchGroup[] = [
  { id: "help", label: "Help center", icon: <FileText /> },
  { id: "shipments", label: "Shipments", icon: <Package /> },
  { id: "tickets", label: "Tickets", icon: <Ticket /> },
];

const STATUS: Record<AiSearchStatus, { label: string; icon: ReactNode; className: string }> = {
  open: { label: "Open", icon: <CircleDot />, className: "text-muted-foreground" },
  "in-progress": { label: "In progress", icon: <CircleDashed />, className: "text-indigo-600 dark:text-indigo-400" },
  waiting: { label: "Waiting", icon: <Clock3 />, className: "text-amber-700 dark:text-amber-400" },
  resolved: { label: "Resolved", icon: <CircleCheck />, className: "text-emerald-700 dark:text-emerald-400" },
};

const DEFAULT_MODEL: NonNullable<AiSearchBarProps["model"]> = { name: "Lumen 4 Pro" };

type Phase = "reading" | "writing" | "done" | "error";
interface Ask {
  id: number;
  query: string;
  phase: Phase;
  sources: string[];
  chunks: string[];
  error?: string;
  /** Started by the sample script: nothing is announced. */
  quiet?: boolean;
}

type Option =
  | { kind: "ask"; key: string; query: string }
  | { kind: "result"; key: string; result: AiSearchResult }
  | { kind: "recent"; key: string; text: string }
  | { kind: "suggestion"; key: string; text: string };

/** The scripted demo: what to do and how long to wait before doing it. */
type ScriptStep = { wait: number; until?: "answered"; run: "type" | "ask" | "clear" | "suggest" };
const SCRIPT: ScriptStep[] = [
  { wait: 900, run: "type" },
  { wait: 700, run: "ask" },
  { wait: 3800, until: "answered", run: "clear" },
  { wait: 1200, run: "suggest" },
  { wait: 4200, until: "answered", run: "clear" },
];
const TYPE_STEP = 75;

export function AiSearchBar(props: AiSearchBarProps) {
  // The sample search shows when no data is given: only it searches the sample rows and has a scripted answer.
  const data = orSample(props, { search: undefined, answer: undefined, recent: SAMPLE_RECENT, suggestions: SAMPLE_SUGGESTIONS });
  return <SearchBar key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function SearchBar({ data, sample }: { data: AiSearchBarProps; sample: boolean }) {
  const {
    search,
    answer,
    groups = DEFAULT_GROUPS,
    recent = NONE,
    suggestions = NONE,
    model = sample ? DEFAULT_MODEL : undefined,
    placeholder = sample ? "Search help, shipments and tickets" : "Search",
    autoPlay = sample,
    onSelect,
    onAsk,
    className,
  } = data;
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const simulated = !answer;
  const canAsk = sample || !!answer;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AiSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [active, setActive] = useState(0);
  const [lit, setLit] = useState<string | null>(null);
  const [live, setLive] = useState("");
  // Asked here, on top of the recent ones, which can come after mount.
  const [asked, setAsked] = useState<string[]>([]);
  const history = useMemo(() => (asked.length ? [...asked, ...recent.filter((x) => !asked.some((a) => a.toLowerCase() === x.toLowerCase()))].slice(0, 3) : recent), [asked, recent]);
  const [touched, setTouched] = useState(false);
  const searchCtl = useRef<AbortController | null>(null);
  // The newest search while its promise is pending, so an answer asked meanwhile waits for those rows.
  const pendingSearch = useRef<Promise<AiSearchResult[]> | null>(null);
  const nextAsk = useRef(1);

  const runSearch = (q: string) => {
    searchCtl.current?.abort();
    const ctl = new AbortController();
    searchCtl.current = ctl;
    if (!q.trim()) {
      pendingSearch.current = null;
      setResults([]);
      setLoading(false);
      return;
    }
    const out = search ? search(q, ctl.signal) : sample ? searchSamples(q) : [];
    if (Array.isArray(out)) {
      pendingSearch.current = null;
      setResults(out);
      setLoading(false);
      return;
    }
    setLoading(true);
    pendingSearch.current = out;
    out.then(
      (list) => {
        if (ctl.signal.aborted) return;
        if (pendingSearch.current === out) pendingSearch.current = null;
        setResults(list);
        setLoading(false);
      },
      () => {
        if (ctl.signal.aborted) return;
        setLoading(false);
      },
    );
  };

  const remember = (text: string) => setAsked((h) => [text, ...h.filter((x) => x.toLowerCase() !== text.toLowerCase())].slice(0, 3));

  const changeQuery = (q: string) => {
    setQuery(q);
    setAsk(null);
    setActive(0);
    setLit(null);
    runSearch(q);
  };

  const startAsk = (q: string, quiet = false) => {
    const text = q.trim();
    if (!text || !canAsk) return;
    onAsk?.(text);
    remember(text);
    setAsk({ id: nextAsk.current++, query: text, phase: "reading", sources: [], chunks: [], quiet });
    setActive(0);
    if (!quiet) setLive(`Asking: ${text}${/[.?!]$/.test(text) ? "" : "."}${simulated ? " Simulated, nothing was sent." : ""}`);
  };

  const closeAsk = (announce = true) => {
    setAsk(null);
    setLit(null);
    if (announce) setLive("Answer closed.");
  };

  /* ── The answer stream ── */

  const latest = useRef({ answer, results, simulated, reduced });
  useEffect(() => {
    latest.current = { answer, results, simulated, reduced };
  });
  const askId = ask?.id ?? 0;
  const askQuery = ask?.query ?? "";
  const askPhase = ask?.phase;
  const askQuiet = !!ask?.quiet;
  const retryable = askPhase === "error";
  useEffect(() => {
    if (askId <= 0 || retryable) return;
    const ctl = new AbortController();
    const { signal } = ctl;
    const call = latest.current.answer;
    const update = (fn: (a: Ask) => Ask) => setAsk((prev) => (prev && prev.id === askId ? fn(prev) : prev));
    let pending = "";
    let finished = false;
    let turn = 0;
    let shown = 0;
    let sources: string[] = [];
    const started = performance.now();
    const finish = () => {
      clearInterval(timer);
      update((a) => ({ ...a, phase: "done" }));
      const n = sources.length;
      if (!askQuiet) setLive(`Answer ready, based on ${n} ${n === 1 ? "source" : "sources"}.${latest.current.simulated ? " Simulated." : ""}`);
    };
    // One drain every 34ms; the reading label stays up for at least half a second.
    const tick = () => {
      if (performance.now() - started < 500 && !latest.current.reduced) return;
      if (latest.current.reduced && !finished) return;
      const n = latest.current.reduced ? pending.length : nextChunk(pending, turn, finished);
      if (n > 0) {
        const chunk = pending.slice(0, n);
        pending = pending.slice(n);
        turn++;
        shown++;
        update((a) => ({ ...a, phase: "writing", sources, chunks: [...a.chunks, chunk] }));
      }
      if (finished && !pending) finish();
    };
    const timer = setInterval(tick, 34);
    (async () => {
      // A search still in flight decides which rows the answer may cite.
      const inflight = pendingSearch.current;
      const onScreen = inflight ? await inflight.catch(() => latest.current.results) : latest.current.results;
      if (signal.aborted) return;
      const req = { query: askQuery, results: onScreen, signal };
      const out = call ? call(req) : streamDemoAnswer(req);
      if (typeof (out as AsyncIterable<AiSearchAnswerChunk>)[Symbol.asyncIterator] === "function") {
        for await (const piece of out as AsyncIterable<AiSearchAnswerChunk>) {
          if (signal.aborted) return;
          if ("sources" in piece) {
            sources = piece.sources;
            update((a) => ({ ...a, sources }));
          } else pending += piece.text;
        }
      } else {
        const whole = await (out as Promise<{ sources: string[]; text: string }>);
        sources = whole.sources;
        pending += whole.text;
      }
      if (signal.aborted) return;
      if (!pending.trim() && shown === 0) throw new Error("The answer came back empty.");
      finished = true;
    })().catch((err: unknown) => {
      if (signal.aborted) return;
      clearInterval(timer);
      const message = err instanceof Error && err.message ? err.message : "Something went wrong.";
      update((a) => ({ ...a, phase: "error", error: message }));
      setLive(`Couldn't answer. ${message}`);
    });
    return () => {
      ctl.abort();
      clearInterval(timer);
    };
  }, [askId, askQuery, retryable, askQuiet]);

  const retry = () => {
    if (!ask) return;
    setAsk({ ...ask, id: nextAsk.current++, phase: "reading", sources: [], chunks: [], error: undefined, quiet: false });
    // Retry disappears with the error row, so hand focus back to the field.
    input.current?.focus();
    setLive(`Asking again.${simulated ? " Simulated, nothing was sent." : ""}`);
  };

  // Clean up searches and the scripted clock on unmount.
  useEffect(() => () => searchCtl.current?.abort(), []);

  /* ── Reduced motion opens on the finished sample instead of playing it ── */

  const [primed, setPrimed] = useState(false);
  if (reduced && autoPlay && !touched && !primed && sample) {
    setPrimed(true);
    const list = searchSamples(DEMO_QUERY);
    const done = demoAnswer(DEMO_QUERY, list);
    setQuery(DEMO_QUERY);
    setResults(list);
    setAsk({ id: -1, query: DEMO_QUERY, phase: "done", sources: done.sources, chunks: [done.text] });
  }

  /* ── Scripted demo ── */

  const playing = autoPlay && !touched && !reduced && inView && visible;
  const script = useRef({ step: 0, elapsed: 0, typed: 0 });
  const actions = useRef({ changeQuery, startAsk, closeAsk, suggestions, answered: false });
  useEffect(() => {
    actions.current = { changeQuery, startAsk, closeAsk, suggestions, answered: askPhase === "done" || askPhase === "error" };
  });
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const s = script.current;
      const a = actions.current;
      const step = SCRIPT[s.step]!;
      // A step that waits for the answer starts its clock once the answer is in.
      if (step.until !== "answered" || a.answered) s.elapsed += dt;
      if (step.run === "type" && s.elapsed >= step.wait) {
        const want = Math.min(DEMO_QUERY.length, Math.floor((s.elapsed - step.wait) / TYPE_STEP) + 1);
        if (want !== s.typed) {
          s.typed = want;
          a.changeQuery(DEMO_QUERY.slice(0, want));
        }
        if (want === DEMO_QUERY.length) {
          s.step++;
          s.elapsed = 0;
          s.typed = 0;
        }
      } else if (step.run !== "type" && s.elapsed >= step.wait && (step.until !== "answered" || a.answered)) {
        if (step.run === "ask") a.startAsk(DEMO_QUERY, true);
        if (step.run === "clear") {
          a.closeAsk(false);
          a.changeQuery("");
        }
        if (step.run === "suggest" && a.suggestions[0]) {
          a.changeQuery(a.suggestions[0]);
          a.startAsk(a.suggestions[0], true);
        }
        s.step = (s.step + 1) % SCRIPT.length;
        s.elapsed = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const touch = () => {
    if (touched) return;
    setTouched(true);
  };

  /* ── Options ── */

  const grouped = useMemo(() => {
    const known = new Set(groups.map((g) => g.id));
    const list = [...groups, ...(results.some((r) => !known.has(r.group)) ? [{ id: "__other", label: "Other" } as AiSearchGroup] : [])];
    return list
      .map((g) => ({ group: g, items: results.filter((r) => (g.id === "__other" ? !known.has(r.group) : r.group === g.id)) }))
      .filter((g) => g.items.length > 0);
  }, [groups, results]);

  const hasQuery = query.trim().length > 0;
  const options: Option[] = hasQuery
    ? [...(ask || !canAsk ? [] : [{ kind: "ask" as const, key: "ask", query: query.trim() }]), ...grouped.flatMap((g) => g.items.map((r) => ({ kind: "result" as const, key: `r-${r.id}`, result: r })))]
    : [...history.map((text, i) => ({ kind: "recent" as const, key: `h-${i}`, text })), ...suggestions.slice(0, 3).map((text, i) => ({ kind: "suggestion" as const, key: `s-${i}`, text }))];
  const activeIndex = options.length ? Math.min(active, options.length - 1) : -1;
  const activeKey = activeIndex >= 0 ? options[activeIndex]!.key : null;
  const optionId = (key: string) => `${uid}-opt-${key}`;

  // Keep the active option in view when it moves by keyboard.
  const scrollActive = useRef(false);
  useLayoutEffect(() => {
    if (!scrollActive.current || !activeKey) return;
    scrollActive.current = false;
    document.getElementById(optionId(activeKey))?.scrollIntoView({ block: "nearest" });
  });

  const answerText = ask ? ask.chunks.join("") : "";
  const cited = useMemo(() => citedNumbers(answerText), [answerText]);
  const sourceNumber = (id: string) => {
    if (!ask) return 0;
    const n = ask.sources.indexOf(id) + 1;
    return n > 0 && cited.has(n) ? n : 0;
  };

  const choose = (o: Option) => {
    if (o.kind === "ask") startAsk(o.query);
    else if (o.kind === "recent") {
      changeQuery(o.text);
      setLive(`Searching for ${o.text}.`);
    } else if (o.kind === "suggestion") {
      changeQuery(o.text);
      startAsk(o.text);
    } else {
      remember(query.trim());
      if (onSelect) onSelect(o.result);
      else setLive(`Opened ${o.result.title}. Simulated, nothing was opened.`);
    }
  };

  const jumpTo = (id: string) => {
    const i = options.findIndex((o) => o.kind === "result" && o.result.id === id);
    if (i < 0) return;
    scrollActive.current = true;
    setActive(i);
    setLit(id);
    input.current?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!options.length) return;
      scrollActive.current = true;
      const d = e.key === "ArrowDown" ? 1 : -1;
      setActive((((activeIndex < 0 ? (d > 0 ? -1 : 0) : activeIndex) + d) % options.length + options.length) % options.length);
    } else if (e.key === "Enter") {
      if (activeIndex < 0) return;
      e.preventDefault();
      choose(options[activeIndex]!);
    } else if (e.key === "Tab" && !e.shiftKey && hasQuery && !ask && canAsk) {
      e.preventDefault();
      startAsk(query);
    } else if (e.key === "Escape") {
      if (ask) {
        e.preventDefault();
        closeAsk();
      } else if (query) {
        e.preventDefault();
        changeQuery("");
        setLive("Search cleared.");
      }
    }
  };

  // Escape from anywhere else in the card (a citation, copy) closes the answer and returns to the field.
  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape" || e.target === input.current) return;
    if (ask) {
      e.preventDefault();
      closeAsk();
      input.current?.focus();
    } else if (query) {
      e.preventDefault();
      changeQuery("");
      setLive("Search cleared.");
      input.current?.focus();
    }
  };

  /* ── Answer slot height ── */

  const slotOuter = useRef<HTMLDivElement>(null);
  const slotInner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const o = slotOuter.current;
    const i = slotInner.current;
    if (!o || !i || typeof ResizeObserver === "undefined") return;
    let width = -1;
    const spring = createSpring(i.offsetHeight, { onUpdate: (v) => (o.style.height = `${v}px`) });
    o.style.height = `${i.offsetHeight}px`;
    const ro = new ResizeObserver(() => {
      const h = i.offsetHeight;
      if (i.offsetWidth !== width) {
        width = i.offsetWidth;
        spring.jump(h);
        o.style.height = `${h}px`;
      } else spring.set(h);
    });
    ro.observe(i);
    return () => {
      ro.disconnect();
      spring.stop();
    };
  }, [hasQuery]);

  const resultsId = `${uid}-results`;
  const askListId = `${uid}-ask`;
  const emptyListId = `${uid}-empty`;
  const n = ask?.sources.length ?? 0;
  const statusLabel = !ask ? "" : ask.phase === "reading" ? (ask.sources.length ? `Reading ${n} ${n === 1 ? "result" : "results"}` : "Searching") : ask.phase === "writing" ? "Answering" : ask.phase === "error" ? "Couldn't answer" : n ? `From ${n} ${n === 1 ? "result" : "results"}` : "No sources";

  const resultOption = (r: AiSearchResult, group: AiSearchGroup) => {
    const key = `r-${r.id}`;
    const num = sourceNumber(r.id);
    const st = r.status ? STATUS[r.status] : null;
    const isActive = activeKey === key;
    const label = [r.title, r.description, st ? st.label : r.meta, num ? `cited as source ${num}` : ""].filter(Boolean).join(", ");
    return (
      <div
        key={key}
        id={optionId(key)}
        role="option"
        aria-selected={isActive}
        aria-label={label}
        onPointerMove={() => {
          if (activeKey !== key) setActive(options.findIndex((o) => o.key === key));
        }}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => choose({ kind: "result", key, result: r })}
        className={cn(
          "flex h-9 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 text-[13.5px] transition-colors duration-[80ms]",
          isActive && "bg-muted",
          lit === r.id && "bg-primary/10 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_35%,transparent)]",
        )}
      >
        <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4 [&_svg]:stroke-[1.75]">
          {group.icon ?? <FileText />}
        </span>
        <span aria-hidden="true" className="flex min-w-0 flex-1 items-baseline gap-2">
          <span className="min-w-0 shrink truncate">
            {highlightParts(r.title, query).map((p, i) =>
              p.match ? (
                <mark key={i} className="rounded-[3px] bg-amber-300/45 px-px text-foreground dark:bg-amber-400/30">
                  {p.text}
                </mark>
              ) : (
                <span key={i}>{p.text}</span>
              ),
            )}
          </span>
          {r.description && <span className="min-w-0 shrink-[2] truncate text-[12.5px] text-muted-foreground @max-[399px]:hidden">{r.description}</span>}
        </span>
        <span aria-hidden="true" className="flex shrink-0 items-center gap-2">
          {num > 0 && <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-muted px-1 text-[11px] font-medium tabular-nums text-foreground shadow-[inset_0_0_0_1px_var(--border)] animate-[su-ai-search-bar-fade_160ms_ease-out_both] motion-reduce:animate-none">{num}</span>}
          {st ? (
            <span className={cn("flex items-center gap-1 text-[12px] [&_svg]:size-3.5", st.className)}>
              {st.icon}
              <span className="@max-[399px]:sr-only">{st.label}</span>
            </span>
          ) : (
            r.meta && <span className="text-[12px] tabular-nums text-muted-foreground">{r.meta}</span>
          )}
        </span>
      </div>
    );
  };

  const plainOption = (o: Extract<Option, { kind: "recent" | "suggestion" }>) => {
    const isActive = activeKey === o.key;
    return (
      <div
        key={o.key}
        id={optionId(o.key)}
        role="option"
        aria-selected={isActive}
        onPointerMove={() => {
          if (!isActive) setActive(options.findIndex((x) => x.key === o.key));
        }}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => choose(o)}
        className={cn("flex h-9 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 text-[13.5px] transition-colors duration-[80ms]", isActive && "bg-muted")}
      >
        <span aria-hidden="true" className={cn("flex size-4 shrink-0 items-center justify-center [&_svg]:size-4 [&_svg]:stroke-[1.75]", o.kind === "suggestion" ? "text-primary" : "text-muted-foreground")}>
          {o.kind === "suggestion" ? <Sparkles /> : <History />}
        </span>
        <span className="min-w-0 flex-1 truncate">{o.text}</span>
        {isActive && (
          <span aria-hidden="true" className="text-muted-foreground [&_svg]:size-3.5">
            <CornerDownLeft />
          </span>
        )}
      </div>
    );
  };

  const recentOpts = options.filter((o): o is Extract<Option, { kind: "recent" }> => o.kind === "recent");
  const suggestOpts = options.filter((o): o is Extract<Option, { kind: "suggestion" }> => o.kind === "suggestion");
  const askActive = activeKey === "ask";

  return (
    <div
      ref={root}
      role="search"
      aria-label="Search and ask"
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
      onFocusCapture={touch}
      onKeyDown={onRootKey}
      className={cn("@container flex w-full max-w-[640px] flex-col overflow-hidden rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <div className="flex h-13 shrink-0 items-center gap-2.5 border-b border-border px-4 transition-colors duration-150 focus-within:border-ring">
        <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4">
          {loading ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Search />}
        </span>
        <input
          ref={input}
          role="combobox"
          aria-label="Search or ask a question"
          aria-expanded={options.length > 0}
          aria-controls={!hasQuery ? emptyListId : ask ? resultsId : `${askListId} ${resultsId}`}
          aria-activedescendant={activeKey ? optionId(activeKey) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder={placeholder}
          onChange={(e) => changeQuery(e.target.value)}
          onKeyDown={onKey}
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted-foreground"
        />
        {query && (
          <Button
            variant="ghost"
            size="xs"
            aria-label="Clear search"
            icon={<X />}
            onClick={() => {
              changeQuery("");
              input.current?.focus();
            }}
          />
        )}
      </div>

      <div className="relative h-[352px] overflow-y-auto overscroll-contain px-2 py-2">
        {hasQuery ? (
          <div key="results" className="animate-[su-ai-search-bar-fade_160ms_ease-out_both] motion-reduce:animate-none">
            <div ref={slotOuter} className="overflow-hidden">
              <div ref={slotInner} className="pb-1">
                {ask ? (
                  <section aria-label={`Answer to ${ask.query}`} aria-busy={ask.phase === "reading" || ask.phase === "writing"} className="rounded-[10px] bg-muted/60 p-3 shadow-[inset_0_0_0_1px_var(--border)] animate-[su-ai-search-bar-fade_160ms_ease-out_both] motion-reduce:animate-none">
                    <div className="flex h-6 items-center gap-2">
                      <span aria-hidden="true" className="flex size-4 items-center justify-center text-primary [&_svg]:size-4">
                        {model?.mark ?? <Sparkles />}
                      </span>
                      <span className="text-[13px] font-medium">Answer</span>
                      <SwapText value={statusLabel} className="min-w-0 truncate text-[12.5px] text-muted-foreground">
                        {ask.phase === "reading" ? <ShimmerText text={statusLabel} variant="sweep" duration={1.2} /> : statusLabel}
                      </SwapText>
                      <span className="ml-auto flex items-center gap-0.5">
                        {ask.phase === "done" && answerText && <CopyButton value={plainAnswer(answerText)} iconOnly variant="ghost" size="xs" label="Copy answer" />}
                        <Button variant="ghost" size="xs" aria-label="Close answer" icon={<X />} onClick={() => {
                          closeAsk();
                          input.current?.focus();
                        }} />
                      </span>
                    </div>
                    {ask.phase === "error" ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[13.5px]">
                        <CircleAlert aria-hidden="true" className="size-4 shrink-0 text-red-700 dark:text-red-400" />
                        <span className="min-w-0 flex-1">{ask.error}</span>
                        <Button variant="secondary" size="xs" icon={<RotateCcw />} onClick={retry}>
                          Retry
                        </Button>
                      </div>
                    ) : ask.chunks.length === 0 ? (
                      <div aria-hidden="true" className="mt-2.5 space-y-2">
                        <div className="h-2.5 w-[86%] rounded-full bg-foreground/10" />
                        <div className="h-2.5 w-[58%] rounded-full bg-foreground/10" />
                      </div>
                    ) : (
                      <p className="mt-1.5 text-pretty text-[14px] leading-[1.65]">
                        {ask.chunks.map((chunk, ci) => (
                          <span key={ci} className="animate-[su-ai-search-bar-fade_140ms_ease-out_both] motion-reduce:animate-none">
                            {parseInline(chunk).map((part, pi) =>
                              part.kind === "text" ? (
                                <span key={pi}>{part.text}</span>
                              ) : part.kind === "code" ? (
                                <code key={pi} className="whitespace-nowrap rounded-[4px] bg-background px-1 py-px font-mono text-[12.5px] shadow-[inset_0_0_0_1px_var(--border)]">
                                  {part.text}
                                </code>
                              ) : (
                                <Citation key={pi} n={part.n} result={results.find((r) => r.id === ask.sources[part.n - 1])} onLight={setLit} onJump={jumpTo} />
                              ),
                            )}
                          </span>
                        ))}
                      </p>
                    )}
                  </section>
                ) : canAsk && (
                  <div role="listbox" id={askListId} aria-label="Answer">
                    <div
                      id={optionId("ask")}
                      role="option"
                      aria-selected={askActive}
                      aria-label={`Get an answer for ${query.trim()}`}
                      onPointerMove={() => {
                        if (!askActive) setActive(0);
                      }}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => startAsk(query)}
                      className={cn("flex h-10 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 text-[13.5px] transition-colors duration-[80ms]", askActive && "bg-muted")}
                    >
                      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-primary [&_svg]:size-4">
                        {model?.mark ?? <Sparkles />}
                      </span>
                      <span aria-hidden="true" className="min-w-0 flex-1 truncate">
                        Get an answer for <span className="font-medium">“{query.trim()}”</span>
                      </span>
                      <Kbd size="sm" aria-hidden="true">
                        Tab
                      </Kbd>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div role="listbox" id={resultsId} aria-label="Results">
              {grouped.map(({ group, items }) => (
                <div key={group.id} role="group" aria-labelledby={`${uid}-g-${group.id}`} className="mt-2">
                  <div className="flex h-7 items-center justify-between px-2.5 text-[12px] text-muted-foreground">
                    <span id={`${uid}-g-${group.id}`}>{group.label}</span>
                    {group.origin && <span className="flex items-center gap-1 [&_svg]:size-3.5">{group.origin}</span>}
                  </div>
                  {items.map((r) => resultOption(r, group))}
                </div>
              ))}
            </div>
            {!loading && grouped.length === 0 && <p className="px-2.5 pt-4 text-[13px] text-muted-foreground">No matches for “{query.trim()}”.{canAsk && " An answer can still look further."}</p>}
          </div>
        ) : (
          <div key="empty" role="listbox" id={emptyListId} aria-label="Recent searches and suggestions" className={cn(ask === null && "animate-[su-ai-search-bar-fade_160ms_ease-out_both] motion-reduce:animate-none")}>
            {recentOpts.length > 0 && (
              <div role="group" aria-labelledby={`${uid}-recent`}>
                <div id={`${uid}-recent`} className="flex h-7 items-center px-2.5 text-[12px] text-muted-foreground">
                  Recent searches
                </div>
                {recentOpts.map(plainOption)}
              </div>
            )}
            {suggestOpts.length > 0 && (
              <div role="group" aria-labelledby={`${uid}-suggest`} className="mt-2">
                <div id={`${uid}-suggest`} className="flex h-7 items-center px-2.5 text-[12px] text-muted-foreground">
                  Try asking
                </div>
                {suggestOpts.map(plainOption)}
              </div>
            )}
            {options.length === 0 && <p className="px-2.5 pt-4 text-[13px] text-muted-foreground">{canAsk ? "Type to search, or ask a question." : "Type to search."}</p>}
          </div>
        )}
      </div>

      <div className="flex h-10 shrink-0 items-center gap-4 border-t border-border px-4 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5 @max-[519px]:hidden">
          <Kbd size="sm">↑</Kbd>
          <Kbd size="sm">↓</Kbd>
          to move
        </span>
        <span className="flex items-center gap-1.5 @max-[519px]:hidden">
          <Kbd size="sm">↵</Kbd>
          to open
        </span>
        {canAsk && <span className="flex items-center gap-1.5">
          <Kbd size="sm">Tab</Kbd>
          for an answer
        </span>}
        {model && <span className="ml-auto flex min-w-0 items-center gap-1.5">
          <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center text-primary [&_svg]:size-3.5">
            {model.mark ?? <Sparkles />}
          </span>
          <span className="truncate">{model.name}</span>
        </span>}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {live}
      </p>
    </div>
  );
}

function Citation({ n, result, onLight, onJump }: { n: number; result?: AiSearchResult; onLight: (id: string | null) => void; onJump: (id: string) => void }) {
  return (
    <button
      type="button"
      aria-label={result ? `Source ${n}: ${result.title}` : `Source ${n}`}
      onPointerEnter={() => result && onLight(result.id)}
      onPointerLeave={() => onLight(null)}
      onFocus={() => result && onLight(result.id)}
      onBlur={() => onLight(null)}
      onClick={() => result && onJump(result.id)}
      className={cn(
        "mx-0.5 inline-flex h-[18px] min-w-[18px] translate-y-[-1px] items-center justify-center rounded-[5px] bg-background px-1 align-middle text-[11px] font-medium tabular-nums shadow-[inset_0_0_0_1px_var(--border)] hover:bg-primary/10",
        focusRing,
        !result && "cursor-default",
      )}
    >
      {n}
    </button>
  );
}
