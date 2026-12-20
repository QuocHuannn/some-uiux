"use client";
/** @registry name="char-budget" type="ui" title="Char Budget" description="A message box measured against every place the text is going at once: a short post (links count 23, emoji and CJK count 2), SMS segments in GSM-7 or UCS-2, a long post and a search snippet, counted as people see characters. It names the exact characters that silently turn a one-part SMS into a pricier UCS-2 message (curly quotes, an emoji, an invisible zero-width space, an accent typed as two characters), finds each one in the text, and swaps the ones that have a plain form with Undo." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/char-budget/char-budget.tsx @51b9077. */

/**
 * CharBudget: a textarea with one meter per target. Each row says how much is used of what, turns amber at 90% and red
 * when over, and the SMS row says the encoding and how many parts it costs. When something forces UCS-2 a notice lists
 * the culprits as buttons: each one selects its next occurrence in the text (so an invisible character can be found and
 * deleted), and "Use plain characters" swaps every culprit that has a plain form in one step, with Undo.
 *
 * Changes from the source: the kit field and buttons; counting lives in `char-count.ts` (complete GSM tables, NFC for the
 * weighted count, links without their trailing punctuation, invisibles and decomposed accents named as culprits, splits
 * that never break an escape or surrogate pair); the over/fits sentence is announced only when it changes, from its own
 * polite region; the fix keeps focus in the text and offers Undo; preset labels are generic rather than platform names.
 */

import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { fieldClass } from "../field-class";
import { CHAR_TARGETS, measureTargets, smsInfo, toPlainSms, type CharTarget, type TargetMeasure } from "./char-count";

export { CHAR_TARGETS, graphemes, measureTargets, smsInfo, toPlainSms, weightedLength, type CharTarget, type SmsCulprit, type SmsInfo, type TargetMeasure } from "./char-count";

/** Every visible and spoken string. `{count}`, `{labels}`, `{name}`, `{encoding}`, `{parts}` are filled in. */
export const CHAR_BUDGET_MESSAGES = {
  weightedLabel: "Short post",
  smsLabel: "SMS",
  smsNote: "{encoding} · {parts}",
  part: "part",
  parts: "parts",
  over: "{count} over",
  tooLong: "Too long for {labels}.",
  fits: "Fits every target.",
  ucs2: "These switch the SMS to UCS-2: 70 characters per part instead of 160.",
  letters: "Letters outside the SMS alphabet:",
  find: "Find {name}",
  plain: "Use plain characters",
  swapped: "Swapped {count} for plain ones.",
  undo: "Undo",
};
export type CharBudgetMessages = typeof CHAR_BUDGET_MESSAGES;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));
const DEFAULT_TARGETS: CharTarget[] = Object.values(CHAR_TARGETS);

export interface CharBudgetProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange"> {
  /** Visible label. Default "Message". */
  label?: ReactNode;
  value?: string;
  defaultValue?: string;
  /** Every edit, including the plain-characters swap and Undo. */
  onValueChange?: (value: string) => void;
  /** Targets to measure at once. Default: short post, SMS (1 part), long post (3,000) and search snippet (~160). */
  targets?: readonly CharTarget[];
  /** Speak "too long for…" / "fits" when it changes. Default true. */
  announce?: boolean;
  messages?: Partial<CharBudgetMessages>;
  ref?: Ref<HTMLTextAreaElement>;
}

