"use client";
/** @registry name="feature-flag-rollout" type="ui" title="Feature Flag Rollout" description="A percentage and segment rollout per environment that reads back exactly who gets the flag (\"Staff + 10% of everyone else ≈ 1,240 of 12,400 people\") before it is saved. Production may not skip ramp steps or get ahead of the environment before it, and a pullback says how many people lose a feature they already have; each warning has a one-tap fix, and saving past warnings takes a second, explicit press." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/feature-flag-rollout/feature-flag-rollout.tsx @51b9077. */

/**
 * FeatureFlagRollout: one block per environment in promotion order. Each has a slider for the share of everyone else, the
 * segments that always get the flag, a bar that shows who keeps it, who newly gets it and who loses it, and the readback
 * in words. Warnings sit under the environment they are about. Save is a normal press when nothing is risky; with
 * warnings, the first press arms it ("Save anyway") and only a second press saves; any edit disarms.
 *
 * Changes from the source: the kit Slider (step ticks on production), buttons and card; segment sizes per environment and
 * a range when segments may overlap ("up to"); bad numbers clamped; Save stays focusable (aria-disabled) so focus never
 * drops after Discard or a save; a fix button hands focus to its slider as it goes; warnings are announced once from a
 * polite region (opt out with `announce`); pending, failed and saved states.
 */

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Slider } from "../slider";
import { checkRollout, clampPercent, DEFAULT_STEPS, rolloutReach, sameRollout, segmentUsers, stateOf, type RolloutEnvironment, type RolloutIssue, type RolloutSegment, type RolloutState, type RolloutValue } from "./rollout-check";

export { checkRollout, clampPercent, DEFAULT_STEPS, rolloutReach, sameRollout, segmentUsers, stateOf, type Reach, type RolloutEnvironment, type RolloutIssue, type RolloutSegment, type RolloutState, type RolloutValue } from "./rollout-check";

/** Every visible and spoken string. `{env}`, `{from}`, `{to}`, `{fix}`, `{prev}`, `{lost}`, `{who}`, `{count}`, `{total}`, `{percent}` are filled in. */
export const ROLLOUT_MESSAGES = {
  jump: "{env} would go from {from}% to {to}%, skipping the ramp.",
  ahead: "{env} would be ahead of {prev} ({fix}%), so people get it before it has run there.",
  pullback: "Up to {lost} people in {env} lose a feature they already have.",
  pullbackUnknown: "Some people in {env} lose a feature they already have.",
  fixJump: "Go to {fix}% first",
  fixAhead: "Match {prev}",
  production: "Production",
  segmentsLabel: "Segments in {env}",
  percentLabel: "{env}: share of everyone else",
  reach: "{who} ≈ {count} of {total} people",
  reachRange: "{who}: {count} of {total} people",
  nobody: "Nobody gets this flag.",
  everyone: "Everyone ({total} people)",
  rest: "{percent}% of everyone else",
  gain: "+{count} get it",
  loss: "−{count} lose it",
  save: "Save rollout",
  saveWarnings: "Save with {count} warnings",
  saveArmed: "Save anyway",
  armedText: "Press Save anyway to save with these warnings.",
  saving: "Saving…",
  saved: "Saved",
  failed: "Could not save. Your changes are still here.",
  discard: "Discard",
  noChanges: "No changes to save.",
};
export type RolloutMessages = typeof ROLLOUT_MESSAGES;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));
const nf = (n: number) => n.toLocaleString("en-US");

export interface FeatureFlagRolloutProps {
  /** Environments in promotion order (development → staging → production). */
  environments: RolloutEnvironment[];
  /** Segments that can be switched on per environment. */
  segments?: RolloutSegment[];
  /** The saved rollout. Controlled with `onSave`, or uncontrolled with `defaultValue`. */
  value?: RolloutValue;
  defaultValue?: RolloutValue;
  /** An unsaved edit to start from (a restored draft). Default: the saved rollout. */
  defaultDraft?: RolloutValue;
  /** Saves the draft. A promise shows Saving…; a rejection keeps the draft and says so. */
  onSave?: (value: RolloutValue) => unknown;
  /** Every edit to the draft. */
  onDraftChange?: (draft: RolloutValue) => void;
  /** Production ramp steps. Raising past the next one is a warning. Default 1, 5, 10, 25, 50, 100. */
  steps?: readonly number[];
  /** Speak new warnings and the save result. Default true. */
  announce?: boolean;
  messages?: Partial<RolloutMessages>;
  className?: string;
}

