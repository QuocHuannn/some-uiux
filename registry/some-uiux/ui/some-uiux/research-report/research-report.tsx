"use client";
/** @registry name="research-report" type="ui" title="Research Report" description="A long research task an agent runs in the reply, shown as the report it is writing: each section waits, writes or is done with its source count, finished sections open to a preview, a bar shows the progress, Stop interrupts and Open report hands over the result." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/research-report.tsx @37792a4.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, AnswerCardHeader, CheckGlyph, ChevronGlyph, CrossGlyph, ExternalGlyph, FooterNote, LiveNote, StopGlyph, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export type ReportSectionState = "pending" | "writing" | "done" | "error";

export interface ReportSource {
  title: string;
  site: string;
  url?: string;
}

export interface ReportSection {
  id: string;
  heading: string;
  state: ReportSectionState;
  /** Sources read for this section. Default: the length of `sourceList`. */
  sources?: number;
  /** A line or two of what it says, shown when the section is opened. */
  preview?: string;
  sourceList?: ReportSource[];
}

/** running: still writing. done: every section is in. stopped: interrupted by the person. error: the run failed. */
export type ResearchStatus = "running" | "done" | "stopped" | "error";

export interface ResearchReportProps {
  title: ReactNode;
  /** What was asked, under the title. */
  description?: ReactNode;
  sections: ReportSection[];
  /** Default: done when every section is done, else running. */
  status?: ResearchStatus;
  /** Total sources read. Default: the sum over the sections. */
  sourcesRead?: number;
  /** Small text on the right of the footer: "4 min". */
  meta?: ReactNode;
  /** Shows Stop while running. A promise shows "Stopping". */
  onStop?: () => void | Promise<unknown>;
  /** Shows Open report when done. */
  onOpen?: () => void;
  /** Default "Open report". */
  openLabel?: string;
  /** Shows Try again after an error, or Resume after a stop. */
  onRetry?: () => void;
  /** Text after an error. Default "The research stopped with an error." */
  error?: ReactNode;
  /** No actions: a past turn. */
  disabled?: boolean;
  className?: string;
}

function StateIcon({ state, live }: { state: ReportSectionState; live: boolean }) {
  if (state === "done") return <CheckGlyph className="size-3.5 text-emerald-600 dark:text-emerald-400" />;
  if (state === "writing") return live ? <Spinner className="size-3.5 text-foreground" label="" /> : <span className="size-2.5 rounded-full border-[1.5px] border-foreground/40" />;
  if (state === "error") return <CrossGlyph className="size-3.5 text-red-600 dark:text-red-400" />;
  return <span className="size-1.5 rounded-full bg-foreground/25" />;
}

const STATE_WORD: Record<ReportSectionState, string> = { pending: "Waiting", writing: "Writing", done: "Done", error: "Failed" };

/**
 * The report an agent is researching, section by section. Each row says whether it waits, is being written, is done
 * (with a check and its source count) or failed, as an icon and a word for screen readers. A finished section opens to
 * its preview and sources. The bar counts finished sections; a polite live region says when a section finishes and when
 * the report is ready. Stop interrupts while running; Open report appears when it is done.
 */