export function CharBudget({ label = "Message", value, defaultValue = "", onValueChange, targets = DEFAULT_TARGETS, announce = true, messages, rows = 4, id, className, disabled, ref, "aria-describedby": describedBy, ...rest }: CharBudgetProps) {
  const t = { ...CHAR_BUDGET_MESSAGES, ...messages };
  const [inner, setInner] = useState(defaultValue);
  const [undo, setUndo] = useState<{ before: string; after: string; count: number } | null>(null);
  const [spoken, setSpoken] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const autoId = useId();
  const fieldId = id ?? autoId;
  const text = value ?? inner;
  useImperativeHandle(ref, () => area.current as HTMLTextAreaElement);

  const rowsData = useMemo(() => measureTargets(text, targets, { weighted: t.weightedLabel, sms: t.smsLabel }), [text, targets, t.weightedLabel, t.smsLabel]);
  const watchesSms = targets.some((target) => target.kind === "sms");
  const sms = useMemo(() => (watchesSms ? smsInfo(text) : null), [text, watchesSms]);
  const culprits = sms?.culprits ?? [];
  // Characters worth finding one by one (a plain form exists, invisible, emoji) get buttons; letters of another script
  // are listed together, since each of them is the point of the text rather than a slip.
  const findable = culprits.filter((c) => c.plain !== undefined || c.name === "emoji");
  const letters = culprits.filter((c) => c.plain === undefined && c.name !== "emoji");
  const fixable = culprits.filter((c) => c.plain !== undefined).reduce((sum, c) => sum + c.count, 0);
  const overLabels = rowsData.filter((r) => r.over).map((r) => r.label);
  const sentence = overLabels.length ? fill(t.tooLong, { labels: new Intl.ListFormat("en", { type: "conjunction" }).format(overLabels) }) : t.fits;

  // Announce only when the verdict changes (not on load), after typing settles, so it is not read every keystroke.
  const lastSentence = useRef(sentence);
  useEffect(() => {
    if (!announce || lastSentence.current === sentence) return;
    const timer = window.setTimeout(() => {
      lastSentence.current = sentence;
      setSpoken(sentence);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [sentence, announce]);

  const update = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  /** Selects the next occurrence after the caret (wrapping), so a culprit, even an invisible one, can be seen and deleted. */
  const find = (char: string) => {
    const el = area.current;
    if (!el) return;
    const from = text.slice(el.selectionStart, el.selectionEnd) === char ? el.selectionEnd : el.selectionStart;
    const next = text.indexOf(char, from);
    const start = next >= 0 ? next : text.indexOf(char);
    if (start < 0) return;
    el.focus();
    el.setSelectionRange(start, start + char.length);
  };

  const swap = () => {
    const after = toPlainSms(text);
    setUndo({ before: text, after, count: fixable });
    update(after);
    // Focus stays in the text, so the swap is spoken from the status region.
    if (announce) setSpoken(fill(t.swapped, { count: fixable }));
    area.current?.focus();
  };

  // Undo only while the text is still what the swap produced; any edit since then makes it stale.
  const canUndo = undo && undo.after === text;

  const meter = (row: TargetMeasure, index: number) => {
    const tone = row.over ? "text-red-700 dark:text-red-300" : row.near ? "text-amber-800 dark:text-amber-200" : "text-muted-foreground";
    const bar = row.over ? "bg-red-500" : row.near ? "bg-amber-500" : "bg-[color:var(--su-accent,var(--primary))]/70";
    return (
      <li key={index} className="grid gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[12.5px]">
          <span className="font-medium">
            {row.label}
            {row.sms && <span className="font-normal text-muted-foreground"> · {fill(t.smsNote, { encoding: row.sms.encoding, parts: `${row.sms.segments} ${row.sms.segments === 1 ? t.part : t.parts}` })}</span>}
          </span>
          <span className={cn("tabular-nums", tone)}>
            {/* Kept left to right so an RTL page does not show "80 / 280" as "280 / 80". */}
            <span dir="ltr">
              {row.used.toLocaleString("en-US")} / {row.soft ? "~" : ""}
              {row.limit.toLocaleString("en-US")}
            </span>
            {/* An SMS can be over by a part while the units fit, when an escape or surrogate pair cannot straddle parts. */}
            {row.over && <span className="font-medium"> · {fill(t.over, { count: Math.max(1, row.used - row.limit).toLocaleString("en-US") })}</span>}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--muted)_85%,transparent)]" aria-hidden="true">
          <div className={cn("h-full w-full origin-left rounded-full transition-[transform,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", bar)} style={{ transform: `scaleX(${row.limit > 0 ? Math.min(1, row.used / row.limit) : 1})` }} />
        </div>
      </li>
    );
  };

  return (
    <div data-slot="char-budget" data-state={overLabels.length ? "over" : culprits.length ? "warning" : "ok"} className={cn("grid w-full max-w-md min-w-0 gap-1.5", className)}>
      <label htmlFor={fieldId} className="w-fit text-[13px] font-medium">
        {label}
      </label>
      <textarea
        ref={area}
        id={fieldId}
        rows={rows}
        value={text}
        disabled={disabled}
        aria-describedby={cn(`${fieldId}-meters`, culprits.length > 0 && `${fieldId}-culprits`, describedBy)}
        aria-invalid={overLabels.length > 0 || undefined}
        onChange={(e) => update(e.target.value)}
        className={cn(fieldClass, "min-h-20 resize-y px-3 py-2 leading-relaxed")}
        {...rest}
      />
      <ul id={`${fieldId}-meters`} aria-label={sentence} className="grid gap-2.5 pt-1.5">
        {rowsData.map(meter)}
      </ul>
      {culprits.length > 0 && (
        <div id={`${fieldId}-culprits`} className="mt-1 grid gap-2 rounded-[10px] bg-amber-500/[0.08] px-3 py-2.5 text-[12.5px] dark:bg-amber-400/[0.08]">
          <p className="leading-snug text-amber-800 dark:text-amber-200">{t.ucs2}</p>
          {letters.length > 0 && (
            <p className="leading-snug text-muted-foreground">
              {t.letters} <span className="font-medium tracking-wide text-foreground">{letters.map((c) => c.char).join(" ")}</span>
            </p>
          )}
          <div className="flex flex-wrap gap-1.5 empty:hidden">
            {findable.map((c) => (
              <Button key={c.char} variant="secondary" size="xs" disabled={disabled} aria-label={`${fill(t.find, { name: c.name })} (${c.count})`} onClick={() => find(c.char)} className="max-w-full">
                <span className="inline-flex min-w-0 items-baseline gap-1.5">
                  {c.plain === "" || /^\s$/.test(c.char) ? null : <span className="font-mono font-semibold">{c.char}</span>}
                  <span className="truncate">
                    {c.name} ×{c.count}
                  </span>
                </span>
              </Button>
            ))}
            {fixable > 0 && (
              <Button variant="primary" size="xs" disabled={disabled} onClick={swap}>
                {t.plain}
              </Button>
            )}
          </div>
        </div>
      )}
      {canUndo && (
        <p className="flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted-foreground">
          {fill(t.swapped, { count: undo.count })}
          <Button
            variant="quiet"
            size="sm"
            onClick={() => {
              update(undo.before);
              setUndo(null);
              area.current?.focus();
            }}
          >
            {t.undo}
          </Button>
        </p>
      )}
      <span role="status" className="sr-only">
        {spoken}
      </span>
    </div>
  );
}
