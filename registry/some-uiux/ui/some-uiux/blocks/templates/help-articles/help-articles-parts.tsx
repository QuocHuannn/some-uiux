"use client";
/** @registry part-of="template-help-articles" */
/**
 * Pieces of the Help Articles template: glyphs, the status label, the article editor and the insights panel. The
 * state lives in help-articles.tsx.
 */
import { useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref, type TextareaHTMLAttributes } from "react";
import { Button } from "../../../button";
import { SegmentedControl } from "../../../segmented-control";
import { TickNumber } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AUDIENCE_LABEL, STATUS_LABEL, sum, type ArticleAudience, type ArticleSection, type ArticleStatus, type HelpArticle } from "./help-articles-data";

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0", className)}>
    <path d={d} />
  </svg>
);

export const GLYPH = {
  book: "M3 3.5c2-.8 3.5-.6 5 .5 1.5-1.1 3-1.3 5-.5v9c-2-.8-3.5-.6-5 .5-1.5-1.1-3-1.3-5-.5zM8 4v9",
  gap: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5M5.5 7h3",
  chat: "M3 3.5h10v7H7l-3 2.5v-2.5H3z",
  live: "M8 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM2 8h12M8 2c1.8 1.7 2.6 3.7 2.6 6S9.8 12.3 8 14C6.2 12.3 5.4 10.3 5.4 8S6.2 3.7 8 2z",
  draft: "M10.5 2.5l3 3-7.5 7.5H3v-3zM9 4l3 3",
  review: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 5.5V8.5l2 1.5",
  search: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5",
  grip: "M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01",
  back: "M10 3.5 5.5 8l4.5 4.5",
  panel: "M2.5 3h11v10h-11zM10 3v10",
  plus: "M8 3v10M3 8h10",
  close: "M4 4l8 8M12 4l-8 8",
  up: "M5 9.5 8 6.5l3 3M3 13h10",
  down: "M5 6.5 8 9.5l3-3M3 3h10",
  check: "M3.5 8.5l3 3 6-7",
};

const STATUS_GLYPH: Record<ArticleStatus, string> = { live: GLYPH.live, draft: GLYPH.draft, review: GLYPH.review };
const STATUS_INK: Record<ArticleStatus, string> = { live: "text-emerald-700 dark:text-emerald-400", draft: "text-muted-foreground", review: "text-amber-700 dark:text-amber-400" };

/** Status as a glyph and a word, never colour alone. */
export function StatusLabel({ status, className }: { status: ArticleStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[11.5px]", STATUS_INK[status], className)}>
      {glyph(STATUS_GLYPH[status], "size-3.5")}
      {STATUS_LABEL[status]}
    </span>
  );
}

const fieldBase = "w-full min-w-0 rounded-[8px] bg-transparent px-2 py-1 outline-none transition-colors hover:bg-muted/60 focus-visible:bg-background focus-visible:outline-2 focus-visible:outline-ring";
let sections = 0;

