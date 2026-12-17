"use client";
/** @registry name="tldr-toggle" type="ui" title="TL;DR Toggle" description="A long read that can shrink itself: switch between the article, a TL;DR and a list of takeaways, and set how much detail you want. The AI result streams in place of the text while the card's height follows it, and each takeaway links to its source paragraph." */

/*
 * TL;DR Toggle. One card, three views of the same article. The article view is the text itself; TL;DR and Takeaways
 * ask `summarize` (or a local extractive fallback) and pace whatever comes back into the body a few words at a time.
 * Each request owns an AbortController: a new view, a new detail level, Stop, Escape or unmounting cancels it. Finished
 * results are kept per view and level, so going back shows them at once. The body grows and shrinks on the
 * kit glide spring through one ResizeObserver; a width change or a jump cuts straight to the new height.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";

export type TldrMode = "article" | "brief" | "takeaways";
export type TldrLevel = 1 | 2 | 3 | 4 | 5;

export interface TldrParagraph {
  /** Stable id; takeaways point back to it. */
  id: string;
  text: string;
}

export interface TldrArticle {
  title: string;
  paragraphs: TldrParagraph[];
  /** Publication or section, above the title. */
  source?: { name: string; mark?: ReactNode };
  /** Byline. */
  author?: { name: string; avatar?: string };
  /** Preformatted, such as "Feb 3, 2027". */
  date?: string;
  /** Preformatted. Left out, it is the word count divided by 230. */
  readingTime?: string;
}

export interface TldrTakeaway {
  text: string;
  /** Id of the paragraph it came from. An unknown id hides the jump link. */
  source: string;
}

export interface TldrRequest {
  mode: "brief" | "takeaways";
  level: TldrLevel;
  /** Word budget for a TL;DR at this level. */
  words: number;
  /** How many takeaways to return at this level. */
  count: number;
  article: TldrArticle;
  signal: AbortSignal;
}

/**
 * Writes the result. Resolve the finished TL;DR (a string) or the takeaways, or stream: yield strings for a TL;DR; for
 * takeaways yield a `{ text, source }` object to start each one, then strings to extend it.
 */
export type TldrSummarize = (request: TldrRequest) => Promise<string | TldrTakeaway[]> | AsyncIterable<string | TldrTakeaway>;

export interface TldrResult {
  mode: "brief" | "takeaways";
  level: TldrLevel;
  text: string;
  takeaways?: TldrTakeaway[];
  words: number;
}

export interface TldrToggleProps {
  article: TldrArticle;
  /** Your model call. Without it the card picks sentences from the article itself and sends nothing. */
  summarize?: TldrSummarize;
  /** Credited in the footer. Default "Lumen Swift 2", or "lead sentences, no model" without `summarize`. */
  model?: { name: string; mark?: ReactNode };
  mode?: TldrMode;
  /** Default "article". */
  defaultMode?: TldrMode;
  onModeChange?: (mode: TldrMode) => void;
  level?: TldrLevel;
  /** Default 2. */
  defaultLevel?: TldrLevel;
  /** Called by the Shorter and Longer buttons; each press is one request. */
  onLevelChange?: (level: TldrLevel) => void;
  /** Each finished result. Never called for a run that was stopped or that failed. */
  onComplete?: (result: TldrResult) => void;
  /** A takeaway's jump link was used, before the card scrolls. */
  onJump?: (paragraphId: string) => void;
  /** Opens the TL;DR once the card has been half on screen for a second, unless the reader touched it first. */
  autoPlay?: boolean;
  /** Announcements end with "Simulated, nothing was sent". Default true without `summarize`. */
  simulated?: boolean;
  className?: string;
}

/** Word budget of a TL;DR and number of takeaways at each detail level. */
export const TLDR_WORDS = [25, 45, 70, 95, 120] as const;
export const TLDR_COUNTS = [2, 3, 4, 5, 6] as const;

export const wordCount = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

const SENTENCE = /[^.!?]+(?:[.!?]+(?=\s|$)|$)/g;
const sentencesOf = (text: string) => (text.match(SENTENCE) ?? []).map((s) => s.trim()).filter(Boolean);