export function ResearchReport({
  title,
  description,
  sections,
  status: statusProp,
  sourcesRead,
  meta,
  onStop,
  onOpen,
  openLabel = "Open report",
  onRetry,
  error,
  disabled = false,
  className,
}: ResearchReportProps) {
  const uid = useId();
  const doneCount = sections.filter((s) => s.state === "done").length;
  const status: ResearchStatus = statusProp ?? (sections.length > 0 && doneCount === sections.length ? "done" : "running");
  const count = (s: ReportSection) => s.sources ?? s.sourceList?.length ?? 0;
  const read = sourcesRead ?? sections.reduce((n, s) => n + count(s), 0);
  const [open, setOpen] = useState<string[]>([]);
  // Never "done": a resumed run can be stopped again. The pending and error states are what Stop needs.
  const stop = useAnswerSubmit<[]>({ submitted: false, onSubmit: onStop, disabled });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const running = status === "running";

  // Say when a section finishes and when the report is ready, once each.
  const [announce, setAnnounce] = useState("");
  const seen = useRef<Record<string, ReportSectionState> | null>(null);
  const prevStatus = useRef(status);
  useEffect(() => {
    const before = seen.current;
    seen.current = Object.fromEntries(sections.map((s) => [s.id, s.state]));
    if (before) {
      const finished = sections.filter((s) => s.state === "done" && before[s.id] !== "done");
      if (finished.length) setAnnounce(`Finished ${finished.map((s) => s.heading).join(", ")}`);
    }
    if (prevStatus.current !== status) {
      prevStatus.current = status;
      if (status === "done") setAnnounce("The report is ready");
      else if (status === "stopped") setAnnounce("Research stopped");
      else if (status === "error") setAnnounce("Research failed");
    }
  }, [sections, status]);

  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="research-report"
      data-state={status}
      aria-labelledby={`${uid}-t`}
      className={cn(answerCardClass, "max-w-lg", className)}
    >
      <MotionStyle />
      <AnswerCardHeader
        id={`${uid}-t`}
        title={title}
        description={description}
        aside={
          running ? (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
              <Spinner className="size-3" label="" />
              Researching
            </span>
          ) : status === "done" ? (
            <span className="inline-flex items-center gap-1 text-[12.5px] text-emerald-700 dark:text-emerald-400">
              <CheckGlyph className="size-3.5" />
              Ready
            </span>
          ) : status === "stopped" ? (
            <span className="text-[12.5px] text-muted-foreground">Stopped</span>
          ) : (
            <span className="text-[12.5px] text-red-700 dark:text-red-400">Failed</span>
          )
        }
      />
      <div className="mb-3 flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="Sections finished"
          aria-valuemin={0}
          aria-valuemax={sections.length}
          aria-valuenow={doneCount}
          aria-valuetext={`${doneCount} of ${sections.length} sections`}
          className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]"
        >
          <div
            className={cn("h-full rounded-full transition-[width] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", status === "error" ? "bg-red-500" : "bg-primary")}
            style={{ width: `${sections.length ? (doneCount / sections.length) * 100 : 0}%` }}
          />
        </div>
        <span className="shrink-0 font-mono text-[11.5px] text-muted-foreground tabular-nums">
          {doneCount}/{sections.length} · {read} {read === 1 ? "source" : "sources"}
        </span>
      </div>

      <ol className="grid">
        {sections.map((s) => {
          const expandable = s.state === "done" && !!(s.preview || s.sourceList?.length);
          const isOpen = expandable && open.includes(s.id);
          const n = count(s);
          const row = (
            <>
              <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center">
                <StateIcon state={s.state} live={running} />
              </span>
              <span className={cn("min-w-0 flex-1 text-left leading-snug break-words", s.state === "pending" ? "text-muted-foreground" : "text-foreground")}>
                {s.heading}
                <span className="sr-only">, {s.state === "writing" && !running ? "Not finished" : STATE_WORD[s.state]}</span>
              </span>
              {n > 0 ? <span className="shrink-0 font-mono text-[11.5px] text-muted-foreground tabular-nums">{n} src</span> : null}
              {expandable ? (
                <ChevronGlyph className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", isOpen && "rotate-90")} />
              ) : (
                <span aria-hidden="true" className="size-3.5 shrink-0" />
              )}
            </>
          );
          return (
            <li key={s.id} data-section-state={s.state} className="border-t first:border-t-0">
              {expandable ? (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? `${uid}-${s.id}` : undefined}
                  onClick={() => toggle(s.id)}
                  className={cn("-mx-1.5 flex w-[calc(100%+12px)] items-center gap-2.5 rounded-lg px-1.5 py-2.5 text-[13.5px] hover:bg-muted/50", focusRing)}
                >
                  {row}
                </button>
              ) : (
                <div className="flex items-center gap-2.5 py-2.5 text-[13.5px]">{row}</div>
              )}
              {s.state === "writing" && s.preview ? <p className="-mt-1 pb-2.5 pl-[26px] text-[12.5px] leading-relaxed text-muted-foreground line-clamp-2">{s.preview}</p> : null}
              {expandable ? (
                <Fold open={isOpen}>
                  <div id={`${uid}-${s.id}`} className="grid gap-2 pb-3 pl-[26px]">
                    {s.preview ? <p className="text-[13px] leading-relaxed text-pretty text-muted-foreground">{s.preview}</p> : null}
                    {s.sourceList?.length ? (
                      <ul className="flex flex-wrap gap-1.5" aria-label="Sources">
                        {s.sourceList.map((src) => {
                          const href = safeHref(src.url);
                          const body = (
                            <>
                              <span className="font-medium text-foreground">{src.site}</span>
                              <span className="max-w-48 truncate">{src.title}</span>
                              {href ? <ExternalGlyph className="size-3 shrink-0" /> : null}
                            </>
                          );
                          return (
                            <li key={`${src.site}-${src.title}`}>
                              {href ? (
                                <a href={href} target="_blank" rel="noreferrer" className={cn("inline-flex h-6 max-w-full items-center gap-1.5 rounded-md border px-2 text-[12px] text-muted-foreground hover:bg-muted/60", focusRing)}>
                                  {body}
                                  <span className="sr-only">(opens in a new tab)</span>
                                </a>
                              ) : (
                                <span className="inline-flex h-6 max-w-full items-center gap-1.5 rounded-md border px-2 text-[12px] text-muted-foreground">{body}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>
                </Fold>
              ) : null}
            </li>
          );
        })}
      </ol>

      {status === "error" ? <p className="mt-3 text-[12.5px] leading-snug text-red-700 dark:text-red-400">{error ?? "The research stopped with an error."}</p> : null}
      <SubmitError message={stop.error} />
      {!disabled && (meta || (running && onStop) || (status === "done" && onOpen) || ((status === "error" || status === "stopped") && onRetry)) ? (
        <AnswerCardFooter>
          <FooterNote className="tabular-nums">{meta}</FooterNote>
          {running && onStop ? (
            <Button variant="secondary" size="md" icon={<StopGlyph />} loading={stop.pending} onClick={() => void stop.submit()}>
              {stop.pending ? "Stopping" : "Stop"}
            </Button>
          ) : null}
          {(status === "error" || status === "stopped") && onRetry ? (
            <Button variant="secondary" size="md" onClick={onRetry}>
              {status === "stopped" ? "Resume" : "Try again"}
            </Button>
          ) : null}
          {status === "done" && onOpen ? (
            <Button size="md" onClick={onOpen}>
              {openLabel}
            </Button>
          ) : null}
        </AnswerCardFooter>
      ) : null}
      <LiveNote>{announce}</LiveNote>
    </section>
  );
}

export default ResearchReport;
