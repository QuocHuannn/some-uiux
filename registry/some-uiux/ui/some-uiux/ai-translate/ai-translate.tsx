"use client";
/** @registry name="ai-translate" type="ui" title="AI Translate" description="A message card that translates itself on demand. Pick a language and the translation streams in over the faded original, one sentence replacing the next. A chip names the source language, a toggle flips back to the original, and the footer says which model did the work. Right-to-left languages, cached results, cancel on switch and retry after a failure." */

/*
 * AI Translate. The paragraph is one flow of spans: the new language arrives in short chunks that fade in, and every
 * sentence that starts in the new language retires one dimmed sentence of the old text, so the paragraph turns over
 * sentence by sentence. Each request owns an AbortController; picking another language, showing the original or
 * unmounting cancels it. Finished translations are cached per text, so switching back is one crossfade. The box
 * height follows the text on a glide spring through one ResizeObserver (a width change cuts straight to the height).
 */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";

export type AiTranslateLanguageCode = "en" | "es" | "fr" | "de" | "pt" | "ja" | "ar" | "he";

export interface AiTranslateLanguage {
  code: AiTranslateLanguageCode;
  /** Name in the language itself, shown in the picker. */
  native: string;
  /** English name, used in the chip and the status line. */
  name: string;
  dir: "ltr" | "rtl";
}

export const AI_TRANSLATE_LANGUAGES: Record<AiTranslateLanguageCode, AiTranslateLanguage> = {
  en: { code: "en", native: "English", name: "English", dir: "ltr" },
  es: { code: "es", native: "Español", name: "Spanish", dir: "ltr" },
  fr: { code: "fr", native: "Français", name: "French", dir: "ltr" },
  de: { code: "de", native: "Deutsch", name: "German", dir: "ltr" },
  pt: { code: "pt", native: "Português", name: "Portuguese", dir: "ltr" },
  ja: { code: "ja", native: "日本語", name: "Japanese", dir: "ltr" },
  ar: { code: "ar", native: "العربية", name: "Arabic", dir: "rtl" },
  he: { code: "he", native: "עברית", name: "Hebrew", dir: "rtl" },
};

const DEFAULT_LANGUAGES: AiTranslateLanguageCode[] = ["en", "es", "fr", "de", "pt", "ja", "ar"];

export interface AiTranslateRequest {
  text: string;
  from: AiTranslateLanguageCode;
  to: AiTranslateLanguageCode;
  signal: AbortSignal;
}

export interface AiTranslateProps {
  /** The text in its original language. A new text clears the cached translations and shows the new original. */
  text: string;
  /** Language of `text`. Omitted: detected from the script and common words, and the chip reads Detected. */
  sourceLanguage?: AiTranslateLanguageCode;
  /** Languages in the picker, in order. The source language is always offered, marked Original. */
  languages?: AiTranslateLanguageCode[];
  /** Controlled display language. Passing the source language shows the untranslated text. Use with onValueChange. */
  value?: AiTranslateLanguageCode;
  /** Starting language when uncontrolled. Anything but the source translates on mount. */
  defaultValue?: AiTranslateLanguageCode;
  /** Fires on every language pick, including the Show original toggle. */
  onValueChange?: (language: AiTranslateLanguageCode) => void;
  /** Your translation call: resolve the whole text, or return an async iterable of deltas as the model streams. Honour the signal. */
  translate?: (request: AiTranslateRequest) => Promise<string> | AsyncIterable<string>;
  /** Translations you already have. Used when there is no `translate`; a missing language fails with retry. */
  translations?: Partial<Record<AiTranslateLanguageCode, string>>;
  /** Called once a translation has fully arrived. */
  onTranslate?: (result: { from: AiTranslateLanguageCode; to: AiTranslateLanguageCode; text: string }) => void;
  /** Called when a translation fails. Cancelled requests never call it. */
  onError?: (error: Error, request: { from: AiTranslateLanguageCode; to: AiTranslateLanguageCode }) => void;
  /** Who wrote the text. null hides the byline; the language chip stays. */
  author?: { name: string; role?: string; avatar?: string } | null;
  /** After the role in the byline, such as "Tue 08:40". */
  timestamp?: string;
  /** Which model gets credit in the footer: its mark sits before each status message, and its name shows while nothing is happening. */
  model?: { name: string; mark?: ReactNode };
  /** Adds "Simulated, nothing was sent" to announcements. Default true without `translate`. */
  simulated?: boolean;
  className?: string;
}

