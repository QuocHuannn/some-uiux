"use client";
/** @registry name="citations" type="ui" title="Citations" description="Citations for an AI answer: inline [n] chips that preview their source with the matched passage marked, and a numbered, collapsible sources list that scrolls to and flashes the cited chip." */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { parseAnswer, trimPartialCite, type Inline } from "@/components/ui/some-uiux/ai-answer/ai-answer-utils";
import { hostOf, kindOf, mergeSources, openedLabel, splitQuote, whereOf, type CitationKind, type CitationSource } from "./citations-utils";

export { sourceFromExtract, sourceFromKnowledge, mergeSources } from "./citations-utils";
export type { CitationKind, CitationSource, ExtractPage, KnowledgeRow } from "./citations-utils";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** Glyphs of our own, chosen by kind. No logos, so a source never looks like an endorsement. */
export function SourceGlyph({ kind, className }: { kind: CitationKind; className?: string }) {
  if (kind === "web")
    return (
      <svg {...svg} className={className}>
        <circle cx="8" cy="8" r="5.8" />
        <path d="M2.2 8h11.6M8 2.2c2 1.7 2 9.9 0 11.6M8 2.2c-2 1.7-2 9.9 0 11.6" />
      </svg>
    );
  if (kind === "code")
    return (
      <svg {...svg} className={className}>
        <path d="M6 4.5 2.5 8 6 11.5M10 4.5 13.5 8 10 11.5" />
      </svg>
    );
  if (kind === "note")
    return (
      <svg {...svg} className={className}>
        <path d="M3.5 2.5h9v11h-9zM5.75 5.75h4.5M5.75 8.25h4.5M5.75 10.75h2.5" />
      </svg>
    );
  return (
    <svg {...svg} className={className}>
      <path d="M4 1.8h5.2L12.2 4.8v9.4H4z" />
      <path d="M9 1.8v3.2h3.2" />
    </svg>
  );
}