/** A textarea that grows with its text and with its width, so nothing is ever clipped. */
function AutoText({ value, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let width = 0;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    const ro = new ResizeObserver(([entry]) => {
      const w = entry?.contentRect.width ?? 0;
      if (w === width) return;
      width = w;
      fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [value]);
  return <textarea ref={ref} rows={1} value={value} {...rest} />;
}

/* ── Editor ── */

export interface EditorProps {
  article: HelpArticle;
  collectionName: string;
  onChange: (patch: Partial<HelpArticle>) => void;
  titleRef: Ref<HTMLInputElement>;
  focusSection: (id: string | null) => void;
}

export function ArticleEditor({ article: a, collectionName, onChange, titleRef, focusSection }: EditorProps) {
  const id = useId();
  const setSection = (sid: string, patch: Partial<ArticleSection>) => onChange({ sections: a.sections.map((x) => (x.id === sid ? { ...x, ...patch } : x)) });
  const moveSection = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= a.sections.length) return;
    const next = [...a.sections];
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange({ sections: next });
    focusSection(`${a.sections[i]!.id}:${d < 0 ? "up" : "down"}`);
  };
  return (
    <article aria-label={`Editing ${a.title || "untitled article"}`} className="mx-auto w-full max-w-[44rem]">
      <p className="px-2 text-[12px] text-muted-foreground">
        {collectionName} · {a.author} · edited {a.edited.toLowerCase()} · {AUDIENCE_LABEL[a.audience]}
      </p>
      <label htmlFor={`${id}-title`} className="sr-only">
        Title
      </label>
      <input id={`${id}-title`} ref={titleRef} value={a.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="Untitled article" className={cn(fieldBase, "mt-1 text-[22px] leading-tight font-semibold tracking-tight placeholder:text-muted-foreground/60")} />
      <label htmlFor={`${id}-sum`} className="sr-only">
        Summary
      </label>
      <AutoText id={`${id}-sum`} value={a.summary} onChange={(e) => onChange({ summary: e.target.value })} placeholder="One or two sentences readers see in search results" className={cn(fieldBase, "mt-2 resize-none overflow-hidden text-[14px] leading-relaxed text-muted-foreground placeholder:text-muted-foreground/60")} />
      <div className="mt-4 space-y-4">
        {a.sections.map((x, i) => (
          <section key={x.id} data-section={x.id} aria-label={`Section ${i + 1}`} className="group/sec relative rounded-[12px] border border-transparent p-1 focus-within:border-border hover:border-border/70">
            <div className="flex items-center gap-1">
              <label htmlFor={`${id}-${x.id}-h`} className="sr-only">
                Section {i + 1} heading
              </label>
              <input id={`${id}-${x.id}-h`} data-field="heading" value={x.heading} onChange={(e) => setSection(x.id, { heading: e.target.value })} placeholder="Heading" className={cn(fieldBase, "text-[15px] font-semibold")} />
              <span className="flex shrink-0 items-center opacity-0 transition-opacity group-focus-within/sec:opacity-100 group-hover/sec:opacity-100 pointer-coarse:opacity-100">
                <button type="button" data-move="up" aria-label={`Move section ${i + 1} up`} disabled={i === 0} onClick={() => moveSection(i, -1)} className={cn("grid size-7 place-items-center rounded-[6px] text-muted-foreground hover:bg-muted disabled:opacity-30", focusRing)}>
                  {glyph(GLYPH.up, "size-3.5")}
                </button>
                <button type="button" data-move="down" aria-label={`Move section ${i + 1} down`} disabled={i === a.sections.length - 1} onClick={() => moveSection(i, 1)} className={cn("grid size-7 place-items-center rounded-[6px] text-muted-foreground hover:bg-muted disabled:opacity-30", focusRing)}>
                  {glyph(GLYPH.down, "size-3.5")}
                </button>
                <button
                  type="button"
                  aria-label={`Remove section ${i + 1}`}
                  onClick={() => {
                    const next = a.sections[i + 1] ?? a.sections[i - 1];
                    onChange({ sections: a.sections.filter((y) => y.id !== x.id) });
                    focusSection(next ? `${next.id}:heading` : null);
                  }}
                  className={cn("grid size-7 place-items-center rounded-[6px] text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
                >
                  {glyph(GLYPH.close, "size-3.5")}
                </button>
              </span>
            </div>
            <label htmlFor={`${id}-${x.id}-b`} className="sr-only">
              Section {i + 1} text
            </label>
            <AutoText id={`${id}-${x.id}-b`} value={x.body} onChange={(e) => setSection(x.id, { body: e.target.value })} placeholder="Write the steps or the answer" className={cn(fieldBase, "mt-0.5 resize-none overflow-hidden text-[13.5px] leading-relaxed")} />
          </section>
        ))}
      </div>
      <Button
        variant="ghost"
        size="sm"
        icon={glyph(GLYPH.plus)}
        className="mt-2"
        onClick={() => {
          const sid = `sec-${a.id}-${++sections}`;
          onChange({ sections: [...a.sections, { id: sid, heading: "", body: "" }] });
          focusSection(`${sid}:heading`);
        }}
      >
        Add a section
      </Button>
    </article>
  );
}

/* ── Insights ── */

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border/70 px-4 py-3.5 first:border-t-0">
      <h3 className="mb-2 text-[12px] font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

export function InsightsPanel({ article: a, openNotes, onPatch, onShowNotes }: { article: HelpArticle; openNotes: number; onPatch: (patch: Partial<HelpArticle>, say: string) => void; onShowNotes: () => void }) {
  const [at, setAt] = useState<number | null>(null);
  const total = sum(a.views);
  const max = Math.max(10, ...a.views);
  const votes = a.helpful + a.unhelpful;
  const share = votes ? Math.round((a.helpful / votes) * 100) : 0;
  return (
    <div className="text-[13px]">
      <Block title="Views, last 30 days">
        <p className="text-[20px] font-semibold tracking-tight">
          <TickNumber value={total} format={(n) => Math.round(n).toLocaleString("en-GB")} />
        </p>
        <div
          tabIndex={0}
          role="group"
          aria-label={`Views per day. ${total} in 30 days. Left and right arrows read a day.`}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            setAt((i) => Math.max(0, Math.min(29, (i ?? (e.key === "ArrowLeft" ? 30 : -1)) + (e.key === "ArrowLeft" ? -1 : 1))));
          }}
          onBlur={() => setAt(null)}
          className={cn("mt-2 rounded-[8px]", focusRing)}
        >
          <div className="flex h-14 items-end gap-[2px]">
            {a.views.map((n, i) => (
              <span key={i} className={cn("block h-full flex-1 origin-bottom rounded-t-[2px] transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", at === i ? "bg-primary" : "bg-primary/30")} style={{ transform: `scaleY(${Math.max(0.03, n / max)})` }} />
            ))}
          </div>
          <p className="mt-1 h-4 text-[11.5px] text-muted-foreground tabular-nums" aria-live="polite">
            {at === null ? "30 days ago to today" : `${30 - at === 1 ? "Today" : `${29 - at} days ago`}: ${a.views[at]} views`}
          </p>
        </div>
      </Block>
      <Block title="Did it help?">
        {votes ? (
          <>
            <p className="flex items-baseline justify-between text-[12.5px]">
              <span>
                <span className="font-semibold tabular-nums">{share}%</span> said yes
              </span>
              <span className="text-muted-foreground tabular-nums">
                {a.helpful} yes · {a.unhelpful} no
              </span>
            </p>
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-red-500/25" aria-hidden="true">
              <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${share}%` }} />
            </span>
          </>
        ) : (
          <p className="text-[12.5px] text-muted-foreground">No votes yet.</p>
        )}
        {openNotes > 0 && (
          <Button variant="quiet" size="sm" onClick={onShowNotes} className="mt-2">
            {openNotes} open comment{openNotes === 1 ? "" : "s"} from readers
          </Button>
        )}
      </Block>
      <Block title="Searches that land here">
        {a.searches.length ? (
          <ul className="space-y-1.5">
            {a.searches.map((q) => (
              <li key={q.query} className="flex items-baseline justify-between gap-3 text-[12.5px]">
                <span className="truncate">“{q.query}”</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">{q.count}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12.5px] text-muted-foreground">None yet.</p>
        )}
      </Block>
      <Block title="Who can read it">
        <SegmentedControl size="sm" aria-label="Who can read it" value={a.audience} onValueChange={(v) => onPatch({ audience: v as ArticleAudience }, `Readable by ${AUDIENCE_LABEL[v as ArticleAudience].toLowerCase()}.`)} className="w-full" options={(["everyone", "customers", "team"] as const).map((x) => ({ value: x, label: AUDIENCE_LABEL[x] }))} />
      </Block>
      <Block title="Check it again every">
        <SegmentedControl
          size="sm"
          aria-label="Review interval"
          value={String(a.reviewEvery)}
          onValueChange={(v) => onPatch({ reviewEvery: Number(v) as HelpArticle["reviewEvery"] }, `Review every ${v === "90" ? "3 months" : v === "180" ? "6 months" : "year"}.`)}
          className="w-full"
          options={[
            { value: "90", label: "3 months" },
            { value: "180", label: "6 months" },
            { value: "365", label: "Year" },
          ]}
        />
      </Block>
    </div>
  );
}
