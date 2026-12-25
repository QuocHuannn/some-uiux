"use client";
/** @registry name="grounded-answer" type="ui" title="Grounded Answer" description="An AI answer wired to its sources: markers that light up their sentence and source, a source preview card, quoted passages that unfold with the shared words marked, and a line that says how much of the answer is backed." */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { groupParagraphs, markShared, numberSources, siteOf, type GroundedCite, type GroundedSentence, type GroundedSource } from "./grounded-answer-utils";

export type { GroundedCite, GroundedSentence, GroundedSource } from "./grounded-answer-utils";

export interface GroundedAnswerProps {
  /** { id, text, cites?: { source, quote? }[], paragraph? }. Append and grow them while streaming; markers appear once a sentence is complete. */
  sentences: GroundedSentence[];
  /** { id, title, url?, site?, date?, snippet? }. Numbered in order of first citation. */
  sources: GroundedSource[];
  /** Streaming shows a caret after the last sentence and says "backed so far"; words that land resolve in from a light blur and the answer grows on a spring. Default "done". */
  status?: "streaming" | "done";
  /** sm sets the answer in 13.5px for a side panel or a card. Default "md". */
  size?: "sm" | "md";
  /** Shown above the answer. */
  question?: ReactNode;
  /** When a source chip is opened. */
  onOpenSource?: (source: GroundedSource) => void;
  /** Start with one citation open: its quote unfolded and its sentence and source lit. */
  defaultOpen?: { sentence: string; source: string };
  className?: string;
}

type Pick = { sentence?: string; source: string };


/** A small card that previews a source next to the marker it belongs to. Fixed to the viewport, in a portal, so no clipping ancestor cuts it. */
function Preview({ anchor, source, n, id, text }: { anchor: HTMLElement; source: GroundedSource; n: number; id: string; text?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect();
    const w = ref.current?.offsetWidth ?? 288;
    const h = ref.current?.offsetHeight ?? 120;
    const x = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), window.innerWidth - w - 8);
    const above = r.top - h - 8 >= 8;
    setAt({ x, y: above ? r.top - h - 8 : r.bottom + 8 });
  }, [anchor]);
  const site = siteOf(source);
  return createPortal(
    <div
      ref={ref}
      id={id}
      role="tooltip"
      style={{ position: "fixed", left: at?.x ?? 0, top: at?.y ?? 0, visibility: at ? "visible" : "hidden" }}
      className={cn(
        "pointer-events-none z-[60] w-72 max-w-[calc(100vw-1rem)] rounded-xl bg-popover p-3 text-[13px] text-popover-foreground animate-[su-fade-in_var(--su-dur-fast)_var(--su-ease-out)_both]",
        "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)]",
      )}
    >
      <div className="grid gap-1.5 text-left">
        <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <span className="truncate">{[site, source.date].filter(Boolean).join(" · ")}</span>
          <span className="ml-auto shrink-0 font-mono tabular-nums">{n}</span>
        </div>
        <div className="text-[13px] leading-snug font-medium">{source.title}</div>
        {text && <div className="text-[12.5px] leading-snug text-muted-foreground">{text}</div>}
      </div>
    </div>,
    document.body,
  );
}

