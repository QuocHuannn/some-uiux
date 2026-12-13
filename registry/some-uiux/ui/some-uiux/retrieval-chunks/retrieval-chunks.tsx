"use client";
/** @registry name="retrieval-chunks" type="ui" title="Retrieval Chunks" description="What retrieval found for a query: ranked passages with source, place and score meter, the query's words marked, and the passages under the threshold folded away." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/retrieval-chunks.tsx @37792a4. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface RetrievalChunk {
  id: string;
  /** The document the passage came from. */
  source: string;
  /** Where in it: "p. 4", "§ Retries", "L120-148". */
  locator?: string;
  /** Similarity or rerank score, 0 to 1. */
  score: number;
  text: string;
  /** Opens the passage in its document. */
  href?: string;
}

export interface RetrievalChunksProps {
  /** What was searched for. Its words are marked in the passages. */
  query: string;
  /** In any order; they are ranked by score. While searching, append them as they arrive. */
  chunks: RetrievalChunk[];
  /** Searching shows the live line and keeps the summary for later. Default "done". */
  status?: "searching" | "done";
  /** Passages under this score are folded away as not used. Default 0.5. */
  threshold?: number;
  /** Mark the query's words in the passages. Default true. */
  highlight?: boolean;
  /** A click on a passage's source. Without it a passage with an href opens it in a new tab. */
  onOpenChunk?: (chunk: RetrievalChunk) => void;
  /** Heading above the query. */
  title?: ReactNode;
  className?: string;
}

const STOP: Record<string, true> = Object.fromEntries(
  "the and for with that this from into are was what how why does can our you your of to in on is it do we be or at by".split(" ").map((w) => [w, true]),
);

/** The query's words worth marking: three letters or more, no stop words. */
export function queryTerms(query: string): string[] {
  const words = query.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? [];
  return [...new Set(words.filter((w) => w.length > 2 && STOP[w] !== true))];
}

/** Splits text into plain and marked runs; a term matches at the start of a word, so "retry" marks "retried" only as far as it goes. */
export function markTerms(text: string, terms: string[]): { text: string; marked: boolean }[] {
  if (!terms.length) return [{ text, marked: false }];
  const esc = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length);
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${esc.join("|")})`, "giu");
  const out: { text: string; marked: boolean }[] = [];
  let at = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > at) out.push({ text: text.slice(at, i), marked: false });
    out.push({ text: m[0], marked: true });
    at = i + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), marked: false });
  return out;
}

const fmt = (n: number) => n.toFixed(2);

function Passage({ chunk, rank, terms, used, onOpenChunk }: { chunk: RetrievalChunk; rank: number; terms: string[]; used: boolean; onOpenChunk?: (chunk: RetrievalChunk) => void }) {
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const parts = useMemo(() => markTerms(chunk.text, terms), [chunk.text, terms]);
  // Offer "Show more" only when the clamp actually cuts the passage.
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || open) return;
    const measure = () => setClamped(el.scrollHeight - el.clientHeight > 1);
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [open, chunk.text]);
  const pct = Math.round(Math.min(1, Math.max(0, chunk.score)) * 100);
  const sourceCls = cn("min-w-0 truncate rounded-[4px] text-[13.5px] font-medium", focusRing);
  return (
    <li
      className={cn(
        "rounded-xl border bg-card px-3.5 py-3 motion-safe:animate-[su-rise_var(--su-dur-slow)_var(--su-ease-out)_both,su-fade-in_var(--su-dur-slow)_var(--su-ease-out)_both]",
        !used && "bg-transparent",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="grid size-5 flex-none place-items-center rounded-md bg-muted font-mono text-[11px] tabular-nums text-muted-foreground">
          {rank}
        </span>
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          {onOpenChunk ? (
            <button type="button" onClick={() => onOpenChunk(chunk)} className={cn(sourceCls, "text-left hover:underline hover:underline-offset-4")}>
              {chunk.source}
            </button>
          ) : chunk.href ? (
            <a href={safeHref(chunk.href)} target="_blank" rel="noopener noreferrer" className={cn(sourceCls, "hover:underline hover:underline-offset-4")}>
              {chunk.source}
            </a>
          ) : (
            <span className={sourceCls}>{chunk.source}</span>
          )}
          {chunk.locator && <span className="flex-none font-mono text-[11px] text-muted-foreground">{chunk.locator}</span>}
        </div>
        <span className="flex flex-none items-center gap-2">
          <span
            role="meter"
            aria-label={`${chunk.source}, relevance`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`${fmt(chunk.score)} of 1.00`}
            className="hidden h-1 w-12 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)] min-[420px]:block"
          >
            <span
              className={cn("block h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", used ? "bg-[color-mix(in_srgb,var(--su-accent,var(--color-indigo-500))_75%,var(--foreground))]" : "bg-muted-foreground/50")}
              style={{ transform: `scaleX(${pct / 100})` }}
            />
          </span>
          <span aria-hidden="true" className={cn("w-8 text-right font-mono text-[11.5px] tabular-nums", used ? "text-foreground" : "text-muted-foreground")}>
            {fmt(chunk.score)}
          </span>
          {/* The meter is hidden on narrow screens; the score is still read there. */}
          <span className="sr-only min-[420px]:hidden">relevance {fmt(chunk.score)} of 1.00</span>
        </span>
      </div>
      <p ref={textRef} id={`${id}-text`} className={cn("mt-1.5 pl-[30px] text-[13px] leading-relaxed text-muted-foreground", !open && "line-clamp-2")}>
        {parts.map((p, i) =>
          p.marked ? (
            <mark key={i} className="rounded-[3px] bg-[color-mix(in_srgb,var(--su-accent,var(--color-indigo-500))_16%,transparent)] px-px text-foreground">
              {p.text}
            </mark>
          ) : (
            <span key={i}>{p.text}</span>
          ),
        )}
      </p>
      {(clamped || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-text`}
          onClick={() => setOpen((o) => !o)}
          className={cn("mt-1 ml-[30px] rounded-[4px] text-[12.5px] font-medium text-muted-foreground hover:text-foreground pointer-coarse:py-1.5", focusRing)}
        >
          {open ? "Show less" : "Show more"}
        </button>
      )}
    </li>
  );
}

