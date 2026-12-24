"use client";
/** @registry name="seo-panel" type="block" title="SEO Panel" description="What a post looks like in search and when it is shared, and a scored checklist with async fix suggestions: loading, error, Apply, Reject and Undo." */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SEO_LEVEL_WORD, scoreTone, scoreVerdict, seoChecks, seoScore, type SeoCheck, type SeoField, type SeoInput, type SeoLevel } from "./seo-panel-utils";

export { seoChecks, seoScore, type SeoCheck, type SeoField, type SeoInput, type SeoLevel } from "./seo-panel-utils";

export interface SeoPanelProps {
  /** title, description, slug, body (Markdown) and optionally hasCover and coverAlt. The panel scores again as it changes. */
  input: SeoInput;
  /** Returns a fix: the new text for title, description and slug, or a sentence of advice for the other checks. A rejection shows its message with Try again. Without it there are no suggest buttons. */
  onSuggest?: (check: SeoCheck, input: SeoInput, signal?: AbortSignal) => Promise<string>;
  /** A suggestion was accepted: write it to the post. Called again with the old value on Undo. */
  onApply?: (field: SeoField, value: string) => void;
  siteUrl?: string;
  siteName?: string;
  /** The social image, usually the post cover. */
  image?: { url: string; alt?: string };
  className?: string;
}

const TONE = {
  red: { stroke: "stroke-red-500", color: "var(--color-red-500)" },
  amber: { stroke: "stroke-amber-500", color: "var(--color-amber-500)" },
  emerald: { stroke: "stroke-emerald-500", color: "var(--color-emerald-500)" },
} as const;