function Marker({
  n,
  source,
  cite,
  sentenceId,
  active,
  expanded,
  onLight,
  onToggle,
  onOpenSource,
}: {
  n: number;
  source: GroundedSource;
  cite: GroundedCite;
  sentenceId: string;
  active: boolean;
  expanded: boolean;
  onLight: (pick: Pick | null) => void;
  onToggle: () => void;
  onOpenSource?: (source: GroundedSource) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  /** The marker the preview card is open on, null while closed. */
  const [card, setCard] = useState<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();
  const hasQuote = Boolean(cite.quote);
  const show = (delay: number) => {
    onLight({ sentence: sentenceId, source: source.id });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCard(ref.current), delay);
  };
  const hide = () => {
    onLight(null);
    clearTimeout(timer.current);
    setCard(null);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-expanded={hasQuote ? expanded : undefined}
        aria-label={`Source ${n}: ${source.title}${hasQuote ? `, ${expanded ? "hide" : "show"} the quote` : ""}`}
        aria-describedby={card ? id : undefined}
        onPointerEnter={() => show(160)}
        onPointerLeave={hide}
        onFocus={(e) => show(e.currentTarget.matches(":focus-visible") ? 0 : 1e9)}
        onBlur={hide}
        onKeyDown={(e) => {
          if (e.key === "Escape") setCard(null);
        }}
        onClick={() => {
          if (hasQuote) onToggle();
          else if (onOpenSource) onOpenSource(source);
          else if (source.url) window.open(source.url, "_blank", "noopener,noreferrer");
        }}
        className={cn(
          "relative -top-px mx-0.5 inline-grid h-[18px] min-w-[18px] place-items-center rounded-[6px] px-1 align-middle font-mono text-[13px] leading-none transition-colors ease-(--su-ease-out) duration-(--su-dur-fast) pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5",
          active ? `bg-[color-mix(in_srgb,var(--su-accent,#6366f1)_22%,transparent)] text-foreground` : "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] text-muted-foreground hover:text-foreground",
          focusRing,
        )}
      >
        {n}
      </button>
      {card && <Preview anchor={card} source={source} n={n} id={id} text={source.snippet ?? cite.quote} />}
    </>
  );
}

type WordDelays = Map<string, (number | null)[]>;

/**
 * Per sentence, each word's entrance delay, fixed when the word first lands (null: it was there before streaming).
 * Words keep the same style once mounted, so only new ones resolve in, one after another within their chunk.
 * Returns `prev` itself when no word landed and no sentence left.
 */
function wordDelays(prev: WordDelays, sentences: GroundedSentence[], streaming: boolean): WordDelays {
  const next: WordDelays = new Map();
  for (const s of sentences) {
    const n = s.text.split(/(\s+)/).length;
    const had = prev.get(s.id) ?? [];
    next.set(s.id, had.length >= n ? had : [...had, ...Array.from({ length: n - had.length }, (_, k) => (streaming ? Math.min(14, k / 2) * 32 : null))]);
  }
  return next.size === prev.size && [...next].every(([id, list]) => prev.get(id) === list) ? prev : next;
}

