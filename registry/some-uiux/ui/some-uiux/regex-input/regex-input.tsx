"use client";
/** @registry name="regex-input" type="ui" title="Regex Input" description="A regular expression field with flag toggles that checks the pattern as you type, says what is wrong in plain words, warns about nested repetition that can hang on a near miss, and tests it live against your own text: matches highlighted in place, each with its capture groups. Matching runs in a worker that is stopped at a time limit, so a runaway pattern says it was stopped instead of freezing the page or reading as no match." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/regex-input.tsx @e12e427. */

/**
 * RegexInput: `/pattern/flags` in one field, then a test box. The pattern is compiled on every keystroke (cheap); matching
 * waits for a short pause and runs off the main thread. The status line always says which of these is true: no pattern,
 * an error, N matches, no match, only the first N shown, or stopped at the time limit (with the matches found so far).
 *
 * Changes from the source: the kit field look, buttons and textarea; an editable test box (controlled or not) instead of a
 * read-only sample; the worker body is a self-contained string, not rebuilt from Function.toString (which breaks under a
 * minifier); a time-limited run is reported as stopped, never as zero matches; empty matches are listed by position;
 * u and v switch each other off; a static warning for nested repetition; FormField wiring on the pattern input (id,
 * aria-describedby, aria-invalid, aria-required, disabled); one polite status region, debounced.
 */

import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { fieldClass, SURFACE } from "../field-class";
import { backtrackRisk, findRegexMatchesAsync, highlightSegments, normalizeFlags, REGEX_FLAGS, toggleFlag, validateRegex, type RegexFlag, type RegexMatchResult } from "./regex-utils";

export { backtrackRisk, findRegexMatches, findRegexMatchesAsync, highlightSegments, normalizeFlags, REGEX_FLAGS, toggleFlag, validateRegex, type RegexFlag, type RegexGroup, type RegexMatch, type RegexMatchResult, type RegexSegment, type RegexValidation } from "./regex-utils";

/** Every visible and spoken string. `{count}`, `{shown}`, `{ms}`, `{part}`, `{chars}` are filled in. */
export const REGEX_INPUT_MESSAGES = {
  patternLabel: "Regular expression pattern",
  flagsLabel: "Flags",
  sampleLabel: "Test text",
  samplePlaceholder: "Paste text to test against",
  idle: "Type a pattern to test it.",
  noSample: "Add test text to see matches.",
  testing: "Testing…",
  one: "1 match",
  many: "{count} matches",
  none: "No match in the test text.",
  firstOnly: "First {shown} matches shown.",
  unsearched: "The last {chars} characters were not searched.",
  timedOut: "Stopped after {ms} ms: this pattern takes too long on this text. Matches so far: {count}.",
  risk: "{part} repeats something that already repeats. On a near miss this can take forever.",
  empty: "empty at {index}",
  at: "at {index}",
  group: "Group {number}",
};
export type RegexInputMessages = typeof REGEX_INPUT_MESSAGES;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));
const DEFAULT_FLAGS: readonly RegexFlag[] = ["i", "m", "s", "u"];

