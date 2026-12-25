"use client";
/**
 * Release Readiness: the gate in front of a staged rollout. Machine checks (evals, budgets) report their own status and
 * can be run again when they fail; people tick their sign-offs. A segmented meter shows every required check, and the
 * rollout button stays locked, saying what is still in the way, until all of them clear. Each press then widens the
 * rollout one stage (5%, 25%, everyone), and the same gate applies again if a check slips.
 *
 * Checks that arrive as running are run through onRunCheck on mount (simulated without it: their progress advances
 * while the card is on screen in a visible tab). Requests take an AbortSignal and are aborted on unmount.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, mergeRows } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Spinner } from "../spinner";
import { SAMPLE_CHECKS, SAMPLE_RESULTS, blockerSentence, blockers, isRequired, stageLabel, type AutoCheck, type CheckResult, type ReadinessCheck } from "./release-readiness-data";

export type { AutoCheck, AutoStatus, CheckResult, ReadinessCheck, SignOffCheck } from "./release-readiness-data";
export { blockers, isCleared } from "./release-readiness-data";

export interface ReleaseReadinessProps {
  title?: string;
  /** Under the title: what ships and when. */
  description?: string;
  /** Seeds the card; sign-offs and runs update it in place. Default: a summary model rollout. */
  checks?: ReadinessCheck[];
  /** Rollout stages in percent, ascending. Default 5, 25, 100. */
  stages?: number[];
  /** The stage already live, in percent (0 when nothing is out yet). Default 0. */
  live?: number;
  /** A sign-off was ticked or cleared. */
  onSignOff?: (id: string, done: boolean) => void;
  /** Runs a machine check. Resolve to pass (optionally with a new detail line); reject with an Error to fail with its message. Without it only the sample checks run, simulated; yours show the state you pass. */
  onRunCheck?: (check: AutoCheck, signal: AbortSignal) => Promise<CheckResult | void>;
  /** Starts or widens the rollout. Reject with an Error whose message is a full sentence; it is shown with Try again. Simulated when omitted. */
  onRelease?: (stage: number, signal: AbortSignal) => Promise<void>;
  /** Every change to the checks, after it lands. */
  onChecksChange?: (checks: ReadinessCheck[]) => void;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Glyph = {
  passed: (
    <svg {...S} className="size-4">
      <circle cx="8" cy="8" r="6.25" />
      <path className="su-m-stroke" pathLength={1} d="m5.4 8.2 1.8 1.8 3.4-3.6" />
    </svg>
  ),
  failed: (
    <svg {...S} className="size-4">
      <circle cx="8" cy="8" r="6.25" />
      <path d="m5.8 5.8 4.4 4.4M10.2 5.8l-4.4 4.4" />
    </svg>
  ),
  queued: (
    <svg {...S} className="size-4">
      <circle cx="8" cy="8" r="6.25" strokeDasharray="2 2.4" />
    </svg>
  ),
  again: (
    <svg {...S}>
      <path d="M13 8a5 5 0 1 1-1.5-3.55" />
      <path d="M13 2.75v2.5h-2.5" />
    </svg>
  ),
  rocket: (
    <svg {...S}>
      <path d="M9.5 2.5c2 .2 3.8 2 4 4L9 11 5 7Z" />
      <path d="M5 7 2.75 7.5 2 9.5l3-.5M9 11l-.5 2.25-2 .75.5-3" />
      <circle cx="10.25" cy="5.75" r=".9" />
    </svg>
  ),
};

const AUTO_WORD = { queued: "Queued", running: "Running", passed: "Passed", failed: "Failed" } as const;
const AUTO_TONE = { queued: STATE_TEXT.idle, running: STATE_TEXT.busy, passed: STATE_TEXT.finished, failed: STATE_TEXT.failed } as const;
/** A second press this soon after the rollout button changed its job is the same double click. */
const SWAP_GUARD_MS = 600;
/** How long a simulated run takes from 0 to done. */
const SIM_RUN_MS = 3800;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

type Phase = "idle" | "starting" | "failed";

export function ReleaseReadiness(props: ReleaseReadinessProps) {
  // Data that comes after the sample starts afresh.
  return <ReleaseReadinessView key={props.checks ? "data" : "sample"} {...props} />;
}