/** An AI answer wired to its sources, sentence by sentence. */
export function GroundedAnswer({ sentences, sources, status = "done", size = "md", question, onOpenSource, defaultOpen, className }: GroundedAnswerProps) {
  const streaming = status === "streaming";
  const sm = size === "sm";
  const [words, setWords] = useState<WordDelays>(() => wordDelays(new Map(), sentences, streaming));
  const enter = wordDelays(words, sentences, streaming);
  if (enter !== words) setWords(enter);
  /** The answer's height follows its content on a spring while streaming, so what sits under it glides. */
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    if (!streaming || prefersReducedMotion()) {
      spring.current?.stop();
      spring.current = null;
      o.style.height = "";
      return;
    }
    const h = createSpring(i.offsetHeight, { onUpdate: (v) => (o.style.height = `${v}px`) });
    spring.current = h;
    o.style.height = `${i.offsetHeight}px`;
    const ro = new ResizeObserver(() => h.set(i.offsetHeight));
    ro.observe(i);
    return () => {
      ro.disconnect();
      h.stop();
      if (!streaming) o.style.height = "";
    };
  }, [streaming]);
  const [hover, setHover] = useState<Pick | null>(null);
  const [open, setOpen] = useState<{ sentence: string; source: string } | null>(defaultOpen ?? null);
  // The quote of the last open citation stays mounted while it folds away.
  const [kept, setKept] = useState<{ sentence: string; source: string } | null>(defaultOpen ?? null);
  const byId = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const nums = useMemo(() => numberSources(sentences, sources, !streaming), [sentences, sources, streaming]);
  const paragraphs = useMemo(() => groupParagraphs(sentences), [sentences]);
  const last = sentences[sentences.length - 1];

  const toggle = (sentence: string, source: string) => {
    const same = open?.sentence === sentence && open.source === source;
    const next = same ? null : { sentence, source };
    setOpen(next);
    if (next) setKept(next);
  };

  // What is lit: the hovered or focused marker or chip, else the open citation.
  const focus: Pick | null = hover ?? (open ? { sentence: open.sentence, source: open.source } : null);
  const litSource = focus?.source;
  const litSentences = new Set<string>();
  if (focus?.sentence) litSentences.add(focus.sentence);
  else if (focus) for (const s of sentences) if (s.cites?.some((c) => c.source === focus.source)) litSentences.add(s.id);

  const complete = streaming ? sentences.slice(0, -1) : sentences;
  const backed = complete.filter((s) => s.cites?.some((c) => byId.has(c.source))).length;
  const line = streaming ? `${backed} of ${complete.length} sentence${complete.length === 1 ? "" : "s"} backed so far` : `${backed} of ${complete.length} sentence${complete.length === 1 ? "" : "s"} backed by a source`;
  const ordered = useMemo(() => [...nums.entries()].sort((a, b) => a[1] - b[1]).map(([id, n]) => ({ n, source: byId.get(id)! })), [nums, byId]);

  const quoteFor = (pick: { sentence: string; source: string } | null) => {
    if (!pick) return null;
    const sentence = sentences.find((s) => s.id === pick.sentence);
    const cite = sentence?.cites?.find((c) => c.source === pick.source);
    const source = byId.get(pick.source);
    if (!sentence || !cite?.quote || !source) return null;
    return { sentence, cite, source, n: nums.get(source.id) ?? 0 };
  };
  const shown = quoteFor(kept);

  return (
    <section aria-label="Answer with sources" className={cn("w-full", className)}>
      <style>{`@keyframes su-ga-word{from{opacity:.25;filter:blur(4px)}to{opacity:1;filter:none}}@media (prefers-reduced-motion:reduce){.su-ga-word{animation:none!important}}`}</style>
      {question && <p className={cn("font-semibold text-foreground", sm ? "mb-2 text-[13.5px]" : "mb-3 text-[15px]")}>{question}</p>}
      <div ref={outer} className={cn(streaming && "overflow-hidden")}>
      <div ref={inner} aria-busy={streaming} className={cn("text-foreground/90", sm ? "text-[13.5px] leading-[1.7]" : "text-[15px] leading-[1.75]")}>
        {paragraphs.map((para, pi) => {
          const holdsQuote = shown && para.some((s) => s.id === shown.sentence.id);
          return (
            <div key={para[0]!.id}>
              <p className={pi > 0 ? "mt-3" : undefined}>
                {para.map((s, si) => {
                  const markers = !(streaming && s === last) ? (s.cites ?? []).filter((c) => byId.has(c.source)) : [];
                  return (
                    <span key={s.id}>
                      {si > 0 && " "}
                      <span data-sentence={s.id} className={cn("rounded-[4px] transition-colors ease-(--su-ease-out) duration-(--su-dur-fast) [box-decoration-break:clone]", litSentences.has(s.id) && `bg-[color-mix(in_srgb,var(--su-accent,#6366f1)_12%,transparent)]`)}>
                        {s.text.split(/(\s+)/).map((w, wi) => {
                          const delay = enter.get(s.id)?.[wi];
                          return delay != null && w.trim() ? (
                            <span key={wi} className="su-ga-word" style={{ animation: `su-ga-word 360ms var(--su-ease-out) ${delay}ms both` }}>
                              {w}
                            </span>
                          ) : (
                            <span key={wi}>{w}</span>
                          );
                        })}
                      </span>
                      {markers.map((c) => {
                        const source = byId.get(c.source)!;
                        return (
                          <Marker
                            key={c.source}
                            n={nums.get(c.source) ?? 0}
                            source={source}
                            cite={c}
                            sentenceId={s.id}
                            active={litSource === c.source}
                            expanded={open?.sentence === s.id && open.source === c.source}
                            onLight={setHover}
                            onToggle={() => toggle(s.id, c.source)}
                            onOpenSource={onOpenSource}
                          />
                        );
                      })}
                    </span>
                  );
                })}
                {streaming && pi === paragraphs.length - 1 && <span aria-hidden="true" className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] rounded-full bg-[color:var(--su-accent,#6366f1)] motion-safe:animate-pulse" />}
              </p>
              {holdsQuote && shown && (
                <div data-state={open ? "open" : "closed"} className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-(--su-dur) ease-(--su-ease-out) data-[state=open]:grid-rows-[1fr] motion-reduce:transition-none">
                  <div className="min-h-0 overflow-hidden">
                    <div className={cn("transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", open ? "opacity-100 delay-[40ms]" : "opacity-0")}>
                      <figure className="relative my-2 rounded-[8px] bg-[color-mix(in_srgb,var(--foreground)_3.5%,transparent)] py-2 pr-3 pl-6">
                        <span aria-hidden="true" className="absolute top-1 left-2 font-serif text-[22px] leading-none text-muted-foreground/60">“</span>
                        <blockquote className={cn("leading-relaxed text-muted-foreground", sm ? "text-[13px]" : "text-[14px]")}>
                          {markShared(shown.cite.quote!, shown.sentence.text).map((p, i) =>
                            p.marked ? (
                              <mark key={i} className={`rounded-[3px] bg-[color-mix(in_srgb,var(--su-accent,#6366f1)_18%,transparent)] px-px text-foreground`}>
                                {p.text}
                              </mark>
                            ) : (
                              <span key={i}>{p.text}</span>
                            ),
                          )}
                        </blockquote>
                        <figcaption className="mt-1 text-[12.5px] text-muted-foreground">
                          [{shown.n}] {shown.source.title}
                          {siteOf(shown.source) && ` · ${siteOf(shown.source)}`}
                        </figcaption>
                      </figure>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      </div>

      {ordered.length > 0 && (
        <ul aria-label="Sources" className={cn("flex flex-wrap gap-1.5", sm ? "mt-3" : "mt-4")}>
          {ordered.map(({ n, source }) => {
            const lit = litSource === source.id;
            const cls = cn(
              "inline-flex items-center gap-1.5 rounded-full transition-[background-color,box-shadow] ease-(--su-ease-out) duration-(--su-dur-fast)",
              sm ? "h-6 px-2 text-[12px] pointer-coarse:h-8" : "h-7 px-2.5 text-[13px] pointer-coarse:h-9",
              lit ? `bg-[color-mix(in_srgb,var(--su-accent,#6366f1)_12%,var(--card))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--su-accent,#6366f1)_45%,transparent)]` : "bg-card shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)]",
              focusRing,
            );
            const body = (
              <>
                <span className="font-mono text-[11px] text-muted-foreground">{n}</span>
                <span className="max-w-[14rem] truncate">{siteOf(source) || source.title}</span>
              </>
            );
            const light = { onPointerEnter: () => setHover({ source: source.id }), onPointerLeave: () => setHover(null), onFocus: () => setHover({ source: source.id }), onBlur: () => setHover(null) };
            return (
              <li key={source.id}>
                {source.url ? (
                  <a
                    href={safeHref(source.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!onOpenSource) return;
                      e.preventDefault();
                      onOpenSource(source);
                    }}
                    className={cls}
                    {...light}
                  >
                    {body}
                  </a>
                ) : (
                  <button type="button" onClick={() => onOpenSource?.(source)} className={cls} {...light}>
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {complete.length > 0 && (
        <div className={cn("flex items-center gap-3 text-muted-foreground", sm ? "mt-3 text-[12px]" : "mt-4 text-[13px]")}>
          <span aria-hidden="true" className="h-1 w-24 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]">
            <span className={`block h-full origin-left rounded-full bg-[color-mix(in_srgb,var(--su-accent,#6366f1)_70%,var(--foreground))] transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none`} style={{ transform: `scaleX(${complete.length ? backed / complete.length : 0})` }} />
          </span>
          <span aria-hidden={streaming || undefined}>{line}</span>
          <span aria-live="polite" className="sr-only">
            {streaming ? "" : line}
          </span>
        </div>
      )}
    </section>
  );
}

export default GroundedAnswer;
