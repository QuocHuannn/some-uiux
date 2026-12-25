"use client";
/** @registry name="changelog-timeline" type="block" title="Changelog timeline" description="A changelog for a long history: entries grouped by month under sticky headers, a month rail that follows the scroll, type filters with counts, details that open in place and a copyable link to every entry." */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { CHANGE_TAGS, changeTagClass, changeTagLabel, type ChangeTag, type ChangelogEntry } from "@/components/ui/some-uiux/blocks/content/changelog-feed";
import { formatDate } from "@/components/ui/some-uiux/blocks/content/content-utils";
import { Cover, ProseBlocks } from "@/components/ui/some-uiux/blocks/content/prose";

export type { ChangelogEntry, ChangeTag };

/* ── Pure helpers ── */

const toDate = (d: ChangelogEntry["date"]) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T12:00:00Z`) : new Date(d));

/** "2026-11": the month of a date in UTC, so the server and the browser group alike. */
export function monthKey(date: ChangelogEntry["date"]): string {
  const d = toDate(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** "November 2026" for a month key. */
export function monthLabel(key: string, locale = "en-US"): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, 15)).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Entries grouped by UTC month, in the order they come (newest first). */
export function groupByMonth(entries: ChangelogEntry[]): { key: string; entries: ChangelogEntry[] }[] {
  const out: { key: string; entries: ChangelogEntry[] }[] = [];
  for (const e of entries) {
    const key = monthKey(e.date);
    const last = out[out.length - 1];
    if (last?.key === key) last.entries.push(e);
    else out.push({ key, entries: [e] });
  }
  return out;
}

/** Entries carrying any of the tags (none: all). */
export const filterByAnyTag = (entries: ChangelogEntry[], tags: ChangeTag[]) => (tags.length ? entries.filter((e) => e.tags.some((t) => tags.includes(t))) : entries);

/** The open ids after toggling one: independent ("many") or exclusive ("one"). */
export function toggleOpen(open: string[], id: string, expand: "one" | "many"): string[] {
  if (open.includes(id)) return open.filter((x) => x !== id);
  return expand === "one" ? [id] : [...open, id];
}

const hasDetails = (e: ChangelogEntry) => !!(e.blocks?.length || e.body || e.media || e.links?.length || e.note);

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Glyphs ── */

const LinkGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M6.5 9.5a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.6.6M9.5 6.5a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.6-.6" />
  </svg>
);
const CheckGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3.5 transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-180")}>
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </svg>
);

/* ── Entry ── */

function CopyLink({ id, title }: { id: string; title: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  const copy = async () => {
    const url = `${window.location.href.split("#")[0]}#${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.history.replaceState(null, "", `#${id}`);
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? `Link to ${title} copied` : `Copy link to ${title}`}
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[13.5px] text-foreground/65 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground", focusRing)}
    >
      {copied ? <CheckGlyph /> : <LinkGlyph />}
      <span className="hidden @[480px]:inline">{copied ? "Copied" : "Copy link"}</span>
    </button>
  );
}