/* ── Pure helpers ── */

const TERMINATORS = new Set([".", "!", "?", "。", "！", "？", "؟"]);
const WIDE_TERMINATORS = new Set(["。", "！", "？"]);

/** Splits text into sentences, keeping each sentence's trailing space. Decimals such as 3.8 stay whole. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (!TERMINATORS.has(c)) continue;
    const next = text[i + 1];
    if (c === "." && /\d/.test(text[i - 1] ?? "") && /\d/.test(next ?? "")) continue;
    // Runs like "?!" or "..." end together.
    let end = i + 1;
    while (end < text.length && TERMINATORS.has(text[end])) end++;
    if (end < text.length && !WIDE_TERMINATORS.has(text[end - 1]) && !/\s/.test(text[end])) continue;
    while (end < text.length && /\s/.test(text[end])) end++;
    out.push(text.slice(start, end));
    start = end;
    i = end - 1;
  }
  if (start < text.length) out.push(text.slice(start));
  return out;
}

const STOPWORDS: [AiTranslateLanguageCode, string[]][] = [
  ["en", ["the", "and", "is", "to", "of", "you", "for", "this", "with", "are", "on", "we"]],
  ["es", ["el", "los", "las", "del", "y", "está", "por", "una", "al", "ya", "es", "muchas"]],
  ["fr", ["le", "les", "des", "est", "et", "pour", "une", "vous", "pas", "sur", "du", "avec"]],
  ["de", ["der", "die", "das", "und", "ist", "nicht", "ihr", "für", "mit", "auf", "ein", "eine"]],
  ["pt", ["os", "as", "do", "da", "dos", "das", "em", "não", "você", "vocês", "uma", "obrigado"]],
];

/** A light guess at the language of `text`: the script first, then the most common words. Falls back to English. */
export function detectLanguage(text: string): AiTranslateLanguageCode {
  if (/[\u0600-\u06FF]/.test(text)) return "ar";
  if (/[\u0590-\u05FF]/.test(text)) return "he";
  if (/[\u3040-\u30FF\u4E00-\u9FFF]/.test(text)) return "ja";
  const words = text.toLowerCase().match(/[\p{L}]+/gu) ?? [];
  let best: AiTranslateLanguageCode = "en";
  let bestScore = 0;
  for (const [code, list] of STOPWORDS) {
    const set = new Set(list);
    const score = words.reduce((n, w) => n + (set.has(w) ? 1 : 0), 0);
    if (score > bestScore) {
      best = code;
      bestScore = score;
    }
  }
  return best;
}

const WORD_PATTERN = [3, 5, 4, 6];

/**
 * The next chunk to show from `pending`: 3 to 6 whole words (10 characters for Japanese). Before the source has
 * finished, only whole words leave the buffer. Returns the chunk length, 0 to wait.
 */
export function nextChunkLength(pending: string, lang: AiTranslateLanguageCode, turn: number, finished: boolean): number {
  if (!pending) return 0;
  if (lang === "ja") return finished ? Math.min(10, pending.length) : pending.length >= 10 ? 10 : 0;
  const want = WORD_PATTERN[turn % WORD_PATTERN.length];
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
  return finished ? pending.length : end;
}

const lang = (code: AiTranslateLanguageCode) => AI_TRANSLATE_LANGUAGES[code];

/* ── Component ── */

interface Job {
  id: number;
  to: AiTranslateLanguageCode;
  /** The text on screen when the job started, retired sentence by sentence. */
  old: { lang: AiTranslateLanguageCode; text: string };
  chunks: string[];
}

interface State {
  key: string;
  text: string;
  view: { lang: AiTranslateLanguageCode; text: string; swap: number };
  cache: Partial<Record<AiTranslateLanguageCode, string>>;
  job: Job | null;
  error: { to: AiTranslateLanguageCode; message: string } | null;
  live: string;
  nextJob: number;
  /** The last language other than the original, for Show translation. */
  lastTarget: AiTranslateLanguageCode | null;
}