export function FeatureFlagRollout({ environments, segments = [], value, defaultValue = {}, defaultDraft, onSave, onDraftChange, steps = DEFAULT_STEPS, announce = true, messages, className }: FeatureFlagRolloutProps) {
  const t = { ...ROLLOUT_MESSAGES, ...messages };
  const [inner, setInner] = useState(defaultValue);
  const saved = value ?? inner;
  const [draft, setDraft] = useState<RolloutValue>(defaultDraft ?? saved);
  const [armed, setArmed] = useState(false);
  const [phase, setPhase] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [status, setStatus] = useState("");
  const busy = useRef(false);
  const saveRef = useRef<HTMLButtonElement>(null);
  const base = useId();

  // A new saved value from the parent becomes the new draft.
  // Environments that come after mount only add theirs, so a draft that was restored stays.
  const savedNow = Object.fromEntries(environments.map((e) => [e.id, JSON.stringify(stateOf(saved, e.id))]));
  const savedKey = JSON.stringify(savedNow);
  const [seen, setSeen] = useState({ envs: savedNow, saved });
  if (JSON.stringify(seen.envs) !== savedKey) {
    setSeen({ envs: savedNow, saved });
    const edits = Object.fromEntries(Object.entries(draft).filter(([id, s]) => JSON.stringify(s) !== JSON.stringify(seen.saved[id])));
    setDraft(environments.some((e) => seen.envs[e.id] !== undefined && seen.envs[e.id] !== savedNow[e.id]) ? saved : { ...saved, ...edits });
    setArmed(false);
  }

  const issues = checkRollout(environments, saved, draft, segments, steps);
  const risky = issues.length;
  const dirty = !sameRollout(environments, saved, draft);
  const envName = (id: string) => environments.find((e) => e.id === id)?.name ?? id;
  const sentence = (i: RolloutIssue) => {
    const values = { env: envName(i.env), from: i.from, to: i.to, fix: i.fix ?? "", prev: i.prev ?? "", lost: nf(i.lost ?? 0) };
    return fill(i.kind === "pullback" && !i.lost ? t.pullbackUnknown : t[i.kind], values);
  };
  // One string per warning ("env:kind" and its sentence), so the effect below depends on plain text.
  const issueText = issues.map((i) => `${i.env}:${i.kind}\u0000${sentence(i)}`).join("\u0001");

  // New warnings are read once, after the slider settles.
  const lastIssues = useRef(issueText);
  useEffect(() => {
    if (!announce || issueText === lastIssues.current) return;
    const timer = window.setTimeout(() => {
      const before = new Set(lastIssues.current.split("\u0001").map((s) => s.split("\u0000")[0]));
      lastIssues.current = issueText;
      const fresh = issueText ? issueText.split("\u0001").filter((s) => !before.has(s.split("\u0000")[0])) : [];
      if (fresh.length) setStatus(fresh.map((s) => s.split("\u0000")[1]).join(" "));
    }, 600);
    return () => window.clearTimeout(timer);
  }, [issueText, announce]);

  useEffect(() => {
    if (phase !== "saved") return;
    const timer = window.setTimeout(() => setPhase("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const edit = (env: string, patch: Partial<RolloutState>) => {
    setArmed(false);
    if (phase !== "saving") setPhase("idle");
    // Built from the rendered draft (each key, click or drag step is its own render), so the parent hears the change
    // from the event, never from inside a state updater (which React runs during render, and twice in Strict Mode).
    const next = { ...draft, [env]: { ...stateOf(draft, env), ...patch } };
    setDraft(next);
    onDraftChange?.(next);
  };

  const save = async () => {
    if (!dirty) return setStatus(t.noChanges);
    if (busy.current) return;
    if (risky && !armed) {
      setArmed(true);
      setStatus(t.armedText);
      return;
    }
    busy.current = true;
    setPhase("saving");
    try {
      await onSave?.(draft);
      if (value === undefined) setInner(draft);
      setArmed(false);
      setPhase("saved");
      setStatus(t.saved);
    } catch {
      setPhase("failed");
      setStatus(t.failed);
    } finally {
      busy.current = false;
    }
  };

  const readback = (env: RolloutEnvironment, state: RolloutState) => {
    const reach = rolloutReach(env, state, segments);
    const chosen = segments.filter((s) => state.segments.includes(s.id)).map((s) => s.label);
    if (state.percent >= 100) return fill(t.everyone, { total: nf(reach.total) });
    if (!chosen.length && state.percent <= 0) return t.nobody;
    const who = [...chosen, ...(state.percent > 0 ? [fill(t.rest, { percent: state.percent })] : [])].join(" + ");
    return reach.min === reach.max ? fill(t.reach, { who, count: nf(reach.max), total: nf(reach.total) }) : fill(t.reachRange, { who, count: `${nf(reach.min)}–${nf(reach.max)}`, total: nf(reach.total) });
  };

  return (
    <div data-slot="feature-flag-rollout" data-state={phase} className={cn("grid w-full max-w-xl min-w-0 gap-3 text-[13.5px]", className)}>
      {environments.map((env) => {
        const from = stateOf(saved, env.id);
        const state = stateOf(draft, env.id);
        const envIssues = issues.filter((i) => i.env === env.id);
        const was = rolloutReach(env, from, segments);
        const now = rolloutReach(env, state, segments);
        const total = Math.max(1, now.total);
        const kept = Math.min(was.min, now.min);
        const gained = Math.max(0, now.min - was.max);
        const lost = Math.max(0, was.min - now.max);
        const pct = (n: number) => `${(Math.max(0, n) / total) * 100}%`;
        const sliderId = `${base}-${env.id}`;
        return (
          <fieldset key={env.id} className={cn("grid min-w-0 gap-2.5 rounded-xl border border-border bg-card px-4 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]", env.production && "shadow-[inset_3px_0_0_rgb(239_68_68/0.55),0_1px_2px_rgb(0_0_0/0.04)] rtl:shadow-[inset_-3px_0_0_rgb(239_68_68/0.55),0_1px_2px_rgb(0_0_0/0.04)]")}>
            <legend className="sr-only">{env.name}</legend>
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span id={`${sliderId}-name`} className="flex min-w-0 items-center gap-2 font-medium" aria-hidden="true">
                <span className="truncate">{env.name}</span>
                {/* The badge only when the name does not already say it. */}
                {env.production && !/\bprod(uction)?\b/i.test(env.name) && <span className="flex-none rounded-[6px] bg-red-500/10 px-1.5 py-0.5 text-[11.5px] font-medium text-red-700 dark:bg-red-400/12 dark:text-red-300">{t.production}</span>}
              </span>
              <span className="flex flex-none items-baseline gap-1 font-mono text-[12.5px] tabular-nums">
                {state.percent !== from.percent && (
                  <>
                    <span className="text-muted-foreground line-through">{from.percent}%</span>
                    <span className="inline-block text-muted-foreground rtl:-scale-x-100" aria-hidden="true">
                      →
                    </span>
                  </>
                )}
                <span className="font-semibold">{state.percent}%</span>
              </span>
            </div>
            <Slider
              id={sliderId}
              aria-label={fill(t.percentLabel, { env: env.name })}
              value={state.percent}
              onValueChange={(v) => edit(env.id, { percent: clampPercent(v) })}
              min={0}
              max={100}
              step={1}
              largeStep={5}
              marks={env.production ? [...steps] : undefined}
              tooltip={false}
              hideValue
              formatValue={(v) => `${v}%. ${readback(env, { ...state, percent: v })}`}
            />
            {segments.length > 0 && (
              <div role="group" aria-label={fill(t.segmentsLabel, { env: env.name })} className="flex flex-wrap gap-1.5">
                {segments.map((s) => {
                  const on = state.segments.includes(s.id);
                  return (
                    <Button key={s.id} variant={on ? "primary" : "secondary"} size="xs" aria-pressed={on} onClick={() => edit(env.id, { segments: on ? state.segments.filter((x) => x !== s.id) : [...state.segments, s.id] })}>
                      <span className="inline-flex items-baseline gap-1.5">
                        {s.label}
                        <span className={cn("tabular-nums", on ? "opacity-75" : "text-muted-foreground")}>{nf(segmentUsers(s, env.id))}</span>
                      </span>
                    </Button>
                  );
                })}
              </div>
            )}
            <div aria-hidden="true" className="flex h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--muted)_85%,transparent)]">
              <span className="bg-foreground/55 transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ width: pct(kept) }} />
              <span className="bg-amber-500 transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ width: pct(gained) }} />
              <span className="bg-[repeating-linear-gradient(135deg,rgb(239_68_68/0.75)_0_3px,transparent_3px_6px)] transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ width: pct(lost) }} />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <p className="min-w-0 flex-1 text-[12.5px] text-muted-foreground">{readback(env, state)}</p>
              {gained > 0 && <span className={cn("rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-medium", env.production ? "bg-amber-500/10 text-amber-800 dark:bg-amber-400/12 dark:text-amber-200" : "bg-muted text-muted-foreground")}>{fill(t.gain, { count: nf(gained) })}</span>}
              {lost > 0 && <span className="rounded-[6px] bg-red-500/10 px-1.5 py-0.5 text-[11.5px] font-medium text-red-700 dark:bg-red-400/12 dark:text-red-300">{fill(t.loss, { count: nf(lost) })}</span>}
            </div>
            {envIssues.map((issue) => (
              <div key={issue.kind} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 rounded-[9px] bg-amber-500/[0.08] px-3 py-2 text-[12.5px] leading-snug text-amber-800 dark:bg-amber-400/[0.08] dark:text-amber-200">
                <span className="min-w-0 flex-1 basis-56">{sentence(issue)}</span>
                {issue.kind !== "pullback" && issue.fix !== undefined && (
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      edit(env.id, { percent: issue.fix ?? 0 });
                      // The fix button goes away with its warning: focus the slider it changed.
                      document.getElementById(sliderId)?.querySelector<HTMLElement>("[role=slider]")?.focus();
                    }}
                  >
                    {fill(issue.kind === "jump" ? t.fixJump : t.fixAhead, { fix: issue.fix, prev: issue.prev ?? "" })}
                  </Button>
                )}
              </div>
            ))}
          </fieldset>
        );
      })}
      <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
        {(armed || phase === "failed") && <p className={cn("me-auto min-w-0 text-[12.5px]", phase === "failed" ? "text-red-700 dark:text-red-300" : "text-amber-800 dark:text-amber-200")}>{phase === "failed" ? t.failed : t.armedText}</p>}
        {dirty && phase !== "saving" && (
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(saved);
              onDraftChange?.(saved);
              setArmed(false);
              setPhase("idle");
              // Discard goes away with the changes: Save (still focusable) keeps the focus.
              saveRef.current?.focus();
            }}
          >
            {t.discard}
          </Button>
        )}
        <Button ref={saveRef} variant={armed ? "destructive" : "primary"} loading={phase === "saving"} aria-disabled={!dirty || undefined} onClick={() => void save()} className={cn(!dirty && phase !== "saved" && "opacity-55")}>
          {phase === "saving" ? t.saving : phase === "saved" && !dirty ? t.saved : armed ? t.saveArmed : risky ? fill(t.saveWarnings, { count: risky }) : t.save}
        </Button>
      </div>
      <span role="status" className="sr-only">
        {announce ? status : ""}
      </span>
    </div>
  );
}