function ReleaseReadinessView({
  checks: initialChecks = SAMPLE_CHECKS,
  title = initialChecks === SAMPLE_CHECKS ? "Summary model v3" : "Release readiness",
  description = initialChecks === SAMPLE_CHECKS ? "Meeting notes · rollout planned for Thursday" : undefined,
  stages = [5, 25, 100],
  live: initialLive = 0,
  onSignOff,
  onRunCheck,
  onRelease,
  onChecksChange,
  className,
}: ReleaseReadinessProps) {
  // Only the sample checks run without a handler.
  const canRun = initialChecks === SAMPLE_CHECKS || !!onRunCheck;
  const uid = useId();
  const [checks, setChecks] = useState(initialChecks);
  const [liveStage, setLiveStage] = useState(initialLive);
  const [phase, setPhase] = useState<Phase>("idle");
  const [failure, setFailure] = useState("");
  const [say, setSay] = useState("");
  // Checks run again by the reader: their result is announced and their button keeps focus while running.
  const [rerun, setRerun] = useState<Set<string>>(() => new Set());

  const root = useRef<HTMLElement>(null);
  const releaseBtn = useRef<HTMLButtonElement>(null);
  const rowTitles = useRef(new Map<string, HTMLElement>());
  const runBtns = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef<string | null>(null);
  const rerunRef = useRef(rerun);
  const controllers = useRef(new Map<string, AbortController>());
  // True for a moment after the rollout button changes its job, so a double click does not press the new job.
  const swapGuard = useRef(false);
  const checksRef = useRef(checks);
  // Checks that come after mount, or change outside, replace the ones here. One that did not change outside keeps what happened to it here.
  const [given, setGiven] = useState({ checks: initialChecks, live: initialLive, shown: initialChecks });
  if (given.live !== initialLive || (given.checks !== initialChecks && JSON.stringify(given.checks) !== JSON.stringify(initialChecks))) {
    const shown = mergeRows(checks, given.checks, initialChecks);
    setGiven({ checks: initialChecks, live: initialLive, shown });
    setChecks(shown);
    if (given.live !== initialLive) setLiveStage(initialLive);
  }
  useLayoutEffect(() => {
    checksRef.current = given.shown;
  }, [given]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const clockOn = inView && visible;

  const nextStage = stages.find((s) => s > liveStage);
  const open = blockers(checks);
  const required = checks.filter(isRequired);
  const cleared = required.length - open.length;
  const gated = open.length > 0;
  const done = nextStage === undefined;

  useEffect(() => {
    const all = controllers.current;
    const ts = timers.current;
    return () => {
      all.forEach((c) => c.abort());
      all.clear();
      ts.forEach(clearTimeout);
    };
  }, []);

  useLayoutEffect(() => {
    const key = pendingFocus.current;
    if (!key) return;
    pendingFocus.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && !root.current?.contains(active)) return;
    rowTitles.current.get(key)?.focus();
  });

  const commit = (next: ReadinessCheck[]) => {
    checksRef.current = next;
    setChecks(next);
    onChecksChange?.(next);
  };
  const patch = (id: string, change: Partial<AutoCheck>) => {
    commit(checksRef.current.map((c) => (c.id === id && c.kind === "auto" ? { ...c, ...change } : c)));
  };

  const finishRun = (id: string, ok: boolean, detail: string | undefined, announce: boolean) => {
    const check = checksRef.current.find((c) => c.id === id);
    if (!check) return;
    // The Run again button leaves with a pass: if it had focus, the row's title takes it.
    if (ok && document.activeElement === runBtns.current.get(id)) pendingFocus.current = id;
    patch(id, { status: ok ? "passed" : "failed", progress: undefined, ...(detail ? { detail } : {}) });
    if (rerunRef.current.has(id)) {
      const n = new Set(rerunRef.current);
      n.delete(id);
      rerunRef.current = n;
      setRerun(n);
    }
    if (announce) {
      const left = blockers(checksRef.current).length;
      setSay(ok ? `${check.title} passed${detail ? `: ${detail}` : ""}. ${left ? `${plural(left, "required check", "required checks")} left.` : "Every required check is clear."}` : `${check.title} failed${detail ? `: ${detail}` : ""}.`);
    }
  };

  const runWithHandler = async (check: AutoCheck, announce: boolean) => {
    if (!onRunCheck) return;
    controllers.current.get(check.id)?.abort();
    const c = new AbortController();
    controllers.current.set(check.id, c);
    try {
      const result = await onRunCheck(check, c.signal);
      if (c.signal.aborted) return;
      finishRun(check.id, true, result?.detail, announce);
    } catch (e) {
      if (c.signal.aborted) return;
      finishRun(check.id, false, e instanceof Error && e.message ? e.message : "The check could not finish.", announce);
    } finally {
      if (controllers.current.get(check.id) === c) controllers.current.delete(check.id);
    }
  };

  // Checks handed in as running go through onRunCheck once.
  useEffect(() => {
    if (!onRunCheck) return;
    for (const c of given.shown) if (c.kind === "auto" && c.status === "running" && !controllers.current.has(c.id)) void runWithHandler(c, false);
    // Once per set of checks handed in: other runs start from Run again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [given]);

  // Simulated runs: progress advances on one frame loop while the card is on screen in a visible tab.
  const simulatedRunning = canRun && !onRunCheck && checks.some((c) => c.kind === "auto" && c.status === "running");
  useEffect(() => {
    if (!simulatedRunning || !clockOn) return;
    let raf = 0;
    let last = performance.now();
    let lastCommit = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const step = dt / SIM_RUN_MS;
      const finished: string[] = [];
      const next = checksRef.current.map((c) => {
        if (c.kind !== "auto" || c.status !== "running") return c;
        const p = Math.min(1, (c.progress ?? 0) + step);
        if (p >= 1) finished.push(c.id);
        return { ...c, progress: p };
      });
      checksRef.current = next;
      if (finished.length || now - lastCommit > 60) {
        lastCommit = now;
        setChecks(next);
      }
      for (const id of finished) finishRun(id, true, SAMPLE_RESULTS[id], rerunRef.current.has(id));
      if (next.some((c) => c.kind === "auto" && c.status === "running")) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // finishRun reads refs; the loop restarts only when running starts or the card's visibility changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulatedRunning, clockOn]);

  const runAgain = (check: AutoCheck) => {
    if (check.status === "running") return;
    rerunRef.current = new Set(rerunRef.current).add(check.id);
    setRerun(rerunRef.current);
    patch(check.id, { status: "running", progress: 0 });
    setSay(`Running ${lower(check.title)} again${onRunCheck ? "" : " (simulated)"}.`);
    if (onRunCheck) void runWithHandler({ ...check, status: "running", progress: 0 }, true);
  };

  const signOff = (id: string, value: boolean) => {
    const check = checksRef.current.find((c) => c.id === id);
    if (!check || check.kind !== "sign-off") return;
    const next = checksRef.current.map((c) => (c.id === id && c.kind === "sign-off" ? { ...c, done: value } : c));
    commit(next);
    onSignOff?.(id, value);
    const left = blockers(next).length;
    setSay(`${check.title} ${value ? "signed off" : "no longer signed off"}. ${left ? `${plural(left, "required check", "required checks")} left.` : "Every required check is clear."}`);
  };

  const armGuard = () => {
    swapGuard.current = true;
    const t = setTimeout(() => {
      timers.current.delete(t);
      swapGuard.current = false;
    }, SWAP_GUARD_MS);
    timers.current.add(t);
  };

  const release = async () => {
    const stage = nextStage;
    if (phase === "starting" || stage === undefined) return;
    if (swapGuard.current) return;
    if (gated) {
      setSay(blockerSentence(open));
      return;
    }
    setPhase("starting");
    setFailure("");
    setSay(`${liveStage ? "Widening" : "Starting"} the rollout to ${stageLabel(stage)}.`);
    controllers.current.get("__release")?.abort();
    const c = new AbortController();
    controllers.current.set("__release", c);
    try {
      if (onRelease) await onRelease(stage, c.signal);
      else {
        const { promise, resolve } = Promise.withResolvers<void>();
        const t = setTimeout(() => {
          timers.current.delete(t);
          resolve();
        }, 1100);
        timers.current.add(t);
        await promise;
      }
      if (c.signal.aborted) return;
      setLiveStage(stage);
      setPhase("idle");
      armGuard();
      setSay(`Live for ${stageLabel(stage)}${stage >= 100 ? "" : " of users"}.${onRelease ? "" : " Simulated: nothing was deployed."}`);
    } catch (e) {
      if (c.signal.aborted) return;
      setPhase("failed");
      armGuard();
      setFailure(e instanceof Error && e.message ? e.message : "The rollout did not start. Nothing changed for users.");
    }
  };

  const autos = checks.filter((c): c is AutoCheck => c.kind === "auto");
  const signOffs = checks.filter((c) => c.kind === "sign-off");
  const reasonId = `${uid}-reason`;
  const pill = liveStage > 0 ? { text: `Live for ${stageLabel(liveStage)}`, tone: STATE_TEXT.finished, dot: "bg-emerald-500" } : gated ? { text: "Not ready", tone: STATE_TEXT.blocked, dot: "bg-amber-500" } : { text: "Ready", tone: STATE_TEXT.finished, dot: "bg-emerald-500" };

  const rowTitle = (c: ReadinessCheck, children: ReactNode, className?: string) => (
    <span
      tabIndex={-1}
      ref={(el) => {
        if (el) rowTitles.current.set(c.id, el);
        else rowTitles.current.delete(c.id);
      }}
      className={cn("rounded-[4px] text-[13.5px] leading-[1.35] font-medium [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", className)}
    >
      {children}
    </span>
  );

  const buttonLabel = done ? "Released to everyone" : phase === "starting" ? `Rolling out to ${stageLabel(nextStage)}` : phase === "failed" ? "Try again" : liveStage ? `Widen to ${stageLabel(nextStage)}` : `Roll out to ${stageLabel(nextStage)}`;

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      className={cn(
        "@container/ready w-full max-w-[600px] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <MotionStyle />
      <header className="flex flex-col gap-3 px-4 pt-4 pb-3.5 @[480px]/ready:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 id={`${uid}-title`} className="text-[15px] font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">
              {title}
            </h3>
            {description && <p className="text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">{description}</p>}
          </div>
          <span className={cn("inline-flex flex-none items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-[12px] font-medium", pill.tone)}>
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", pill.dot)} />
            <SwapText value={pill.text}>{pill.text}</SwapText>
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
            <span className="text-muted-foreground">
              <SwapText value={cleared} className="font-medium text-foreground tabular-nums">
                {cleared} of {required.length}
              </SwapText>{" "}
              required checks clear
            </span>
            {checks.length > required.length && <span className="text-muted-foreground">{plural(checks.length - required.length, "optional", "optional")}</span>}
          </div>
          <div aria-hidden="true" className="flex gap-1">
            {required.map((c) => {
              const state = c.kind === "auto" ? c.status : c.done ? "passed" : "queued";
              return (
                <span key={c.id} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn(
                      "absolute inset-0 origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none",
                      state === "passed" ? "bg-emerald-500 dark:bg-emerald-400" : state === "failed" ? "bg-red-500 dark:bg-red-400" : "bg-indigo-500 dark:bg-indigo-400",
                    )}
                    style={{ transform: `scaleX(${state === "passed" || state === "failed" ? 1 : state === "running" && c.kind === "auto" ? Math.max(0.04, c.progress ?? 0.04) : 0})` }}
                  />
                </span>
              );
            })}
          </div>
        </div>
      </header>

      {autos.length > 0 && (
        <div className="border-t border-border/80">
          <h4 className="px-4 pt-3 pb-1 text-[12px] font-medium text-muted-foreground @[480px]/ready:px-5">Automated</h4>
          <ul className="flex flex-col pb-1.5">
            {autos.map((c) => {
              const mine = rerun.has(c.id);
              return (
                <li key={c.id} className="grid grid-cols-[1rem_minmax(0,1fr)_auto] items-start gap-x-3 px-4 py-2 @[480px]/ready:px-5">
                  <span className={cn("mt-px", AUTO_TONE[c.status])}>
                    {c.status === "running" ? (
                      <Spinner className="size-4" label="" />
                    ) : (
                      <span key={c.status} data-su-m={c.status === "passed" ? "draw" : c.status === "failed" ? "shake" : undefined} className="block">
                        {Glyph[c.status]}
                      </span>
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    {rowTitle(c, c.title)}
                    {c.detail && (
                      <SwapText value={c.detail} className="block text-[12.5px] leading-[1.4] text-muted-foreground [overflow-wrap:anywhere]">
                        {c.detail}
                      </SwapText>
                    )}
                    {c.status === "running" && (
                      <span aria-hidden="true" className="mt-1 block h-0.5 w-full max-w-48 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full origin-left rounded-full bg-indigo-500 dark:bg-indigo-400" style={{ transform: `scaleX(${c.progress ?? 0})` }} />
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-2 pt-px">
                    {c.status === "failed" || mine ? (
                      <Button
                        ref={(el) => {
                          if (el) runBtns.current.set(c.id, el);
                          else runBtns.current.delete(c.id);
                        }}
                        size="xs"
                        variant="secondary"
                        icon={Glyph.again}
                        loading={c.status === "running"}
                        aria-label={c.status === "running" ? `Running ${lower(c.title)}` : `Run ${lower(c.title)} again`}
                        onClick={() => runAgain(c)}
                      >
                        {c.status === "running" ? "Running" : "Run again"}
                      </Button>
                    ) : (
                      <span className={cn("text-[12px] font-medium tabular-nums", AUTO_TONE[c.status])}>
                        {c.status === "running" && !onRunCheck && (canRun || c.progress !== undefined) ? `${Math.round((c.progress ?? 0) * 100)}%` : AUTO_WORD[c.status]}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {signOffs.length > 0 && (
        <div className="border-t border-border/80">
          <h4 className="px-4 pt-3 pb-1 text-[12px] font-medium text-muted-foreground @[480px]/ready:px-5">Sign-offs</h4>
          <ul className="flex flex-col pb-1.5">
            {signOffs.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 px-4 py-2 @[480px]/ready:px-5">
                <Checkbox
                  checked={c.done}
                  onChange={(e) => signOff(c.id, e.target.checked)}
                  label={
                    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-[13.5px] leading-[1.35] font-medium [overflow-wrap:anywhere]">{c.title}</span>
                      {!isRequired(c) && <span className="rounded-full bg-muted px-1.5 py-px text-[11px] font-medium text-muted-foreground">Optional</span>}
                    </span>
                  }
                  description={c.detail}
                  className="min-w-0 flex-1 [&_p]:[overflow-wrap:anywhere]"
                />
                {c.owner && (
                  <span className="flex flex-none items-center gap-1.5 pt-px text-[12px] text-muted-foreground">
                    <Avatar label={c.owner.name} src={c.owner.avatar} size="xs" shape="circle" decorative />
                    <span className="hidden @[420px]/ready:inline">{c.owner.name.split(" ")[0]}</span>
                    <span className="sr-only @[420px]/ready:hidden">Owner {c.owner.name}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <footer className="flex flex-col gap-3 border-t border-border/80 bg-muted/20 px-4 py-3.5 @[480px]/ready:flex-row @[480px]/ready:items-center @[480px]/ready:justify-between @[480px]/ready:px-5">
        <div className="flex min-w-0 flex-col gap-1">
          <ol aria-label="Rollout stages" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px]">
            {stages.map((s, i) => {
              const reached = s <= liveStage;
              const isNext = s === nextStage;
              return (
                <li key={s} className="flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden="true" className={cn("h-px w-3", reached ? "bg-emerald-500/70" : "bg-border")} />}
                  <span className={cn("rounded-full px-1.5 py-px font-medium tabular-nums", reached ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" : isNext ? "bg-muted text-foreground" : "text-muted-foreground")}>
                    {s >= 100 ? "Everyone" : `${s}%`}
                    <span className="sr-only">{reached ? ", live" : isNext ? ", next" : ""}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <p id={reasonId} className={cn("text-[12.5px] leading-[1.4] [overflow-wrap:anywhere]", phase === "failed" ? "font-medium text-destructive" : "text-muted-foreground")} role={phase === "failed" ? "alert" : undefined}>
            {phase === "failed" ? `Rollout did not move. ${failure}` : done ? "Every user has the new version." : gated ? blockerSentence(open) : liveStage ? `Checks still clear. Widen when the ${stageLabel(liveStage)} looks healthy.` : "Every required check is clear."}
          </p>
        </div>
        <Button
          ref={releaseBtn}
          loading={phase === "starting"}
          variant={done ? "secondary" : "primary"}
          icon={done ? Glyph.passed : Glyph.rocket}
          aria-disabled={gated || done || undefined}
          aria-describedby={reasonId}
          onClick={() => void release()}
          className={cn("flex-none @[480px]/ready:min-w-[10.5rem]", gated && !done && "cursor-not-allowed opacity-55", done && "cursor-default")}
        >
          <SwapText value={buttonLabel}>{buttonLabel}</SwapText>
        </Button>
      </footer>
      <p aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

export default ReleaseReadiness;