const DEFAULT_MODEL = { name: "Lumen Swift 2" };

export function AiTranslate({
  text,
  sourceLanguage,
  languages = DEFAULT_LANGUAGES,
  value,
  defaultValue,
  onValueChange,
  translate,
  translations,
  onTranslate,
  onError,
  author,
  timestamp,
  model = DEFAULT_MODEL,
  simulated = !translate,
  className,
}: AiTranslateProps) {
  const source = sourceLanguage ?? detectLanguage(text);
  const options = languages.includes(source) ? languages : [source, ...languages];
  const [internal, setInternal] = useState<AiTranslateLanguageCode>(defaultValue ?? source);
  const requested = value ?? internal;
  const [attempt, setAttempt] = useState(0);
  const suffix = simulated ? " Simulated, nothing was sent." : "";

  // The request (text, language, attempt) is folded into state during render, so a change starts its job in the same pass.
  const key = `${requested}\u0000${attempt}\u0000${text}`;
  const [state, setState] = useState<State>(() => ({ key: "", text, view: { lang: source, text, swap: 0 }, cache: {}, job: null, error: null, live: "", nextJob: 1, lastTarget: null }));
  let s = state;
  if (s.key !== key) {
    const fresh = s.text !== text;
    const prior: State = fresh ? { ...s, text, view: { lang: source, text, swap: s.view.swap + 1 }, cache: {}, job: null, error: null, lastTarget: null } : s;
    const base: State = requested !== source ? { ...prior, lastTarget: requested } : prior;
    const firstRender = s.key === "";
    if (requested === source) {
      const changed = base.view.lang !== source || base.job !== null;
      s = { ...base, key, job: null, error: null, view: changed ? { lang: source, text, swap: base.view.swap + 1 } : base.view, live: changed && !firstRender ? `Showing the original in ${lang(source).name}.` : base.live };
    } else if (base.cache[requested] !== undefined) {
      s = { ...base, key, job: null, error: null, view: { lang: requested, text: base.cache[requested]!, swap: base.view.swap + 1 }, live: `Showing the ${lang(requested).name} translation.` };
    } else {
      s = { ...base, key, error: null, nextJob: base.nextJob + 1, job: { id: base.nextJob, to: requested, old: { lang: base.view.lang, text: base.view.text }, chunks: [] }, live: `Translating to ${lang(requested).name}.${suffix}` };
    }
    setState(s);
  }
  const { view, job, error, lastTarget } = s;

  // Latest callbacks for the running job, so a parent re-render never restarts it.
  const latest = useRef({ translate, translations, onTranslate, onError, source, suffix, text });
  useEffect(() => {
    latest.current = { translate, translations, onTranslate, onError, source, suffix, text };
  });

  const jobId = job?.id ?? 0;
  const jobTo = job?.to;
  useEffect(() => {
    if (!jobId || !jobTo) return;
    const ctl = new AbortController();
    const { signal } = ctl;
    const { translate: call, translations: ready, source: from, text: original } = latest.current;
    let pending = "";
    let shown = "";
    let finished = false;
    let turn = 0;
    const wait = (ms: number) => new Promise<void>((resolve, reject) => {
      const t = setTimeout(resolve, ms);
      signal.addEventListener("abort", () => { clearTimeout(t); reject(signal.reason); }, { once: true });
    });

    const fail = (err: unknown) => {
      if (signal.aborted) return;
      clearInterval(timer);
      const e = err instanceof Error ? err : new Error(String(err));
      setState((prev) => (prev.job?.id !== jobId ? prev : { ...prev, job: null, error: { to: jobTo, message: e.message }, live: `Couldn't translate to ${lang(jobTo).name}. ${e.message}` }));
      latest.current.onError?.(e, { from, to: jobTo });
    };

    const finish = () => {
      clearInterval(timer);
      const full = shown.trim();
      setState((prev) => (prev.job?.id !== jobId ? prev : { ...prev, job: null, cache: { ...prev.cache, [jobTo]: full }, view: { lang: jobTo, text: full, swap: prev.view.swap }, live: `Translated to ${lang(jobTo).name} from ${lang(from).name}.${latest.current.suffix}` }));
      latest.current.onTranslate?.({ from, to: jobTo, text: full });
    };

    // One drain every 34ms moves the next chunk from the buffer onto the screen.
    const tick = () => {
      const n = nextChunkLength(pending, jobTo, turn, finished);
      if (n > 0) {
        const chunk = pending.slice(0, n);
        pending = pending.slice(n);
        shown += chunk;
        turn++;
        setState((prev) => (prev.job?.id !== jobId ? prev : { ...prev, job: { ...prev.job, chunks: [...prev.job.chunks, chunk] } }));
      }
      if (finished && !pending) finish();
    };
    const timer = setInterval(tick, 34);

    (async () => {
      const result = call ? call({ text: original, from, to: jobTo, signal }) : wait(280).then(() => {
        const ready1 = ready?.[jobTo];
        if (ready1 === undefined) throw new Error(`No ${lang(jobTo).name} version is available yet.`);
        return ready1;
      });
      if (typeof (result as AsyncIterable<string>)[Symbol.asyncIterator] === "function") {
        for await (const delta of result as AsyncIterable<string>) {
          if (signal.aborted) return;
          pending += delta;
        }
      } else {
        pending += await (result as Promise<string>);
      }
      if (signal.aborted) return;
      if (!pending.trim() && !shown) throw new Error("The model returned an empty translation.");
      finished = true;
    })().catch(fail);

    return () => {
      ctl.abort();
      clearInterval(timer);
    };
  }, [jobId, jobTo]);

  // Height follows the text on a glide spring; a width change (window resize) cuts straight to the new height.
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i || typeof ResizeObserver === "undefined") return;
    let width = -1;
    const spring: SpringHandle = createSpring(i.offsetHeight, { onUpdate: (v) => (o.style.height = `${v}px`) });
    o.style.height = `${i.offsetHeight}px`;
    const ro = new ResizeObserver(() => {
      const h = i.offsetHeight;
      const w = i.offsetWidth;
      if (w !== width) {
        width = w;
        spring.jump(h);
        o.style.height = `${h}px`;
      } else spring.set(h);
    });
    ro.observe(i);
    return () => {
      ro.disconnect();
      spring.stop();
    };
  }, []);

  const pick = (code: AiTranslateLanguageCode) => {
    if (code === requested && error?.to === code) {
      setAttempt((n) => n + 1);
      return;
    }
    if (value === undefined) setInternal(code);
    onValueChange?.(code);
  };

  const showingOriginal = requested === source;
  const toggleTarget = showingOriginal ? lastTarget : source;
  const retry = () => setAttempt((n) => n + 1);

  // The paragraph: settled text, or the stream with the old sentences it has not replaced yet.
  const streaming = job !== null;
  const newText = streaming ? job.chunks.join("") : "";
  const oldSentences = streaming ? splitSentences(job.old.text) : [];
  const started = streaming ? splitSentences(newText).length : 0;
  const oldRest = oldSentences.slice(started).join("");
  const paraLang = streaming ? (job.chunks.length ? job.to : job.old.lang) : view.lang;

  const status: { tone: "idle" | "busy" | "error"; label: string } = streaming
    ? { tone: "busy", label: `Translating to ${lang(job.to).name}` }
    : error
      ? { tone: "error", label: "Couldn't translate" }
      : view.lang !== source
        ? { tone: "idle", label: `Translated from ${lang(source).name}` }
        : lastTarget
          ? { tone: "idle", label: "Showing original" }
          : { tone: "idle", label: model.name };

  const items = options.map((code) => ({
    id: code,
    label: <span lang={code} dir={lang(code).dir}>{lang(code).native}</span>,
    textValue: lang(code).native,
    description: code === source ? "Original" : code === error?.to ? "Failed, pick to retry" : undefined,
    kind: "radio" as const,
    checked: code === requested,
  }));

  return (
    <section aria-label={author ? `Message from ${author.name}` : "Translatable message"} className={cn("@container w-full max-w-[620px] rounded-[14px] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_var(--border)] @min-[420px]:p-5", className)}>
      <MotionStyle />
      <div className="flex min-w-0 items-start gap-3">
        {author ? (
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Avatar label={author.name} src={author.avatar} shape="circle" size="md" decorative />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-medium leading-5">{author.name}</p>
              {(author.role || timestamp) && <p className="truncate text-[12px] leading-4 text-muted-foreground">{[author.role, timestamp].filter(Boolean).join(" · ")}</p>}
            </div>
          </div>
        ) : (
          <div className="flex-1" />
        )}
        <span className="inline-flex h-6 max-w-[45%] shrink-0 items-center gap-1 truncate rounded-full px-2.5 text-[12px] shadow-[0_0_0_1px_var(--border)]">
          <span className="text-muted-foreground @max-[379px]:hidden">{sourceLanguage ? "Written in" : "Detected"}</span>
          <span className="truncate font-medium">{lang(source).name}</span>
        </span>
      </div>

      <div ref={outer} className="mt-3 overflow-hidden">
        <div ref={inner} className="pb-px">
          <p
            key={streaming ? `job-${job.id}` : `view-${view.swap}`}
            lang={paraLang}
            dir={lang(paraLang).dir}
            aria-busy={streaming || undefined}
            className={cn("whitespace-pre-line text-pretty break-words text-[15px] leading-[1.6]", !streaming && view.swap > 0 && "animate-[su-ai-translate-swap_160ms_var(--su-ease-out)_both] motion-reduce:animate-none")}
          >
            {streaming ? (
              <>
                {job.chunks.map((c, i) => (
                  <span key={i} className="animate-[su-ai-translate-chunk_140ms_ease-out_both] motion-reduce:animate-none">
                    {c}
                  </span>
                ))}
                {oldRest && (
                  <span lang={job.old.lang} dir={lang(job.old.lang).dir} className="animate-[su-ai-translate-dim_200ms_ease-out_both] motion-reduce:animate-none motion-reduce:opacity-45">
                    {oldRest}
                  </span>
                )}
              </>
            ) : (
              view.text
            )}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Menu
          aria-label="Translate to"
          items={items}
          onSelect={(item) => pick(item.id as AiTranslateLanguageCode)}
          trigger={
            <Button variant="secondary" size="sm" aria-label={`${lang(requested).native}, translate to another language`} icon={<TranslateGlyph />} iconRight={<ChevronGlyph />}>
              <Reserve values={options.map((c) => lang(c).native)} current={lang(requested).native} />
            </Button>
          }
        />
        <Button variant="secondary" size="sm" disabled={!toggleTarget} aria-pressed={showingOriginal && lastTarget !== null} onClick={() => toggleTarget && pick(toggleTarget)}>
          <Reserve values={["Show original", "Show translation"]} current={showingOriginal && lastTarget ? "Show translation" : "Show original"} />
        </Button>
        <div className="flex min-h-7 w-full min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground @min-[470px]:ml-auto @min-[470px]:w-auto">
          {status.tone === "error" ? (
            <>
              <WarningGlyph className="size-3.5 shrink-0 text-destructive" />
              <SwapText value={status.label} className="truncate text-foreground">
                {status.label}
              </SwapText>
              <Button variant="ghost" size="xs" onClick={retry} title={error?.message} icon={<RetryGlyph />}>
                Retry
              </Button>
            </>
          ) : (
            <>
              <span aria-hidden="true" className={cn("inline-flex size-3.5 shrink-0 items-center justify-center text-primary [&_svg]:size-3.5", status.tone === "busy" && "animate-[su-ai-translate-mark_1.1s_ease-in-out_infinite] motion-reduce:animate-none")}>
                {model.mark ?? <SparkGlyph />}
              </span>
              <SwapText value={status.label} className="truncate">
                {status.label}
              </SwapText>
            </>
          )}
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {s.live}
      </p>
    </section>
  );
}

/** Reserves the width of the longest label so the control never moves under the pointer. */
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

function TranslateGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3.5h6M5 2v1.5M3.5 3.5c.4 2.2 2 4 4 5M6.5 3.5c-.4 2.4-2 4.6-4.5 5.8" />
      <path d="M8.5 14l2.5-6 2.5 6M9.3 12.2h3.4" />
    </svg>
  );
}

function ChevronGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 6.5L8 10l3.5-3.5" />
    </svg>
  );
}

function WarningGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.8v3.6M8 11h.01" />
    </svg>
  );
}

function RetryGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.8 8a5.2 5.2 0 1 0 1.6-3.8M2.8 2.5v2.8h2.8" />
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
