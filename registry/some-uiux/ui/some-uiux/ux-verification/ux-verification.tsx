"use client";
/** @registry name="ux-verification" type="ui" title="UX Verification" description="An agent's report on checking a UI it built: each check passed, failed or flagged, with the screenshot it took as evidence, a slide per check with thumbnails, a slideshow to play and pause, keys to step through, and a larger view." */
// Adapted from cline/cline (Apache-2.0, © Cline Bot Inc.) sdk/packages/ui/components/agent-ux-verification.tsx @e75f316. Modified by some-uiux.

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type UxCheckStatus = "passed" | "failed" | "warning";

export interface UxScreenshot {
  src: string;
  /** What the screenshot shows, for screen readers. Default: the check title. */
  alt?: string;
}

export interface UxCheck {
  id: string;
  /** What was checked, e.g. "Empty state shows a call to action". */
  title: string;
  /** What the agent saw. */
  subtitle?: string;
  /** What it did first, e.g. "Clicked Save with an empty name". */
  action?: string;
  status: UxCheckStatus;
  screenshot?: UxScreenshot;
}

export interface UxReport {
  /** Default "UX verification". */
  title?: string;
  /** e.g. the page and viewport checked. */
  subtitle?: string;
  checks: UxCheck[];
}

export interface UxVerificationProps {
  /** The report, once the agent has one. */
  report?: UxReport | null;
  /** "running" shows progress, "error" the error. Default "completed". */
  state?: "running" | "completed" | "error";
  error?: string;
  /** Shown while running, e.g. "Checking the sign-up form at 390px". */
  runningText?: string;
  /** Seconds per slide in the slideshow. Default 5. */
  interval?: number;
  /** Replace the built-in larger view, e.g. with your own image viewer. */
  onExpand?: (check: UxCheck) => void;
  /** Controls under a check's caption, e.g. "Fix this". */
  renderActions?: (check: UxCheck) => ReactNode;
  className?: string;
}

const STATUS_WORD: Record<UxCheckStatus, string> = { passed: "Passed", failed: "Failed", warning: "Needs a look" };
const STATUS_INK: Record<UxCheckStatus, string> = {
  passed: "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-400",
  failed: "bg-red-500/12 text-red-700 dark:bg-red-400/15 dark:text-red-400",
  warning: "bg-amber-500/14 text-amber-700 dark:bg-amber-400/15 dark:text-amber-400",
};

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function StatusIcon({ status, small, className }: { status: UxCheckStatus; small?: boolean; className?: string }) {
  return (
    <span className={cn("flex flex-none items-center justify-center rounded-full", small ? "size-4" : "size-5", STATUS_INK[status], className)}>
      <svg {...S} strokeWidth={2} className={small ? "size-2.5" : "size-3"}>
        {status === "passed" ? <path d="m3.75 8.4 2.75 2.75 5.75-6.4" /> : status === "failed" ? <path d="m4.5 4.5 7 7m0-7-7 7" /> : <path d="M8 4v5M8 12v.01" />}
      </svg>
    </span>
  );
}

/** The screenshot, or a plain panel saying why there is none. */
function Evidence({ check, className, thumb }: { check: UxCheck; className?: string; thumb?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  const shot = check.screenshot;
  const img = useRef<HTMLImageElement>(null);
  // An image that failed before hydration fired its error event before React listened: check once on mount.
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth === 0 && shot) setFailed(shot.src);
  }, [shot]);
  if (!shot || failed === shot.src)
    return (
      <div className={cn("flex flex-col items-center justify-center gap-2 bg-muted/50 text-[12.5px] text-muted-foreground", className)}>
        <svg {...S} className={thumb ? "size-4 opacity-70" : "size-6 opacity-70"}>
          <rect x="2" y="3" width="12" height="10" rx="2" />
          <path d="m2.5 11 3.5-3.5 3 3 1.5-1.5 3 3" />
        </svg>
        {thumb ? null : shot ? "Screenshot could not be loaded" : "No screenshot"}
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element -- a screenshot from the agent, any origin, no optimiser.
  return <img ref={img} src={shot.src} alt={thumb ? "" : (shot.alt ?? check.title)} draggable={false} onError={() => setFailed(shot.src)} className={cn("object-contain object-top", className)} />;
}

const NAV = cn("flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-sm backdrop-blur-sm transition-[opacity,background-color] hover:bg-background disabled:pointer-events-none disabled:opacity-0 pointer-coarse:size-10", focusRing);