export interface RegexInputProps {
  /** The pattern, without slashes. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (pattern: string) => void;
  flags?: string;
  defaultFlags?: string;
  onFlagsChange?: (flags: string) => void;
  /** Flags offered as toggles. Default i, m, s, u. Matching always finds every match (g). */
  availableFlags?: readonly RegexFlag[];
  /** The test text. Leave both undefined and set `showSample={false}` to hide the test box. */
  sample?: string;
  defaultSample?: string;
  onSampleChange?: (sample: string) => void;
  /** Show the test box, preview and match list. Default true. */
  showSample?: boolean;
  /** Matches listed and highlighted. Default 200. */
  maxMatches?: number;
  /** Characters of test text searched. Default 20,000. */
  maxSampleLength?: number;
  /** Time limit for one run, in ms. Default 200. */
  timeoutMs?: number;
  /** Rows in the match list before it scrolls. Default 6. */
  listRows?: number;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  /** Submits the pattern through a hidden input. */
  name?: string;
  /** Id of the pattern input, for a <label for> or FormField. */
  id?: string;
  /** Speak the status line when it settles. Default true. */
  announce?: boolean;
  messages?: Partial<RegexInputMessages>;
  className?: string;
  inputRef?: Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

export function RegexInput({
  value,
  defaultValue = "",
  onValueChange,
  flags: flagsProp,
  defaultFlags = "",
  onFlagsChange,
  availableFlags = DEFAULT_FLAGS,
  sample: sampleProp,
  defaultSample = "",
  onSampleChange,
  showSample = true,
  maxMatches = 200,
  maxSampleLength = 20000,
  timeoutMs = 200,
  listRows = 6,
  placeholder = "pattern",
  disabled = false,
  readOnly = false,
  name,
  id,
  announce = true,
  messages,
  className,
  inputRef,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
}: RegexInputProps) {
  const t = { ...REGEX_INPUT_MESSAGES, ...messages };
  const [innerPattern, setInnerPattern] = useState(defaultValue);
  const [innerFlags, setInnerFlags] = useState(() => normalizeFlags(defaultFlags));
  const [innerSample, setInnerSample] = useState(defaultSample);
  const pattern = value ?? innerPattern;
  const flags = flagsProp !== undefined ? normalizeFlags(flagsProp) : innerFlags;
  const sample = sampleProp ?? innerSample;
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(inputRef, () => input.current as HTMLInputElement);
  const auto = useId();
  const inputId = id ?? `${auto}-pattern`;
  const statusId = `${auto}-status`;
  const sampleId = `${auto}-sample`;

  // A <label for> (FormField's, or your own) names the input; the built-in name is only a fallback without one.
  const [labelled, setLabelled] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the label is found in the DOM after mount
    setLabelled(!!id && !!document.querySelector(`label[for="${CSS.escape(id)}"]`));
  }, [id]);
  const validation = useMemo(() => validateRegex(pattern, flags), [pattern, flags]);
  const risk = useMemo(() => (validation.valid ? backtrackRisk(pattern) : null), [pattern, validation.valid]);
  const key = showSample && validation.valid && pattern && sample ? JSON.stringify([pattern, flags, sample, maxMatches, maxSampleLength, timeoutMs]) : "";
  const [run, setRun] = useState<{ key: string; result: RegexMatchResult } | null>(null);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    // Wait for a pause in typing, then match off the main thread; say "Testing…" only if it takes a moment.
    const start = window.setTimeout(() => {
      void findRegexMatchesAsync(pattern, flags, sample, { maxMatches, maxSampleLength, timeoutMs, signal: controller.signal }).then((result) => {
        if (controller.signal.aborted) return;
        window.clearTimeout(slowTimer);
        setRun({ key, result });
        setSlow(false);
      });
    }, 120);
    const slowTimer = window.setTimeout(() => setSlow(true), 450);
    return () => {
      controller.abort();
      window.clearTimeout(start);
      window.clearTimeout(slowTimer);
    };
    // `key` covers every input of the run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const result = key && run?.key === key ? run.result : null;
  const matches = useMemo(() => result?.matches ?? [], [result]);
  const segments = useMemo(() => (result ? highlightSegments(sample, matches) : []), [result, sample, matches]);

  const invalid = !validation.valid || ariaInvalid === true || ariaInvalid === "true";
  const status: { text: string; tone: "error" | "warning" | "muted" | "ok" } = !validation.valid
    ? { text: validation.error ?? "", tone: "error" }
    : !pattern
      ? { text: showSample ? t.idle : "", tone: "muted" }
      : !showSample
        ? { text: "", tone: "muted" }
        : !sample
          ? { text: t.noSample, tone: "muted" }
          : !result
            ? { text: slow ? t.testing : "", tone: "muted" }
            : result.error
              ? { text: result.error, tone: "error" }
              : result.timedOut
                ? { text: fill(t.timedOut, { ms: timeoutMs, count: matches.length }), tone: "warning" }
                : {
                    text: [matches.length ? (matches.length === 1 ? t.one : fill(t.many, { count: matches.length.toLocaleString("en-US") })) : t.none, result.truncated && matches.length >= maxMatches ? fill(t.firstOnly, { shown: maxMatches }) : "", result.unsearched ? fill(t.unsearched, { chars: result.unsearched.toLocaleString("en-US") }) : ""].filter(Boolean).join(" "),
                    tone: matches.length ? "ok" : "muted",
                  };

  const [spoken, setSpoken] = useState("");
  // Spoken only once the pattern, flags or text differ from what the page opened with, so nothing is read on load.
  const [start] = useState(() => `${pattern}\u0000${flags}\u0000${sample}`);
  const [changed, setChanged] = useState(false);
  if (!changed && start !== `${pattern}\u0000${flags}\u0000${sample}`) setChanged(true);
  useEffect(() => {
    if (!announce || !changed || status.text === t.testing) return;
    const timer = window.setTimeout(() => setSpoken(status.text), 700);
    return () => window.clearTimeout(timer);
  }, [announce, changed, status.text, t.testing]);

  const setPattern = (next: string) => {
    if (value === undefined) setInnerPattern(next);
    onValueChange?.(next);
  };
  const setFlags = (next: string) => {
    if (flagsProp === undefined) setInnerFlags(next);
    onFlagsChange?.(next);
  };
  const setSample = (next: string) => {
    if (sampleProp === undefined) setInnerSample(next);
    onSampleChange?.(next);
  };

  const TONE = { error: "text-red-700 dark:text-red-300", warning: "text-amber-800 dark:text-amber-200", muted: "text-muted-foreground", ok: "text-foreground" };

  return (
    <div data-slot="regex-input" data-state={invalid ? "invalid" : result?.timedOut ? "stopped" : "ok"} className={cn("grid w-full max-w-xl min-w-0 gap-2 text-[13.5px]", className)}>
      {/* /pattern/flags is code: it reads left to right on an RTL page too. */}
      <div
        dir="ltr"
        data-invalid={invalid || undefined}
        className={cn(
          "flex min-h-8 min-w-0 items-center gap-1 rounded-[9px] pl-3 pointer-coarse:min-h-10",
          availableFlags.length ? "pr-1" : "pr-3",
          SURFACE,
          "focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          "data-[invalid]:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        <span aria-hidden="true" className="font-mono text-muted-foreground select-none">
          /
        </span>
        <input
          ref={input}
          id={inputId}
          type="text"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label={labelledBy || (labelled && !ariaLabel) ? undefined : (ariaLabel ?? t.patternLabel)}
          aria-labelledby={labelledBy}
          aria-invalid={invalid || undefined}
          aria-required={ariaRequired === true || ariaRequired === "true" || undefined}
          aria-describedby={cn(statusId, describedBy)}
          className="h-full min-w-0 flex-1 bg-transparent py-1.5 font-mono text-[13px] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        <span aria-hidden="true" className="font-mono text-muted-foreground select-none">
          /<span className="text-foreground">{flags.replace(/[^dimsuvy]/g, "")}</span>
        </span>
        {availableFlags.length > 0 && (
          <div role="group" aria-label={t.flagsLabel} className="ml-1 flex items-center gap-0.5 border-l border-border pl-1">
            {availableFlags.map((flag) => {
              const info = REGEX_FLAGS[flag];
              const on = flags.includes(flag);
              return (
                <button
                  key={flag}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${info.label} (${flag})`}
                  title={`${info.label}: ${info.description}`}
                  disabled={disabled || readOnly}
                  onClick={() => setFlags(toggleFlag(flags, flag))}
                  className={cn(
                    "grid size-6 cursor-pointer place-items-center rounded-[6px] font-mono text-[12px] font-semibold transition-colors duration-(--su-dur-fast) disabled:cursor-not-allowed pointer-coarse:size-8",
                    on ? "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))]" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    focusRing,
                  )}
                >
                  {flag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div id={statusId} className="grid gap-1 text-[12.5px] leading-snug empty:hidden">
        {status.text && <p className={TONE[status.tone]}>{status.text}</p>}
        {risk && <p className="text-amber-800 dark:text-amber-200">{fill(t.risk, { part: `/${risk}/` })}</p>}
      </div>

      {showSample && (
        <div className="grid gap-1.5">
          <label htmlFor={sampleId} className="text-[12.5px] font-medium text-muted-foreground">
            {t.sampleLabel}
          </label>
          <textarea
            id={sampleId}
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            placeholder={t.samplePlaceholder}
            disabled={disabled}
            rows={4}
            spellCheck={false}
            className={cn(fieldClass, "min-h-16 resize-y px-3 py-2 font-mono text-[12.5px] leading-relaxed")}
          />
          {result && matches.length > 0 && (
            <>
              <pre aria-hidden="true" className="max-h-40 overflow-auto rounded-[9px] bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] px-3 py-2 font-mono text-[12.5px] leading-relaxed break-words whitespace-pre-wrap">
                {segments.map((s, i) =>
                  s.match ? (
                    <mark key={i} className={cn("rounded-[3px] text-foreground shadow-[inset_0_-1.5px_0_var(--su-accent,var(--primary))]", s.match % 2 ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_16%,transparent)]" : "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_28%,transparent)]")}>
                      {s.text}
                    </mark>
                  ) : (
                    <span key={i}>{s.text}</span>
                  ),
                )}
              </pre>
              <ol aria-label={status.text} className="grid divide-y divide-border overflow-auto rounded-[9px] border border-border text-[12.5px]" style={{ maxHeight: `${listRows * 2.25 + 0.25}rem` }}>
                {matches.map((m, i) => (
                  <li key={`${m.index}-${i}`} className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 px-3 py-1.5">
                    <span className="w-6 flex-none text-right text-[11.5px] text-muted-foreground tabular-nums">{i + 1}</span>
                    {m.text ? <code className="min-w-0 rounded-[4px] bg-muted px-1 font-mono [overflow-wrap:anywhere] whitespace-pre-wrap">{m.text}</code> : <span className="text-muted-foreground italic">{fill(t.empty, { index: m.index })}</span>}
                    {m.text && <span className="text-[11.5px] text-muted-foreground tabular-nums">{fill(t.at, { index: m.index })}</span>}
                    {m.groups.map((g) => (
                      <span key={g.number} className="min-w-0 text-[11.5px] text-muted-foreground [overflow-wrap:anywhere]">
                        {g.name ?? fill(t.group, { number: g.number })}: <code className="font-mono text-foreground">{g.value || "\u2205"}</code>
                      </span>
                    ))}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      )}
      {name && <input type="hidden" name={name} value={pattern} />}
      <span role="status" className="sr-only">
        {spoken}
      </span>
    </div>
  );
}