/** What retrieval found for a query: ranked passages with their source, place and score, the unused ones folded away. */
export function RetrievalChunks({ query, chunks, status = "done", threshold = 0.5, highlight = true, onOpenChunk, title, className }: RetrievalChunksProps) {
  const searching = status === "searching";
  const ranked = useMemo(() => [...chunks].sort((a, b) => b.score - a.score), [chunks]);
  const used = ranked.filter((c) => c.score >= threshold);
  const unused = ranked.filter((c) => c.score < threshold);
  const terms = useMemo(() => (highlight ? queryTerms(query) : []), [highlight, query]);
  const [showUnused, setShowUnused] = useState(false);
  const id = useId();

  const summary = searching
    ? `Searching… ${chunks.length} ${chunks.length === 1 ? "passage" : "passages"} so far`
    : chunks.length === 0
      ? "Nothing matched"
      : `${used.length} of ${chunks.length} ${chunks.length === 1 ? "passage" : "passages"} above ${fmt(threshold)}`;

  return (
    <section aria-labelledby={`${id}-q`} aria-busy={searching} data-slot="retrieval-chunks" className={cn("w-full", className)}>
      {title && <p className="mb-2 text-[13px] font-semibold">{title}</p>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p id={`${id}-q`} className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-[13px]">
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-3.5 flex-none text-muted-foreground">
            <circle cx="7" cy="7" r="4.25" />
            <path d="m10.25 10.25 3 3" />
          </svg>
          <span className="sr-only">Search: </span>
          <span className="min-w-0 truncate">{query}</span>
        </p>
        <p className="inline-flex items-center gap-2 text-[12.5px] text-muted-foreground">
          {searching && (
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inset-0 rounded-full bg-[color:var(--su-accent,var(--color-indigo-500))] opacity-60 motion-safe:animate-ping" />
              <span className="relative size-2 rounded-full bg-[color:var(--su-accent,var(--color-indigo-500))]" />
            </span>
          )}
          <span aria-hidden={searching || undefined}>{summary}</span>
        </p>
        <span aria-live="polite" className="sr-only">
          {searching ? "" : summary}
        </span>
      </div>

      {used.length > 0 && (
        <ol aria-label="Passages used" className="mt-3 grid gap-2">
          {used.map((c, i) => (
            <Passage key={c.id} chunk={c} rank={i + 1} terms={terms} used onOpenChunk={onOpenChunk} />
          ))}
        </ol>
      )}

      {searching && used.length === 0 && (
        <div aria-hidden="true" className="mt-3 grid gap-2">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-xl border px-3.5 py-3">
              <div className="h-3 w-2/5 rounded bg-muted motion-safe:animate-pulse" />
              <div className="mt-2.5 h-2.5 w-full rounded bg-muted/70 motion-safe:animate-pulse" />
              <div className="mt-1.5 h-2.5 w-4/5 rounded bg-muted/70 motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {unused.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            aria-expanded={showUnused}
            aria-controls={`${id}-unused`}
            onClick={() => setShowUnused((s) => !s)}
            className={cn("flex w-full items-center gap-2 rounded-md py-1 text-[12.5px] text-muted-foreground hover:text-foreground pointer-coarse:py-2.5", focusRing)}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={cn("size-3.5 flex-none transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", showUnused && "rotate-90")}>
              <path d="m6 4 4 4-4 4" />
            </svg>
            <span className="flex-none">
              {unused.length} below {fmt(threshold)}, not used
            </span>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </button>
          <ol id={`${id}-unused`} hidden={!showUnused} aria-label="Passages not used" className="mt-2 grid gap-2">
            {unused.map((c, i) => (
              <Passage key={c.id} chunk={c} rank={used.length + i + 1} terms={terms} used={false} onOpenChunk={onOpenChunk} />
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export default RetrievalChunks;