/** An agent's UI checks with their screenshots, one slide per check. */
export function UxVerification({ report, state = "completed", error, runningText = "Walking through the checklist and taking screenshots.", interval = 5, onExpand, renderActions, className }: UxVerificationProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [viewing, setViewing] = useState<UxCheck | null>(null);
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLElement>(null);
  const headingId = useId();
  const stageId = useId();
  const checks = report?.checks ?? [];
  const count = checks.length;
  const at = Math.min(index, Math.max(0, count - 1));
  const current = checks[at];

  // The slideshow waits while the block is off screen or the tab is hidden.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let onScreen = true;
    const update = () => setVisible(onScreen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      onScreen = !!e?.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [state]);

  useEffect(() => {
    if (!playing || !visible || count < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), Math.max(1, interval) * 1000);
    return () => clearInterval(t);
  }, [playing, visible, count, interval]);

  if (state !== "completed" || !report) {
    const running = state === "running";
    return (
      <section ref={rootRef} data-slot="ux-verification" aria-labelledby={headingId} aria-busy={running || undefined} className={cn("flex min-w-0 items-start gap-3 rounded-[14px] border border-border bg-card p-4 text-card-foreground", className)}>
        {running ? (
          <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 size-5 flex-none animate-spin text-primary motion-reduce:animate-none">
            <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2" />
            <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ) : (
          <span className="mt-0.5 flex size-5 flex-none items-center justify-center rounded-full bg-red-500/12 text-red-700 dark:text-red-400">
            <svg {...S} strokeWidth={2} className="size-3">
              <path d="M8 4v5M8 12v.01" />
            </svg>
          </span>
        )}
        <div className="min-w-0" role={running ? "status" : "alert"}>
          <h3 id={headingId} className="text-[13.5px] font-medium">
            {running ? "Verifying the UI" : "UX verification could not finish"}
          </h3>
          <p className="mt-0.5 text-[12.5px] leading-[18px] text-muted-foreground">{running ? runningText : (error ?? "The agent did not return a report.")}</p>
        </div>
      </section>
    );
  }

  const passed = checks.filter((c) => c.status === "passed").length;
  const failed = checks.filter((c) => c.status === "failed").length;
  const go = (i: number) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(count - 1, i)));
  };
  const onStageKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft") go(at - 1);
    else if (e.key === "ArrowRight") go(at + 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(count - 1);
    else if (e.key === " " && e.target === e.currentTarget && count > 1) {
      if (!e.repeat) setPlaying((p) => !p);
    } else return;
    e.preventDefault();
  };
  const expand = (c: UxCheck) => {
    setPlaying(false);
    if (onExpand) onExpand(c);
    else setViewing(c);
  };

  return (
    <section ref={rootRef} data-slot="ux-verification" aria-labelledby={headingId} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <header className="flex items-start gap-3 px-4 pt-3.5 pb-3">
        <span aria-hidden="true" className="flex size-9 flex-none items-center justify-center rounded-[10px] bg-primary/10 text-primary">
          <svg {...S} className="size-[18px]">
            <path d="M8 1.75 13 3.5v4c0 3.1-2.1 5.6-5 6.75C5.1 13.1 3 10.6 3 7.5v-4z" />
            <path d="m5.75 8 1.6 1.6L10.5 6.4" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="text-[13.5px] font-medium">
            {report.title ?? "UX verification"}
          </h3>
          {report.subtitle ? <p className="text-[12.5px] leading-[18px] text-muted-foreground">{report.subtitle}</p> : null}
        </div>
        <span className={cn("mt-0.5 flex-none rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap tabular-nums", count && passed === count ? STATUS_INK.passed : failed ? STATUS_INK.failed : "bg-foreground/[0.06] text-muted-foreground")}>
          {passed}/{count} passed
        </span>
      </header>

      {count === 0 || !current ? (
        <p className="px-4 pb-4 text-[13px] text-muted-foreground">The report has no checks.</p>
      ) : (
        <>
          <div className="px-3">
            <div
              id={stageId}
              role="group"
              aria-roledescription="carousel"
              aria-label="Evidence"
              aria-keyshortcuts="ArrowLeft ArrowRight Home End Space"
              tabIndex={0}
              onKeyDown={onStageKey}
              onPointerDown={() => setPlaying(false)}
              className={cn("relative overflow-hidden rounded-[10px] border border-border bg-muted/40", focusRing)}
            >
              <div className="relative aspect-[16/10] w-full">
                {checks.map((c, i) => (
                  <div key={c.id} aria-hidden={i !== at || undefined} inert={i !== at || undefined} className={cn("absolute inset-0 transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", i === at ? "opacity-100" : "opacity-0")}>
                    <Evidence check={c} className="size-full" />
                  </div>
                ))}
                <button type="button" onClick={() => expand(current)} disabled={!current.screenshot} aria-label={`View screenshot larger: ${current.title}`} className={cn(NAV, "absolute top-2 right-2 size-8 rounded-[8px]")}>
                  <svg {...S} className="size-3.5">
                    <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />
                  </svg>
                </button>
                {count > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        go(at - 1);
                        // The button disables itself at the first slide: keep the focus on the evidence instead of losing it.
                        if (at - 1 <= 0) document.getElementById(stageId)?.focus();
                      }}
                      disabled={at === 0} aria-label="Previous check" className={cn(NAV, "absolute top-1/2 left-2 -translate-y-1/2")}>
                      <svg {...S} className="size-4">
                        <path d="M10 3.5 5.5 8l4.5 4.5" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        go(at + 1);
                        if (at + 1 >= count - 1) document.getElementById(stageId)?.focus();
                      }}
                      disabled={at === count - 1} aria-label="Next check" className={cn(NAV, "absolute top-1/2 right-2 -translate-y-1/2")}>
                      <svg {...S} className="size-4">
                        <path d="M6 3.5 10.5 8 6 12.5" />
                      </svg>
                    </button>
                  </>
                ) : null}
              </div>
              <div className="border-t border-border bg-card px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-muted-foreground">
                  <span className="flex-none font-mono tabular-nums">
                    {at + 1}/{count}
                  </span>
                  {current.action ? <span className="min-w-0 truncate">{current.action}</span> : null}
                </div>
                <h4 className="mt-1 flex items-start gap-2 text-[13.5px] leading-5 font-medium">
                  <StatusIcon status={current.status} />
                  <span className="min-w-0 break-words">
                    {current.title}
                    <span className="sr-only">, {STATUS_WORD[current.status]}</span>
                  </span>
                </h4>
                {current.subtitle ? <p className="mt-1 pl-7 text-[12.5px] leading-[18px] text-muted-foreground">{current.subtitle}</p> : null}
                {renderActions ? <div className="mt-2 flex flex-wrap gap-1.5 pl-7">{renderActions(current)}</div> : null}
              </div>
            </div>
          </div>

          <footer className="flex items-center gap-2 px-3 pt-2.5 pb-3">
            <div role="group" aria-label="Choose a check" className="flex min-w-0 flex-1 gap-2 overflow-x-auto p-1 [scrollbar-width:thin]">
              {checks.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Check ${i + 1}: ${c.title}, ${STATUS_WORD[c.status]}`}
                  aria-current={i === at ? "true" : undefined}
                  aria-controls={stageId}
                  onClick={() => go(i)}
                  className={cn("relative h-11 w-16 flex-none cursor-pointer overflow-hidden rounded-[7px] border border-border bg-muted/40 transition-shadow", i === at && "ring-2 ring-primary ring-offset-1 ring-offset-card", focusRing)}
                >
                  <Evidence check={c} thumb className="pointer-events-none size-full" />
                  <span className="absolute right-0.5 bottom-0.5 rounded-full bg-card ring-2 ring-card">
                    <StatusIcon status={c.status} small />
                  </span>
                </button>
              ))}
            </div>
            {count > 1 ? (
              <button type="button" onClick={() => setPlaying((p) => !p)} aria-pressed={playing} aria-label={playing ? "Pause slideshow" : "Play slideshow"} className={cn("flex size-8 flex-none cursor-pointer items-center justify-center rounded-full border border-border text-foreground hover:bg-foreground/[0.05] pointer-coarse:size-10", focusRing)}>
                {playing ? (
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
                    <rect x="4" y="3" width="2.75" height="10" rx="1" />
                    <rect x="9.25" y="3" width="2.75" height="10" rx="1" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 translate-x-px" fill="currentColor">
                    <path d="M4.5 3.2v9.6a.7.7 0 0 0 1.05.6l8-4.8a.7.7 0 0 0 0-1.2l-8-4.8a.7.7 0 0 0-1.05.6Z" />
                  </svg>
                )}
              </button>
            ) : null}
          </footer>
          <p className="sr-only" aria-live={playing ? "off" : "polite"}>
            {`Check ${at + 1} of ${count}: ${current.title}. ${STATUS_WORD[current.status]}.`}
          </p>
        </>
      )}

      {!onExpand ? (
        <Dialog open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)} title={viewing?.title ?? ""} description={viewing?.subtitle} size="lg">
          {viewing ? <Evidence check={viewing} className="mb-3 max-h-[70vh] w-full rounded-[8px] border border-border" /> : null}
        </Dialog>
      ) : null}
    </section>
  );
}

export default UxVerification;