function TimelineEntry({ e, open, onToggle, locale }: { e: ChangelogEntry; open: boolean; onToggle: () => void; locale: string }) {
  const more = hasDetails(e);
  const d = toDate(e.date);
  return (
    <li id={e.id} className="scroll-mt-24 border-b py-8 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <time dateTime={d.toISOString()} className="text-[14px] text-foreground/65">
          {formatDate(e.date, locale)}
        </time>
        {e.version && <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[13px] text-foreground/85">{`v${e.version}`}</span>}
        {e.tags.map((t) => (
          <span key={t} className={cn("rounded-full px-2 py-px text-[13px]", changeTagClass(t))}>
            {changeTagLabel(t)}
          </span>
        ))}
      </div>
      <div className="mt-2 flex items-start justify-between gap-3">
        <h4 id={`${e.id}-title`} className="font-heading min-w-0 text-[22px] leading-snug font-semibold tracking-tight text-balance text-foreground">
          {e.title}
          {e.badge && <span className="ml-2 inline-flex translate-y-[-0.08em] align-middle">{e.badge}</span>}
        </h4>
        <CopyLink id={e.id} title={e.title} />
      </div>
      {e.summary && <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-foreground/70">{e.summary}</p>}
      {more && (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${e.id}-more`}
            onClick={onToggle}
            className={cn("mt-3 inline-flex items-center gap-1.5 rounded-md py-1 pr-1.5 text-[13.5px] font-semibold text-foreground", focusRing)}
          >
            {open ? "Hide details" : "Details"}
            <Chevron open={open} />
          </button>
          <div
            id={`${e.id}-more`}
            role="region"
            aria-labelledby={`${e.id}-title`}
            inert={!open}
            className={cn("grid transition-[grid-template-rows] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="pt-3">
                {e.media && (
                  <figure className="mb-4">
                    <Cover src={e.media.src} alt={e.media.alt} hue={e.media.hue} ratio={2} />
                    {e.media.caption && <figcaption className="mt-2 text-[13px] text-muted-foreground">{e.media.caption}</figcaption>}
                  </figure>
                )}
                {e.blocks?.length ? <ProseBlocks blocks={e.blocks} /> : e.body ? <div className="text-[15px] leading-relaxed text-foreground/85">{e.body}</div> : null}
                {e.note && (
                  <p className="mt-4 rounded-lg border border-border bg-muted/40 px-3 py-2 text-[14px] leading-6 text-foreground/85">
                    {e.note.title && <strong className="font-semibold">{`${e.note.title}: `}</strong>}
                    {e.note.text}
                  </p>
                )}
                {e.links && e.links.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
                    {e.links.map((l) => (
                      <a key={l.href} href={l.href} className={cn("rounded-[4px] text-[14px] text-foreground underline decoration-foreground/25 underline-offset-[3px] hover:decoration-foreground/60", focusRing)}>
                        {l.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </li>
  );
}

/* ── Timeline ── */

export interface ChangelogTimelineProps {
  /** Newest first, the same shape as Changelog Feed. An entry with blocks, body, media, links or a note gets a Details button. */
  entries: ChangelogEntry[];
  title?: ReactNode;
  description?: ReactNode;
  /** "Latest: v2.4.0, November 12, 2026" from the first entry. Default true. */
  latest?: boolean;
  /** The header's end: a Subscribe button or form. */
  actions?: ReactNode;
  /** Type chips with counts. Several can be on at once; none on shows everything. Default true. */
  filter?: boolean;
  /** Details: independent ("many", default) or opening one closes the others ("one"). */
  expand?: "one" | "many";
  /** Ids open at first. */
  defaultOpen?: string[];
  /** Height in px of a sticky header above, so the month bar sits under it. Default 0. */
  stickyTop?: number;
  /** The scrolling element when the timeline scrolls inside a box. Default: the window. */
  scrollRoot?: HTMLElement | null;
  /** Dates and month names. Default "en-US". */
  locale?: string;
  className?: string;
}

/**
 * A changelog for a long history: entries grouped by month under sticky headers, a month rail (from 720px wide)
 * that follows the scroll, or a sticky month bar with a select below that; type filters with counts; details that
 * open in place; a copyable link to every entry, and deep links (#id) that clear the filters, open and scroll.
 */
export function ChangelogTimeline({
  entries,
  title = "Changelog",
  description,
  latest = true,
  actions,
  filter = true,
  expand = "many",
  defaultOpen = [],
  stickyTop = 0,
  scrollRoot = null,
  locale = "en-US",
  className,
}: ChangelogTimelineProps) {
  const [tags, setTags] = useState<ChangeTag[]>([]);
  const [open, setOpen] = useState<string[]>(() => (expand === "one" ? defaultOpen.slice(0, 1) : defaultOpen));
  const list = useMemo(() => filterByAnyTag(entries, tags), [entries, tags]);
  const months = useMemo(() => groupByMonth(list), [list]);
  const [current, setCurrent] = useState<string | undefined>(months[0]?.key);
  const rootRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const used = CHANGE_TAGS.filter((t) => entries.some((e) => e.tags.includes(t)));
  const first = entries[0];

  // Switching to "one" keeps only the first open entry.
  const [lastExpand, setLastExpand] = useState(expand);
  if (expand !== lastExpand) {
    setLastExpand(expand);
    if (expand === "one") setOpen((o) => (o.length > 1 ? o.slice(0, 1) : o));
  }

  /** Top of an element relative to the scroll root's visible top. */
  const topOf = useCallback(
    (el: Element) => el.getBoundingClientRect().top - (scrollRoot ? scrollRoot.getBoundingClientRect().top : 0),
    [scrollRoot],
  );
  /** How far below the root's top a month header should land: stickyTop plus the month bar when it shows. */
  const offset = useCallback(() => {
    const bar = barRef.current;
    const barH = bar && getComputedStyle(bar).display !== "none" ? bar.offsetHeight : 0;
    return stickyTop + barH;
  }, [stickyTop]);

  // The current month follows the scroll.
  useEffect(() => {
    const target: HTMLElement | Window = scrollRoot ?? window;
    const update = () => {
      const root = rootRef.current;
      if (!root) return;
      const sections = [...root.querySelectorAll<HTMLElement>("[data-month]")];
      const line = offset() + 24;
      let key = sections[0]?.dataset.month;
      for (const s of sections) if (topOf(s) <= line) key = s.dataset.month;
      setCurrent(key);
    };
    update();
    target.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      target.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [scrollRoot, months, offset, topOf]);

  const scrollToEl = useCallback(
    (el: Element, extra = 0) => {
      const y = topOf(el) - offset() - extra;
      const behavior: ScrollBehavior = reducedMotion() ? "auto" : "smooth";
      if (scrollRoot) scrollRoot.scrollTo({ top: scrollRoot.scrollTop + y, behavior });
      else window.scrollTo({ top: window.scrollY + y, behavior });
    },
    [offset, scrollRoot, topOf],
  );

  const jump = (key: string) => {
    const el = rootRef.current?.querySelector(`[data-month="${key}"]`);
    if (!el) return;
    setCurrent(key);
    scrollToEl(el, -1);
  };

  // Deep links: #id clears the filters, opens the entry and scrolls to it.
  const pending = useRef<string | null>(null);
  useEffect(() => {
    const onHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const e = id && entries.find((x) => x.id === id);
      if (!e) return;
      setTags([]);
      if (hasDetails(e)) setOpen((o) => (o.includes(id) ? o : expand === "one" ? [id] : [...o, id]));
      pending.current = id;
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [entries, expand]);
  useEffect(() => {
    const id = pending.current;
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    pending.current = null;
    // After the filters cleared and the details began to open.
    requestAnimationFrame(() => scrollToEl(el, 8));
  });

  const label = typeof title === "string" ? title : "Changelog";
  const count = (t: ChangeTag) => entries.filter((e) => e.tags.includes(t)).length;

  return (
    <section ref={rootRef} aria-label={label} className={cn("@container w-full", className)}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          {title && <h2 className="font-heading text-[32px] leading-tight font-semibold text-foreground">{title}</h2>}
          {description && <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
          {latest && first && (
            <p className="mt-2 text-[13.5px] text-muted-foreground">
              Latest: {first.version && <span className="font-mono text-foreground/85">{`v${first.version}`}</span>}
              {first.version ? ", " : ""}
              {formatDate(first.date, locale)}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      {filter && used.length > 0 && (
        <div role="group" aria-label="Filter by type of change" className="mb-6 flex flex-wrap items-center gap-1.5">
          {used.map((t) => (
            <Toggle key={t} size="sm" variant="outline" pressed={tags.includes(t)} onPressedChange={(on) => setTags((s) => (on ? [...s, t] : s.filter((x) => x !== t)))}>
              {changeTagLabel(t)} <span className="tabular-nums text-muted-foreground">{count(t)}</span>
            </Toggle>
          ))}
          {tags.length > 0 && (
            <Button variant="quiet" size="sm" className="ml-1 text-muted-foreground hover:text-foreground" onClick={() => setTags([])}>
              Clear
            </Button>
          )}
        </div>
      )}
      <div className="grid gap-x-10 @[720px]:grid-cols-[180px_minmax(0,1fr)]">
        <nav aria-label="Months" className="hidden @[720px]:block">
          <ol className="sticky flex flex-col gap-0.5 border-l" style={{ top: stickyTop + 16 }}>
            {months.map((m) => {
              const on = m.key === current;
              return (
                <li key={m.key}>
                  <button
                    type="button"
                    aria-current={on ? "true" : undefined}
                    onClick={() => jump(m.key)}
                    className={cn(
                      "-ml-px flex w-full items-center justify-between gap-2 border-l-2 py-1 pr-1 pl-3 text-left text-[13.5px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                      on ? "border-foreground font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                      focusRing,
                    )}
                  >
                    {monthLabel(m.key, locale)}
                    <span className="text-[12px] tabular-nums text-muted-foreground">{m.entries.length}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <div className="min-w-0">
          {months.length > 0 && (
            <div ref={barRef} className="sticky z-10 -mx-1 flex items-center justify-between gap-3 bg-background/90 px-1 py-2 backdrop-blur @[720px]:hidden" style={{ top: stickyTop }}>
              <h3 className="font-heading text-[15px] font-semibold text-foreground">{current ? monthLabel(current, locale) : null}</h3>
              <label className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
                <span className="shrink-0">Jump to</span>
                <select
                  value={current}
                  onChange={(ev) => jump(ev.target.value)}
                  className={cn("h-8 min-w-0 flex-1 rounded-[8px] bg-background px-2 text-[13.5px] text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]", focusRing)}
                >
                  {months.map((m) => (
                    <option key={m.key} value={m.key}>
                      {monthLabel(m.key, locale)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {months.map((m) => (
            <section key={m.key} data-month={m.key} aria-labelledby={`su-ct-m-${m.key}`} className="mb-10 last:mb-0">
              <h3 id={`su-ct-m-${m.key}`} className="font-heading mb-2 hidden border-b pb-2 text-[15px] font-semibold text-foreground @[720px]:block">
                {monthLabel(m.key, locale)}
              </h3>
              <ol className="flex flex-col">
                {m.entries.map((e) => (
                  <TimelineEntry key={e.id} e={e} locale={locale} open={open.includes(e.id)} onToggle={() => setOpen((o) => toggleOpen(o, e.id, expand))} />
                ))}
              </ol>
            </section>
          ))}
          {list.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-[14px] text-muted-foreground">No changes match these filters.</p>
              <Button variant="secondary" size="sm" onClick={() => setTags([])}>
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {tags.length ? `${list.length} ${list.length === 1 ? "entry" : "entries"}` : ""}
      </p>
    </section>
  );
}

export default ChangelogTimeline;