/**
 * The local fallback: lead sentences of the article, nothing sent anywhere. A TL;DR takes paragraph openers in order
 * while they fit the word budget; takeaways take the opener of the paragraphs with the most figures in them.
 */
export function extractTldr(article: TldrArticle, mode: "brief" | "takeaways", level: TldrLevel): string | TldrTakeaway[] {
  const leads = article.paragraphs.map((p) => ({ source: p.id, text: sentencesOf(p.text)[0] ?? "" })).filter((l) => l.text);
  if (mode === "takeaways") {
    const figures = (id: string) => (article.paragraphs.find((p) => p.id === id)?.text.match(/\d/g) ?? []).length;
    const picked = [...leads].sort((a, b) => figures(b.source) - figures(a.source)).slice(0, TLDR_COUNTS[level - 1]);
    return leads.filter((l) => picked.includes(l));
  }
  const out: string[] = [];
  let words = 0;
  for (const l of leads) {
    const n = wordCount(l.text);
    if (out.length && words + n > TLDR_WORDS[level - 1]) break;
    out.push(l.text);
    words += n;
  }
  return out.join(" ");
}

const STEPS = [3, 5, 4, 6];
/** Length of the next chunk of `pending`: a few whole words. Before the source is closed, only finished words leave. */
export function nextChunk(pending: string, turn: number, closed: boolean, whole = false): number {
  if (!pending) return 0;
  if (whole) {
    if (closed) return pending.length;
    const cut = pending.search(/\s\S*$/);
    return cut > 0 ? cut + 1 : 0;
  }
  const want = STEPS[turn % STEPS.length];
  const re = /\S+\s+/g;
  let end = 0;
  let words = 0;
  while (words < want) {
    const m = re.exec(pending);
    if (!m) break;
    end = m.index + m[0].length;
    words++;
  }
  if (words === want) return end;
  return closed ? pending.length : end;
}

/* ── State ── */

type Status = "reading" | "writing" | "done" | "stopped" | "failed";
interface Item {
  source: string;
  chunks: string[];
}
interface View {
  key: string;
  mode: "brief" | "takeaways";
  level: TldrLevel;
  status: Status;
  chunks: string[];
  items: Item[];
  error: string | null;
  /** Shown whole from the cache: no fades. */
  cached: boolean;
  /** Started by autoplay: no announcements. */
  quiet: boolean;
}
interface Saved {
  chunks: string[];
  items: Item[];
}
interface State {
  req: string;
  view: View | null;
  cache: Record<string, Saved>;
  job: number;
  nextJob: number;
  live: string;
  /** View changes after the first render, so the first paint does not fade in. */
  swaps: number;
}

const viewText = (v: { chunks: string[]; items: Item[] }, mode: "brief" | "takeaways") =>
  mode === "brief" ? v.chunks.join("").trim() : v.items.map((i) => i.chunks.join("").trim()).filter(Boolean).join("\n");
const viewWords = (v: { chunks: string[]; items: Item[] }, mode: "brief" | "takeaways") =>
  mode === "brief" ? wordCount(v.chunks.join("")) : v.items.reduce((n, i) => n + wordCount(i.chunks.join("")), 0);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const DEFAULT_MODEL: { name: string; mark?: ReactNode } = { name: "Lumen Swift 2" };
/** Credited when there is no `summarize`: the result is picked from the article, no model involved. */
const LOCAL_MODEL: { name: string; mark?: ReactNode } = { name: "lead sentences, no model" };