/** A progress ring with the value as text. */
export function ScoreRing({ score, size = 56, stroke = 4.5, label, showValue = true }: { score: number; size?: number; stroke?: number; label?: string; showValue?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = TONE[scoreTone(score)];
  return (
    <span
      role="progressbar"
      aria-label={label ?? `SEO score ${score} out of 100`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
      aria-valuetext={`${score}%`}
      className="relative inline-grid flex-none place-items-center"
      style={{ width: size, height: size, ["--su-pc" as string]: tone.color }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0 -rotate-90 rtl:-scale-x-100">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-[color-mix(in_srgb,var(--foreground)_9%,transparent)]" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className={cn(tone.stroke, "transition-[stroke-dashoffset] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none")}
        />
      </svg>
      {showValue && <span className="relative text-[13px] font-medium text-foreground tabular-nums">{score}%</span>}
    </span>
  );
}

const LEVEL_ICON: Record<SeoLevel, { box: string; path: string }> = {
  pass: { box: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", path: "M3.5 8.5l3 3 6-6.5" },
  warn: { box: "bg-amber-500/18 text-amber-800 dark:text-amber-300", path: "M8 4.5v4M8 11.5v.01" },
  fail: { box: "bg-red-500/15 text-red-700 dark:text-red-300", path: "M4.5 4.5l7 7M11.5 4.5l-7 7" },
};

type Fix =
  | { phase: "loading" }
  | { phase: "ready"; value: string }
  | { phase: "error"; message: string }
  | { phase: "applied"; field: SeoField; previous: string };

export function SeoPanel({ input, onSuggest, onApply, siteUrl, siteName = "Example", image, className }: SeoPanelProps) {
  const uid = useId();
  const host = (siteUrl ?? "example.com").replace(/^https?:\/\//, "").replace(/\/$/, "");
  // Absolute links count as internal only when you tell the panel which site it is.
  const checks = seoChecks(input, siteUrl ? host : "");
  const score = seoScore(checks);
  const [view, setView] = useState("search");
  const [fixes, setFixes] = useState<Partial<Record<string, Fix>>>({});
  const controllers = useRef(new Map<string, AbortController>());
  const inputRef = useRef(input);
  inputRef.current = input;
  useEffect(() => () => controllers.current.forEach((c) => c.abort()), []);

  const setFix = (id: string, fix: Fix | undefined) =>
    setFixes((f) => {
      const next = { ...f };
      if (fix) next[id] = fix;
      else delete next[id];
      return next;
    });

  const ask = async (check: SeoCheck) => {
    if (!onSuggest) return;
    controllers.current.get(check.id)?.abort();
    const ctl = new AbortController();
    controllers.current.set(check.id, ctl);
    setFix(check.id, { phase: "loading" });
    try {
      const value = await onSuggest(check, inputRef.current, ctl.signal);
      if (ctl.signal.aborted) return;
      setFix(check.id, { phase: "ready", value });
    } catch (e) {
      if (ctl.signal.aborted) return;
      setFix(check.id, { phase: "error", message: e instanceof Error && e.message ? e.message : "Could not get a suggestion." });
    }
  };
  const cancel = (id: string) => {
    controllers.current.get(id)?.abort();
    setFix(id, undefined);
  };
  const apply = (check: SeoCheck, value: string) => {
    if (!check.field) return;
    const previous = inputRef.current[check.field];
    onApply?.(check.field, value);
    setFix(check.id, { phase: "applied", field: check.field, previous });
  };
  const undo = (id: string, fix: Extract<Fix, { phase: "applied" }>) => {
    onApply?.(fix.field, fix.previous);
    setFix(id, undefined);
  };

  const failing = checks.filter((c) => c.level === "fail").length;
  const improve = checks.filter((c) => c.level === "warn").length;
  const verdict = scoreVerdict(score);
  const title = input.title.trim();
  const description = input.description.trim();
  const slug = input.slug.trim();
  const live = `SEO score ${score} out of 100: ${verdict}. ${failing} ${failing === 1 ? "check fails" : "checks fail"}, ${improve} to improve.`;
  const [announce, setAnnounce] = useState("");

  return (
    <section data-slot="seo-panel" aria-label="SEO" className={cn("flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5", className)}>
      <MotionStyle />
      <header className="flex items-center gap-4">
        <ScoreRing score={score} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="font-heading text-[15px] font-semibold tracking-tight">SEO score</h3>
          <p className="text-[13px] text-muted-foreground">{verdict}</p>
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {live}
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <SegmentedControl
          size="sm"
          aria-label="Preview"
          value={view}
          onValueChange={setView}
          options={[
            { value: "search", label: "Search result" },
            { value: "social", label: "Social card" },
          ]}
        />
        {view === "search" ? (
          <div data-slot="seo-search-preview" className="min-w-0 rounded-xl border border-border bg-background p-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden className="flex size-7 flex-none items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
                {siteName.slice(0, 1).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-[13px] text-foreground">{siteName}</span>
                <span className="truncate text-[12px] text-muted-foreground">
                  {host}
                  {slug ? ` › ${slug}` : ""}
                </span>
              </span>
            </div>
            <p className="mt-2 text-[19px] leading-snug font-medium text-[color:var(--su-accent,var(--primary))] [overflow-wrap:anywhere]">{title || "Untitled post"}</p>
            <p className={cn("mt-1 text-[13.5px] leading-relaxed [overflow-wrap:anywhere] text-muted-foreground", !description && "italic")}>
              {description || "No description. A search engine will pick a line from the post."}
            </p>
          </div>
        ) : (
          <div data-slot="seo-social-preview" className="min-w-0 overflow-hidden rounded-xl border bg-background">
            <div className="relative aspect-[1200/630] w-full bg-muted">
              {image?.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image.url} alt={image.alt ?? ""} className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center text-[12.5px] text-muted-foreground">No cover image</div>
              )}
            </div>
            <div className="flex flex-col gap-0.5 border-t px-3.5 py-3">
              <span className="truncate text-[11.5px] tracking-wide text-muted-foreground uppercase">{host}</span>
              <span className="line-clamp-2 text-[15px] leading-snug font-semibold text-foreground">{title || "Untitled post"}</span>
              <span className="line-clamp-2 text-[13px] leading-snug text-muted-foreground">{description || "No description"}</span>
            </div>
          </div>
        )}
      </div>

      <ul aria-label="SEO checklist" className="flex flex-col divide-y divide-border/70">
        {checks.map((check) => {
          const fix = fixes[check.id];
          const icon = LEVEL_ICON[check.level];
          return (
            <li key={check.id} data-check={check.id} data-level={check.level} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <div className="flex items-start gap-2.5">
                <span aria-hidden className={cn("mt-0.5 flex size-4.5 flex-none items-center justify-center rounded-full", icon.box)}>
                  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={icon.path} />
                  </svg>
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[13.5px] font-medium">{check.label}</span>
                    <span className="sr-only">{SEO_LEVEL_WORD[check.level]}.</span>
                  </div>
                  <span className="text-[12.5px] text-muted-foreground">{check.detail}</span>
                  {check.level !== "pass" && !fix && check.advice && <span className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{check.advice}</span>}
                  {check.level !== "pass" && fix && fix.phase !== "applied" && check.advice && <span className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{check.advice}</span>}
                </div>
                {onSuggest && check.level !== "pass" && !fix && (
                  <Button size="xs" variant="secondary" onClick={() => ask(check)} aria-describedby={`${uid}-${check.id}`}>
                    Suggest fix
                  </Button>
                )}
              </div>
              <Fold open={!!fix} className="pl-7" ms={180}>
                <Keep value={fix}>
                  {(shown) => (
                  <div id={`${uid}-${check.id}`} className="rounded-lg bg-muted/60 p-3 text-[13px]" data-fix={shown.phase}>
                    {shown.phase === "loading" && (
                      <p className="flex items-center gap-2 text-muted-foreground" role="status">
                        <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none">
                          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
                          <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        Writing a suggestion
                        <button type="button" onClick={() => cancel(check.id)} className={cn("ml-auto rounded px-1 text-[12px] underline underline-offset-2 hover:text-foreground", focusRing)}>
                          Cancel
                        </button>
                      </p>
                    )}
                    {shown.phase === "error" && (
                      <div className="flex flex-col gap-2" role="alert">
                        <p className="text-red-700 dark:text-red-300">{shown.message}</p>
                        <div className="flex gap-2">
                          <Button size="xs" variant="secondary" onClick={() => ask(check)}>
                            Try again
                          </Button>
                          <Button size="xs" variant="ghost" onClick={() => setFix(check.id, undefined)}>
                            Dismiss
                          </Button>
                        </div>
                      </div>
                    )}
                    {shown.phase === "ready" && (
                      <div className="flex flex-col gap-2.5">
                        <p className="leading-relaxed font-medium [overflow-wrap:anywhere]">{shown.value}</p>
                        {check.field && <p className="text-[12px] text-muted-foreground">{shown.value.length} characters</p>}
                        <div className="flex gap-2">
                          {check.field ? (
                            <>
                              <Button
                                size="xs"
                                onClick={() => {
                                  apply(check, shown.value);
                                  setAnnounce(`Applied the suggested ${check.label.toLowerCase()}.`);
                                }}
                              >
                                Apply
                              </Button>
                              <Button size="xs" variant="ghost" onClick={() => setFix(check.id, undefined)}>
                                Reject
                              </Button>
                            </>
                          ) : (
                            <Button size="xs" variant="ghost" onClick={() => setFix(check.id, undefined)}>
                              Got it
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                    {shown.phase === "applied" && (
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-muted-foreground">Applied.</span>
                        <button
                          type="button"
                          onClick={() => {
                            undo(check.id, shown);
                            setAnnounce(`Undid the ${check.label.toLowerCase()} change.`);
                          }}
                          className={cn("rounded px-1 text-[12.5px] font-medium underline underline-offset-2", focusRing)}
                        >
                          Undo
                        </button>
                      </p>
                    )}
                  </div>
                  )}
                </Keep>
              </Fold>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

/** The last non-empty value, so a folding region keeps its content while it closes. */
function Keep<T>({ value, children }: { value: T | undefined; children: (v: T) => ReactNode }) {
  const last = useRef<T | undefined>(value);
  if (value !== undefined) last.current = value;
  const shown = value ?? last.current;
  return shown === undefined ? null : <>{children(shown)}</>;
}

export default SeoPanel;