const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The quote with the matched passage marked. */
function Quote({ source }: { source: CitationSource }) {
  if (!source.quote) return null;
  return (
    <blockquote className="border-l-2 pl-2.5 text-[12.5px] leading-snug text-muted-foreground">
      {splitQuote(source.quote, source.match).map((p, i) =>
        p.marked ? (
          <mark key={i} className="rounded-[3px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_22%,transparent)] px-0.5 text-foreground">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </blockquote>
  );
}

const linkClass = cn("rounded-sm text-[12px] font-medium text-[color:var(--su-accent,var(--primary))] hover:underline", focusRing);

/** The preview of a source a chip opens: where it is from, its title, the quoted passage and the way to open it. */
export function CitationCard({ n, source, onOpen, id, className, style, ref, ...rest }: { n: number; source: CitationSource; onOpen?: (source: CitationSource) => void; id?: string; className?: string; style?: React.CSSProperties; ref?: React.Ref<HTMLDivElement> } & Omit<React.HTMLAttributes<HTMLDivElement>, "id" | "className" | "style">) {
  const kind = kindOf(source);
  return (
    <div
      ref={ref}
      id={id}
      role="tooltip"
      style={style}
      className={cn(
        "w-72 max-w-[calc(100vw-1rem)] rounded-xl bg-popover p-3 text-[13px] text-popover-foreground",
        "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)]",
        className,
      )}
      {...rest}
    >
      <div className="grid gap-1.5 text-left">
        <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <SourceGlyph kind={kind} className="size-3.5 shrink-0" />
          <span className="truncate">{whereOf(source)}</span>
          <span className="ml-auto shrink-0 tabular-nums">{n}</span>
        </div>
        <div className="text-[13px] leading-snug font-medium">{source.title}</div>
        <Quote source={source} />
        {source.url ? (
          <a href={safeHref(source.url)} target="_blank" rel="noreferrer" className={linkClass}>
            Open source ↗
          </a>
        ) : (
          <button type="button" onClick={() => onOpen?.(source)} className={linkClass}>
            Open file
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * The chip is a 24px button (the WCAG 2.2 target size) around a 19px pill. The negative block margin keeps the line
 * height of the answer unchanged, so the bigger hit box does not move the text.
 */
const chipHit = "group/chip -my-[2.5px] inline-flex h-6 min-w-6 items-center justify-center rounded-[7px] align-baseline";
const chipBase = "inline-flex h-[19px] min-w-[19px] items-center justify-center rounded-[5px] px-1 text-[11px] leading-none font-semibold tabular-nums";

/**
 * A numbered chip. Hover or keyboard focus opens the source's card (focus at once, hover after a beat); Escape closes it,
 * Enter or a click opens the source.
 */
export function CitationChip({ n, source, onOpen, flashing, arriving, className }: { n: number; source: CitationSource; onOpen?: (source: CitationSource) => void; flashing?: boolean; arriving?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();

  const place = () => {
    const r = chip.current?.getBoundingClientRect();
    const c = card.current;
    if (!r) return;
    const w = c?.offsetWidth ?? 288;
    const h = c?.offsetHeight ?? 150;
    const x = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), window.innerWidth - w - 8);
    const below = r.top - h - 8 < 8;
    setAt({ x, y: below ? r.bottom + 8 : r.top - h - 8, below });
  };
  const show = (delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), delay);
  };
  const hide = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 120);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (open) place();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <span className="inline-flex" onPointerEnter={() => show(110)} onPointerLeave={hide}>
      <button
        ref={chip}
        type="button"
        data-su-chip={n}
        aria-label={`Source ${n}: ${source.title}`}
        aria-describedby={open ? id : undefined}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && show(0)}
        onBlur={hide}
        onClick={() => onOpen?.(source)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
        className={cn(chipHit, focusRing, "focus-visible:outline-offset-0", className)}
      >
        <span
          className={cn(
            chipBase,
            "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] text-muted-foreground transition-[color,background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
            "group-hover/chip:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_15%,transparent)] group-hover/chip:text-[color:var(--su-accent,var(--primary))]",
            flashing && "shadow-[0_0_0_2px_var(--foreground)]",
            arriving && "animate-[su-pop_var(--su-dur)_var(--su-ease-out)_both]",
          )}
        >
          {n}
        </span>
      </button>
      {open &&
        createPortal(
          <CitationCard
            ref={card}
            id={id}
            n={n}
            source={source}
            onOpen={onOpen}
            onPointerEnter={() => clearTimeout(timer.current)}
            onPointerLeave={hide}
            style={{ position: "fixed", left: at?.x ?? 0, top: at?.y ?? 0, visibility: at ? "visible" : "hidden" }}
            className="z-[60] animate-[su-fade-in_var(--su-dur-fast)_var(--su-ease-out)_both]"
          />,
          document.body,
        )}
    </span>
  );
}

function renderInline(parts: Inline[], numberOf: number[], list: CitationSource[], opts: { onOpen?: (s: CitationSource) => void; flash: number | null; arriving: boolean }, key: string): ReactNode[] {
  return parts.map((p, i) => {
    if (p.kind === "bold")
      return (
        <strong key={`${key}b${i}`} className="font-semibold text-foreground">
          {p.text}
        </strong>
      );
    if (p.kind === "code")
      return (
        <code key={`${key}k${i}`} className="rounded-[5px] bg-muted px-1 py-px font-mono text-[0.9em]">
          {p.text}
        </code>
      );
    if (!("refs" in p)) return <span key={`${key}t${i}`}>{p.text}</span>;
    const chips = p.refs.map((r) => ({ r, n: numberOf[r - 1] })).filter((c): c is { r: number; n: number } => c.n !== undefined);
    if (!chips.length) return <span key={`${key}c${i}`}>{`[${p.refs.join(", ")}]`}</span>;
    return (
      // The chips' 24px hit boxes sit side by side; the pills inside them keep a few px apart.
      <span key={`${key}c${i}`} className="ml-px inline-flex align-baseline">
        {chips.map(({ r, n }) => (
          <CitationChip key={r} n={n} source={list[n - 1]!} onOpen={opts.onOpen} flashing={opts.flash === n} arriving={opts.arriving} />
        ))}
      </span>
    );
  });
}

export interface CitedTextProps {
  /** The answer. Blank lines make paragraphs, "- " lines a list; **bold** and `code` work; [1] or [1, 3] cite sources (1-based). */
  text: string;
  sources: CitationSource[];
  status?: "streaming" | "done";
  onOpenSource?: (source: CitationSource) => void;
  /** The number of a chip to ring, for a moment. */
  flash?: number | null;
  className?: string;
}

/** The answer with its chips. A citation still being typed stays hidden while it streams. */
export function CitedText({ text, sources, status = "done", onOpenSource, flash = null, className }: CitedTextProps) {
  const { list, numberOf } = useMemo(() => mergeSources(sources), [sources]);
  const blocks = useMemo(() => parseAnswer(status === "streaming" ? trimPartialCite(text) : text), [text, status]);
  const opts = { onOpen: onOpenSource, flash, arriving: status === "streaming" };
  return (
    // At least 24px per line, so chips on consecutive lines keep a full 24px target each.
    <div className={cn("space-y-3 text-[14px] leading-[max(1.7em,24px)] text-foreground/90", className)}>
      {blocks.map((b, bi) =>
        b.kind === "p" ? (
          <p key={bi}>{renderInline(b.inline, numberOf, list, opts, `p${bi}`)}</p>
        ) : (
          <ul key={bi} className="list-disc space-y-1 pl-5 marker:text-muted-foreground">
            {b.items.map((it, ii) => (
              <li key={ii}>{renderInline(it, numberOf, list, opts, `l${bi}-${ii}`)}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

const upIcon = (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 13V3M4 7l4-4 4 4" />
  </svg>
);

export interface CitationSourcesProps {
  /** The merged list (see mergeSources). */
  sources: CitationSource[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The up arrow of a row: "Show source n in the answer". */
  onShow?: (n: number) => void;
  onOpenSource?: (source: CitationSource) => void;
  className?: string;
}

/** The numbered sources list behind a disclosure button. */
export function CitationSources({ sources, open: openProp, defaultOpen = true, onOpenChange, onShow, onOpenSource, className }: CitationSourcesProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const listId = useId();
  const toggle = () => {
    if (openProp === undefined) setOwn(!open);
    onOpenChange?.(!open);
  };
  const titleClass = cn("block max-w-full truncate rounded-sm text-left font-medium hover:underline", focusRing);
  return (
    <section className={cn("rounded-xl border", className)}>
      <button type="button" aria-expanded={open} aria-controls={listId} onClick={toggle} className={cn("flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-medium", focusRing)}>
        <span>Sources</span>
        <span className="text-muted-foreground tabular-nums">{sources.length}</span>
        {/* Folded, a small stack of the first glyphs says what kind of sources sit behind the button. */}
        <span
          aria-hidden="true"
          className={cn("flex items-center pl-1 transition-[opacity,translate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", open ? "pointer-events-none -translate-x-1 opacity-0" : "translate-x-0 opacity-100")}
        >
          {sources.slice(0, 4).map((s, i) => (
            <span key={s.id} className={cn("grid size-[22px] place-items-center rounded-full border-2 border-card bg-muted text-muted-foreground", i > 0 && "-ml-1.5")} style={{ zIndex: 4 - i }}>
              <SourceGlyph kind={kindOf(s)} className="size-3" />
            </span>
          ))}
        </span>
        <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("ml-auto size-3.5 text-muted-foreground transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      <div id={listId} className="grid transition-[grid-template-rows,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }} inert={!open}>
        <div className="min-h-0 overflow-hidden">
          <ol className="divide-y border-t">
            {sources.map((s, i) => (
              <li key={s.id} data-su-src={i + 1} className="flex items-center gap-3 px-3.5 py-2.5 text-[13px]">
                <span className="grid size-5 shrink-0 place-items-center rounded-[5px] bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] text-[11px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
                <SourceGlyph kind={kindOf(s)} className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  {s.url ? (
                    <a href={safeHref(s.url)} target="_blank" rel="noreferrer" className={cn(titleClass, "w-full")}>
                      {s.title}
                    </a>
                  ) : (
                    <button type="button" onClick={() => onOpenSource?.(s)} className={titleClass}>
                      {s.title}
                    </button>
                  )}
                  <span className="block truncate text-[12px] text-muted-foreground">{whereOf(s)}</span>
                </span>
                <button
                  type="button"
                  aria-label={`Show source ${i + 1} in the answer`}
                  onClick={() => onShow?.(i + 1)}
                  className={cn("grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}
                >
                  {upIcon}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export interface CitationsProps {
  /** The answer. Blank lines make paragraphs, "- " lines a list; **bold** and `code` work; [1] or [1, 3] cite sources (1-based). It may grow while streaming. */
  text: string;
  /** Sources that point at the same URL or file page merge, and the numbers in the text follow. */
  sources: CitationSource[];
  /** Streaming: a chip plays its arrival, a citation still being typed stays hidden, the sources list waits until the answer is done. Default "done". */
  status?: "streaming" | "done";
  /** Whether the sources list starts open. Default true. */
  defaultOpen?: boolean;
  /** Enter or a click on a chip, and the card's Open action. Without it a source with a URL opens in a new tab. */
  onOpenSource?: (source: CitationSource) => void;
  className?: string;
}

/** An answer with [n] chips that preview their source, and a numbered, collapsible sources list. */
export function Citations({ text, sources, status = "done", defaultOpen = true, onOpenSource, className }: CitationsProps) {
  const root = useRef<HTMLDivElement>(null);
  const { list } = useMemo(() => mergeSources(sources), [sources]);
  const [flash, setFlash] = useState<number | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [note, setNote] = useState("");
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(flashTimer.current), []);
  // A new answer starts without the last one's note.
  const [lastStatus, setLastStatus] = useState(status);
  if (status !== lastStatus) {
    setLastStatus(status);
    if (status === "streaming") setNote("");
  }

  const openSource = (s: CitationSource) => {
    if (onOpenSource) onOpenSource(s);
    else if (s.url) window.open(s.url, "_blank", "noopener,noreferrer");
    else setNote(openedLabel(s));
  };
  const show = (n: number) => {
    const chip = root.current?.querySelector<HTMLElement>(`[data-su-chip="${n}"]`);
    if (!chip) return;
    const calm = reducedMotion();
    chip.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    setFlash(n);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), calm ? 1600 : 1200);
  };

  return (
    <div ref={root} className={className}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <CitedText text={text} sources={sources} status={status} onOpenSource={openSource} flash={flash} />
        {status === "done" && <CitationSources sources={list} open={open} onOpenChange={setOpen} onShow={show} onOpenSource={openSource} />}
      </div>
      <p aria-live="polite" className="mt-3 min-h-5 text-[12.5px] text-muted-foreground">
        {note}
      </p>
    </div>
  );
}

export { hostOf };
export default Citations;