export function TldrToggle({
  article,
  summarize,
  model: modelProp,
  mode: modeProp,
  defaultMode = "article",
  onModeChange,
  level: levelProp,
  defaultLevel = 2,
  onLevelChange,
  onComplete,
  onJump,
  autoPlay = false,
  simulated = !summarize,
  className,
}: TldrToggleProps) {
  const uid = useId();
  const [ownMode, setOwnMode] = useState<TldrMode>(defaultMode);
  const [ownLevel, setOwnLevel] = useState<TldrLevel>(defaultLevel);
  const [attempt, setAttempt] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const [mark, setMark] = useState<{ id: string; n: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const empty = article.paragraphs.length === 0;
  const mode: TldrMode = empty ? "article" : (modeProp ?? ownMode);
  const level = levelProp ?? ownLevel;
  const suffix = simulated ? " Simulated, nothing was sent." : "";
  const model = modelProp ?? (summarize ? DEFAULT_MODEL : LOCAL_MODEL);
  const articleKey = `${article.title}\u0000${article.paragraphs.map((p) => `${p.id}:${p.text.length}`).join(",")}`;

  // The request is folded into state during render, so a change of view or level starts its job in the same pass.
  const req = mode === "article" ? `article\u0000${articleKey}` : `${mode}\u0000${level}\u0000${attempt}\u0000${articleKey}`;
  const [state, setState] = useState<State>({ req: "", view: null, cache: {}, job: 0, nextJob: 1, live: "", swaps: 0 });
  let s = state;
  if (s.req !== req) {
    const sameArticle = s.req.endsWith(articleKey);
    const cache = sameArticle ? s.cache : {};
    const swaps = s.req ? s.swaps + 1 : 0;
    if (mode === "article") {
      s = { ...s, req, cache, swaps, view: null, job: 0 };
    } else {
      const key = `${mode}:${level}`;
      const saved = cache[key];
      const base = { key, mode, level, error: null, quiet } as const;
      if (saved) {
        s = { ...s, req, cache, swaps, job: 0, view: { ...base, status: "done", chunks: saved.chunks, items: saved.items, cached: true }, live: quiet ? s.live : mode === "brief" ? "Showing the TL;DR you already have." : "Showing the takeaways you already have." };
      } else {
        const by = summarize ? ` with ${model.name}` : " from the article's lead sentences";
        const announce = mode === "brief" ? `Writing a TL;DR${by}.${suffix}` : `Picking ${TLDR_COUNTS[level - 1]} takeaways${by}.${suffix}`;
        s = { ...s, req, cache, swaps, job: s.nextJob, nextJob: s.nextJob + 1, view: { ...base, status: "reading", chunks: [], items: [], cached: false }, live: quiet ? s.live : announce };
      }
    }
    setState(s);
  }
  const { view } = s;

  const latest = useRef({ summarize, article, onComplete, suffix });
  useEffect(() => {
    latest.current = { summarize, article, onComplete, suffix };
  });
  const ctlRef = useRef<AbortController | null>(null);

  const jobId = s.job;
  const jobMode = view?.mode;
  const jobLevel = view?.level;
  useEffect(() => {
    if (!jobId || !jobMode || !jobLevel) return;
    const ctl = new AbortController();
    ctlRef.current = ctl;
    const { signal } = ctl;
    const { summarize: call, article: art } = latest.current;
    const whole = prefersReducedMotion();
    const queue: { source: string; text: string; taken: number }[] = [];
    let text = "";
    let taken = 0;
    let cur = 0;
    let opened = -1;
    let finished = false;
    let started = false;
    let turn = 0;
    const update = (fn: (v: View) => View) => setState((prev) => (prev.job !== jobId || !prev.view ? prev : { ...prev, view: fn(prev.view) }));

    const finish = () => {
      clearInterval(timer);
      setState((prev) => {
        if (prev.job !== jobId || !prev.view) return prev;
        const v = prev.view;
        const n = jobMode === "brief" ? viewWords(v, jobMode) : v.items.length;
        const live = v.quiet ? prev.live : jobMode === "brief" ? `TL;DR ready, ${plural(n, "word", "words")}.${latest.current.suffix}` : `${plural(n, "takeaway", "takeaways")} ready.${latest.current.suffix}`;
        return { ...prev, job: 0, view: { ...v, status: "done" }, cache: { ...prev.cache, [v.key]: { chunks: v.chunks, items: v.items } }, live };
      });
      const items = queue.map((q) => ({ text: q.text.trim(), source: q.source }));
      const full = jobMode === "brief" ? text.trim() : items.map((i) => i.text).join("\n");
      latest.current.onComplete?.({ mode: jobMode, level: jobLevel, text: full, takeaways: jobMode === "takeaways" ? items : undefined, words: wordCount(full) });
    };

    const fail = (err: unknown) => {
      if (signal.aborted) return;
      clearInterval(timer);
      const message = err instanceof Error && err.message ? err.message : "The model did not answer.";
      setState((prev) => (prev.job !== jobId || !prev.view ? prev : { ...prev, job: 0, view: { ...prev.view, status: "failed", error: message }, live: prev.view.quiet ? prev.live : `Couldn't write it. ${message}${latest.current.suffix}` }));
    };

    // One drain every 34ms moves the next few words from the buffer into the card.
    const tick = () => {
      if (jobMode === "brief") {
        const n = nextChunk(text.slice(taken), turn, finished, whole);
        if (n > 0) {
          const chunk = text.slice(taken, taken + n);
          taken += n;
          turn++;
          update((v) => ({ ...v, status: "writing", chunks: [...v.chunks, chunk] }));
        } else if (finished && taken >= text.length) finish();
        return;
      }
      const item = queue[cur];
      if (!item) {
        if (finished) finish();
        return;
      }
      if (opened < cur) {
        opened = cur;
        update((v) => ({ ...v, status: "writing", items: [...v.items, { source: item.source, chunks: [] }] }));
        return;
      }
      const closed = finished || cur < queue.length - 1;
      const n = nextChunk(item.text.slice(item.taken), turn, closed, whole);
      if (n > 0) {
        const chunk = item.text.slice(item.taken, item.taken + n);
        item.taken += n;
        turn++;
        update((v) => ({ ...v, items: v.items.map((it, i) => (i === v.items.length - 1 ? { ...it, chunks: [...it.chunks, chunk] } : it)) }));
      } else if (closed && item.taken >= item.text.length) {
        cur++;
        if (cur >= queue.length && finished) finish();
      }
    };
    const timer = setInterval(tick, 34);

    const push = (part: string | TldrTakeaway) => {
      started = true;
      if (jobMode === "brief") text += typeof part === "string" ? part : part.text;
      else if (typeof part === "string") {
        if (!queue.length) queue.push({ source: "", text: "", taken: 0 });
        queue[queue.length - 1].text += part;
      } else queue.push({ source: part.source, text: part.text, taken: 0 });
    };

    (async () => {
      const request: TldrRequest = { mode: jobMode, level: jobLevel, words: TLDR_WORDS[jobLevel - 1], count: TLDR_COUNTS[jobLevel - 1], article: art, signal };
      const result = call
        ? call(request)
        : new Promise<string | TldrTakeaway[]>((resolve, reject) => {
            const t = setTimeout(() => resolve(extractTldr(art, jobMode, jobLevel)), 450);
            signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
          });
      if (typeof (result as AsyncIterable<string | TldrTakeaway>)[Symbol.asyncIterator] === "function") {
        for await (const part of result as AsyncIterable<string | TldrTakeaway>) {
          if (signal.aborted) return;
          push(part);
        }
      } else {
        const done = await (result as Promise<string | TldrTakeaway[]>);
        if (signal.aborted) return;
        if (typeof done === "string") push(done);
        else done.forEach(push);
      }
      if (signal.aborted) return;
      if (!started || (jobMode === "brief" ? !text.trim() : !queue.some((q) => q.text.trim()))) throw new Error("The model sent back an empty answer.");
      finished = true;
    })().catch(fail);

    return () => {
      ctl.abort();
      clearInterval(timer);
      if (ctlRef.current === ctl) ctlRef.current = null;
    };
  }, [jobId, jobMode, jobLevel]);

  const streaming = view !== null && (view.status === "reading" || view.status === "writing");

  const stop = () => {
    if (!streaming) return;
    ctlRef.current?.abort();
    setState((prev) => {
      if (!prev.view) return prev;
      const n = viewWords(prev.view, prev.view.mode);
      return { ...prev, job: 0, view: { ...prev.view, status: "stopped" }, live: `Stopped. Kept ${plural(n, "word", "words")}.` };
    });
  };

  const root = useRef<HTMLElement>(null);
  const touched = useRef(false);
  const touch = () => {
    if (quiet) setQuiet(false);
    touched.current = true;
  };

  const setMode = (next: TldrMode, fromScript = false) => {
    if (!fromScript) touch();
    else setQuiet(true);
    if (modeProp === undefined) setOwnMode(next);
    onModeChange?.(next);
  };

  const changeLevel = (step: -1 | 1) => {
    const next = Math.min(5, Math.max(1, level + step)) as TldrLevel;
    if (next === level) return;
    if (levelProp === undefined) setOwnLevel(next);
    onLevelChange?.(next);
  };

  const again = () => {
    if (!view) return;
    const key = view.key;
    setState((prev) => {
      const cache = { ...prev.cache };
      delete cache[key];
      return { ...prev, cache };
    });
    setAttempt((n) => n + 1);
  };

  const copy = async () => {
    if (!view || streaming) return;
    const t = viewText(view, view.mode);
    if (!t) return;
    try {
      await writeClipboard(view.mode === "brief" ? t : t.split("\n").map((l) => `- ${l}`).join("\n"));
      setCopied(true);
      setState((prev) => ({ ...prev, live: "Copied." }));
    } catch {
      setState((prev) => ({ ...prev, live: "Couldn't copy." }));
    }
  };
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(t);
  }, [copied]);

  // Height follows the body on the glide spring; a width change or a jump cuts straight to the new height.
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const cut = useRef(false);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i || typeof ResizeObserver === "undefined") return;
    let width = -1;
    const sp = createSpring(i.offsetHeight, { onUpdate: (v) => (o.style.height = `${v}px`) });
    spring.current = sp;
    o.style.height = `${i.offsetHeight}px`;
    const ro = new ResizeObserver(() => {
      const h = i.offsetHeight;
      const w = i.offsetWidth;
      if (w !== width || cut.current) {
        width = w;
        cut.current = false;
        sp.jump(h);
      } else sp.set(h);
    });
    ro.observe(i);
    return () => {
      ro.disconnect();
      sp.stop();
      spring.current = null;
    };
  }, []);

  // A jump lands on the paragraph once the article is back on screen: height cut, scroll, focus, highlight.
  const jumpTo = useRef<string | null>(null);
  const jump = (id: string) => {
    onJump?.(id);
    jumpTo.current = id;
    cut.current = true;
    setMark((m) => ({ id, n: (m?.n ?? 0) + 1 }));
    setMode("article");
  };
  useLayoutEffect(() => {
    const id = jumpTo.current;
    if (!id || mode !== "article") return;
    jumpTo.current = null;
    const el = document.getElementById(`${uid}-p-${id}`);
    const i = inner.current;
    if (i) spring.current?.jump(i.offsetHeight);
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  });

  // Autoplay: half on screen for a second, nobody has touched the card yet.
  const autoRef = useRef(setMode);
  useEffect(() => {
    autoRef.current = setMode;
  });
  useEffect(() => {
    const el = root.current;
    if (!autoPlay || empty || !el || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer);
        if (!e.isIntersecting || touched.current) return;
        timer = setTimeout(() => {
          if (touched.current) return;
          io.disconnect();
          autoRef.current("brief", true);
        }, 1000);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [autoPlay, empty]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && streaming) {
      e.preventDefault();
      stop();
    }
  };

  const words = article.paragraphs.reduce((n, p) => n + wordCount(p.text), 0);
  const readingTime = article.readingTime ?? `${Math.max(1, Math.round(words / 230))} min read`;
  const levelText = (v: number) => (mode === "takeaways" ? plural(TLDR_COUNTS[v - 1], "takeaway", "takeaways") : `≈${TLDR_WORDS[v - 1]} words`);
  const ids = new Set(article.paragraphs.map((p) => p.id));
  const indexOf = (id: string) => article.paragraphs.findIndex((p) => p.id === id) + 1;

  const status = (() => {
    if (!view) return null;
    const n = view.mode === "brief" ? viewWords(view, "brief") : view.items.length;
    switch (view.status) {
      case "reading":
        return { tone: "busy", label: `Reading ${plural(article.paragraphs.length, "paragraph", "paragraphs")}` } as const;
      case "writing":
        return { tone: "busy", label: view.mode === "brief" ? "Writing the TL;DR" : "Writing takeaways" } as const;
      case "done":
        return { tone: "done", label: view.mode === "brief" ? plural(n, "word", "words") : plural(n, "takeaway", "takeaways") } as const;
      case "stopped":
        return { tone: "idle", label: `Stopped at ${view.mode === "brief" ? plural(n, "word", "words") : plural(n, "takeaway", "takeaways")}` } as const;
      default:
        return { tone: "error", label: "Couldn't write it" } as const;
    }
  })();

  const action = streaming ? { label: "Stop", glyph: <StopGlyph />, run: stop } : view?.status === "failed" ? { label: "Try again", glyph: <AgainGlyph />, run: again } : { label: "Rewrite", glyph: <AgainGlyph />, run: again };
  const canCopy = !!view && !streaming && view.status !== "failed" && !!viewText(view, view.mode);
  const chunkClass = !view?.cached && "animate-[su-tldr-toggle-chunk_140ms_ease-out_both] motion-reduce:animate-none";

  return (
    <article
      ref={root}
      aria-labelledby={`${uid}-title`}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
      onFocusCapture={touch}
      onKeyDown={onKeyDown}
      className={cn("@container w-full max-w-[680px] rounded-[16px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <header className="flex flex-col gap-3 px-4 pb-4 pt-4 @min-[560px]:flex-row @min-[560px]:items-start @min-[560px]:justify-between @min-[560px]:gap-6 @min-[440px]:px-6 @min-[440px]:pt-5">
        <div className="min-w-0">
          {article.source && (
            <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
              <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5">
                {article.source.mark ?? <PageGlyph />}
              </span>
              <span className="truncate">{article.source.name}</span>
            </p>
          )}
          <h3 id={`${uid}-title`} className="mt-1.5 text-balance text-[17px] font-semibold leading-snug tracking-tight @min-[440px]:text-[19px]">
            {article.title}
          </h3>
          {(article.author || article.date || !empty) && (
            <p className="mt-2 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[12.5px] text-muted-foreground">
              {article.author && (
                <>
                  <Avatar label={article.author.name} src={article.author.avatar} size="xs" shape="circle" decorative />
                  <span className="truncate text-foreground/80">{article.author.name}</span>
                </>
              )}
              {[article.date, empty ? undefined : readingTime].filter(Boolean).map((t, i) => (
                <span key={i} className="whitespace-nowrap">
                  {(i > 0 || article.author) && <span aria-hidden="true" className="me-1.5">·</span>}
                  {t}
                </span>
              ))}
            </p>
          )}
        </div>
        <SegmentedControl
          aria-label="Show"
          size="sm"
          disabled={empty}
          value={mode}
          onValueChange={(v) => setMode(v as TldrMode)}
          options={[
            { value: "article", label: "Article" },
            { value: "brief", label: "TL;DR" },
            { value: "takeaways", label: "Takeaways" },
          ]}
          className="shrink-0 self-start"
        />
      </header>

      <div className="border-t border-border" />

      <div ref={outer} aria-busy={streaming || undefined} className="overflow-hidden">
        <div ref={inner} className="px-4 py-4 @min-[440px]:px-6 @min-[440px]:py-5">
          {empty ? (
            <p className="py-6 text-center text-[13.5px] text-muted-foreground">Nothing to read here yet.</p>
          ) : !view ? (
            <div key="article" className={cn("space-y-3.5", s.swaps > 0 && "animate-[su-tldr-toggle-swap_160ms_var(--su-ease-out)_both] motion-reduce:animate-none")}>
              {article.paragraphs.map((p) => (
                <p
                  key={mark?.id === p.id ? `${p.id}-${mark.n}` : p.id}
                  id={`${uid}-p-${p.id}`}
                  tabIndex={-1}
                  className={cn("relative text-pretty text-[14.5px] leading-[1.65] outline-none before:pointer-events-none before:absolute before:-inset-x-2 before:-inset-y-1 before:rounded-[8px] before:bg-primary/10 before:opacity-0", mark?.id === p.id && "before:animate-[su-tldr-toggle-mark_1100ms_ease-out_both]", focusRing)}
                >
                  {p.text}
                </p>
              ))}
            </div>
          ) : view.status === "failed" ? (
            <div role="alert" className="flex items-start gap-2.5 rounded-[10px] bg-muted/60 p-3 text-[13.5px]">
              <AlertGlyph className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
              <div className="min-w-0">
                <p className="font-medium">Couldn&apos;t write the {view.mode === "brief" ? "TL;DR" : "takeaways"}.</p>
                <p className="mt-0.5 break-words text-muted-foreground">
                  {view.error}
                  {simulated && " Simulated, nothing was sent."}
                </p>
              </div>
            </div>
          ) : view.mode === "brief" ? (
            <div key={`brief-${view.key}`} className="animate-[su-tldr-toggle-swap_160ms_var(--su-ease-out)_both] motion-reduce:animate-none">
              {view.status === "reading" ? (
                <ShimmerText text={`Reading ${plural(article.paragraphs.length, "paragraph", "paragraphs")}…`} className="text-[14.5px] leading-[1.65] text-muted-foreground" />
              ) : (
                <p className="text-pretty text-[15px] leading-[1.65]">
                  {view.chunks.map((c, i) => (
                    <span key={i} className={cn(chunkClass)}>
                      {c}
                    </span>
                  ))}
                </p>
              )}
            </div>
          ) : (
            <div key={`points-${view.key}`} className="animate-[su-tldr-toggle-swap_160ms_var(--su-ease-out)_both] motion-reduce:animate-none">
              {view.status === "reading" && view.items.length === 0 ? (
                <ShimmerText text={`Reading ${plural(article.paragraphs.length, "paragraph", "paragraphs")}…`} className="text-[14.5px] leading-[1.65] text-muted-foreground" />
              ) : (
                <ol className="space-y-3">
                  {view.items.map((it, i) => {
                    const text = it.chunks.join("").trim();
                    const settled = !streaming || i < view.items.length - 1;
                    const n = indexOf(it.source);
                    return (
                      <li key={i} className={cn("flex gap-3", !view.cached && "animate-[su-tldr-toggle-swap_160ms_var(--su-ease-out)_both] motion-reduce:animate-none")}>
                        <span aria-hidden="true" className="mt-[3px] inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-medium tabular-nums text-muted-foreground">
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-pretty text-[14.5px] leading-[1.6]">
                            {it.chunks.map((c, j) => (
                              <span key={j} className={cn(chunkClass)}>
                                {c}
                              </span>
                            ))}
                          </p>
                          {settled && ids.has(it.source) && text && (
                            <button
                              type="button"
                              onClick={() => jump(it.source)}
                              aria-label={`Read paragraph ${n} in the article: ${text.length > 60 ? `${text.slice(0, 57)}…` : text}`}
                              className={cn("mt-1 inline-flex h-6 items-center gap-1 rounded-[6px] text-[12px] text-muted-foreground transition-colors hover:text-foreground pointer-coarse:h-8", focusRing)}
                            >
                              From paragraph {n}
                              <ArrowGlyph />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}
        </div>
      </div>

      {view && (
        <footer className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-4 py-2.5 @min-[440px]:px-6">
          <span className="flex min-h-7 min-w-0 flex-1 basis-[200px] items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <span aria-hidden="true" className={cn("inline-flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5", status?.tone === "error" ? "text-red-600 dark:text-red-400" : status?.tone === "done" ? "text-emerald-700 dark:text-emerald-400" : "text-primary")}>
              {status?.tone === "error" ? <AlertGlyph /> : status?.tone === "done" ? <CheckGlyph /> : (model.mark ?? <SparkGlyph />)}
            </span>
            {view.status === "writing" ? (
              <ShimmerText text={status?.label ?? ""} className="truncate" />
            ) : (
              <SwapText value={status?.label} className={cn("truncate", status?.tone === "error" && "text-red-600 dark:text-red-400")}>
                {status?.label}
              </SwapText>
            )}
            <span className="truncate">· {model.name}</span>
          </span>
          <div className="flex w-full items-center gap-1 @min-[520px]:w-auto">
            <div role="group" aria-label="Detail" className="flex items-center rounded-[9px] p-0.5 shadow-[0_0_0_1px_var(--border)]">
              <Button variant="ghost" size="xs" aria-label={`Shorter: ${levelText(Math.max(1, level - 1))}`} aria-disabled={level === 1 || undefined} onClick={() => changeLevel(-1)} className={cn(level === 1 && "opacity-40")} icon={<MinusGlyph />} />
              <span className="px-1.5 text-center text-[12px] tabular-nums text-foreground">
                <Reserve values={TLDR_WORDS.map((_, i) => levelText(i + 1))} current={levelText(level)} />
              </span>
              <Button variant="ghost" size="xs" aria-label={`Longer: ${levelText(Math.min(5, level + 1))}`} aria-disabled={level === 5 || undefined} onClick={() => changeLevel(1)} className={cn(level === 5 && "opacity-40")} icon={<PlusGlyph />} />
            </div>
            <span className="flex-1" />
            <Button variant="ghost" size="sm" aria-label={copied ? "Copied" : view.mode === "brief" ? "Copy the TL;DR" : "Copy the takeaways"} aria-disabled={!canCopy || undefined} onClick={canCopy ? copy : undefined} className={cn(!canCopy && "opacity-50")} icon={copied ? <CheckGlyph /> : <CopyGlyph />} />
            <Button variant="secondary" size="sm" onClick={action.run} icon={action.glyph} aria-keyshortcuts={streaming ? "Escape" : undefined}>
              <Reserve values={["Stop", "Rewrite", "Try again"]} current={action.label} />
            </Button>
          </div>
        </footer>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {s.live}
      </p>
    </article>
  );
}

/** Reserves the width of the longest label so the button never moves under the pointer. */
function Reserve({ values, current }: { values: string[]; current: string }) {
  return (
    <span className="inline-grid text-start">
      {values.map((v) => (
        <span key={v} aria-hidden="true" className="invisible [grid-area:1/1]">
          {v}
        </span>
      ))}
      <span className="[grid-area:1/1]">{current}</span>
    </span>
  );
}

const stroke = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function PageGlyph() {
  return (
    <svg {...stroke}>
      <path d="M4 2.5h5.5L12 5v8.5H4z" />
      <path d="M6 7.5h4M6 10h4" />
    </svg>
  );
}
function CheckGlyph() {
  return (
    <svg {...stroke}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}
function AlertGlyph({ className }: { className?: string }) {
  return (
    <svg {...stroke} className={className}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.8v3.6M8 11h.01" />
    </svg>
  );
}
function CopyGlyph() {
  return (
    <svg {...stroke}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
    </svg>
  );
}
function AgainGlyph() {
  return (
    <svg {...stroke}>
      <path d="M2.8 8a5.2 5.2 0 1 0 1.6-3.8M2.8 2.5v2.8h2.8" />
    </svg>
  );
}
function StopGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="4" y="4" width="8" height="8" rx="1.5" />
    </svg>
  );
}
function MinusGlyph() {
  return (
    <svg {...stroke}>
      <path d="M4 8h8" />
    </svg>
  );
}
function PlusGlyph() {
  return (
    <svg {...stroke}>
      <path d="M4 8h8M8 4v8" />
    </svg>
  );
}
function ArrowGlyph() {
  return (
    <svg {...stroke} className="size-3">
      <path d="M8 3v10M4 9l4 4 4-4" />
    </svg>
  );
}
/** The default model mark: a neutral four-point spark. */
function SparkGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5c.4 3.3 1.6 5.6 6.5 6.5-4.9.9-6.1 3.2-6.5 6.5-.4-3.3-1.6-5.6-6.5-6.5 4.9-.9 6.1-3.2 6.5-6.5z" />
    </svg>
  );
}

export default TldrToggle;
