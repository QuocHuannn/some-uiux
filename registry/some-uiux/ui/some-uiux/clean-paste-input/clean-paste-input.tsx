"use client";
/** @registry name="clean-paste-input" type="ui" title="Clean Paste Input" description="A text field for IDs, codes, handles and addresses that cleans what a copy drags along: zero-width characters, direction controls, soft hyphens, tag-character smuggling and odd spaces are removed from every paste on the spot, with Undo and a list of what went. Hidden characters that arrive another way get a one-tap fix, and look-alike letters (a Cyrillic р inside a Latin word, fullwidth or styled letters) are marked in a readback with an offer to use the plain ones." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/clean-paste-input/clean-paste-input.tsx and registry/default/homoglyph-guard/homoglyph-guard.tsx @51b9077. */

/**
 * CleanPasteInput: the field cleans a paste before it lands and says what it removed ("Removed 3 hidden characters: 2
 * zero-width spaces, 1 right-to-left mark"), with Undo that puts the paste back exactly. It never changes visible letters
 * on its own: look-alikes and styled letters are shown in a readback with each one marked and named, and "Use plain
 * letters" swaps them only when you press it; "Keep" accepts the value as typed until it changes.
 *
 * Changes from the source: one field for both upstream items; the invisible pass is ai-paste-guard's stripper (it keeps
 * the joiners emoji and Persian or Indic text need, and decodes selector smuggling) plus the marks and fillers it leaves;
 * marks in the readback sit at exact code-unit offsets; the ambiguous 0/O and 1/l rule is dropped; every button that goes
 * away hands focus back to the field with the caret placed; the kit field, buttons and status inks; FormField wiring.
 */

import { useEffect, useId, useImperativeHandle, useRef, useState, type ClipboardEvent, type ComponentProps, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { fieldClass } from "../field-class";
import { cleanHidden, findLookalikes, type CleanReport } from "./lookalike";

export { cleanHidden, codePoint, findLookalikes, type CleanReport, type LookalikeFinding, type LookalikeKind, type LookalikeReport } from "./lookalike";

/** Every visible string. `{count}`, `{list}`, `{plain}` are filled in. */
export const CLEAN_PASTE_MESSAGES = {
  removed: "Removed {count} hidden {chars} from the paste: {list}.",
  trimmed: "Trimmed the spaces around the paste.",
  char: "character",
  chars: "characters",
  undo: "Undo",
  contains: "Contains {count} hidden {chars}: {list}.",
  remove: "Remove them",
  lookalike: "{count} {chars} not what {they} look like.",
  lookalikeOne: "character is",
  lookalikeMany: "characters are",
  it: "it",
  they: "they",
  usePlain: "Use {plain}",
  keep: "Keep",
  looksLike: "looks like",
};
export type CleanPasteMessages = typeof CLEAN_PASTE_MESSAGES;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));
const list = (found: CleanReport["found"]) => found.map((f) => `${f.count} ${f.label}${f.count === 1 ? "" : "s"}`).join(", ");

type Field = HTMLInputElement & HTMLTextAreaElement;

export interface CleanPasteInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "size"> {
  /** Visible label. Leave out inside a FormField. */
  label?: ReactNode;
  /** Help under the field while there is nothing to report. */
  hint?: ReactNode;
  /** A textarea instead of one line. */
  multiline?: boolean;
  rows?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Trim spaces when a paste replaces the whole value. Default true. */
  trim?: boolean;
  /** Mark look-alike and styled letters. Default "warn"; "off" for free text in any script. */
  lookalikes?: "warn" | "off";
  messages?: Partial<CleanPasteMessages>;
  ref?: Ref<HTMLInputElement | HTMLTextAreaElement>;
}

export function CleanPasteInput({ label, hint, multiline = false, rows = 3, value, defaultValue = "", onValueChange, trim = true, lookalikes = "warn", messages, id, className, onPaste, disabled, ref, "aria-describedby": describedBy, ...rest }: CleanPasteInputProps) {
  const t = { ...CLEAN_PASTE_MESSAGES, ...messages };
  const [inner, setInner] = useState(defaultValue);
  const [undo, setUndo] = useState<{ before: string; after: string; caret: number; report: CleanReport; trimmed: boolean } | null>(null);
  const [kept, setKept] = useState<string | null>(null);
  const field = useRef<Field>(null);
  const caretAfter = useRef<number | null>(null);
  const auto = useId();
  const fieldId = id ?? auto;
  const noticeId = `${fieldId}-notice`;
  const text = value ?? inner;
  // The notices for a starting value are shown but not spoken: the status region speaks only once the value has changed.
  const [start] = useState(text);
  const [changed, setChanged] = useState(false);
  if (!changed && text !== start) setChanged(true);
  useImperativeHandle(ref, () => field.current as Field);

  // Put the caret where it belongs after a programmatic change (React restores the old one otherwise).
  useEffect(() => {
    if (caretAfter.current === null || !field.current) return;
    const at = caretAfter.current;
    caretAfter.current = null;
    field.current.setSelectionRange(at, at);
  });

  const update = (next: string, caret?: number) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
    if (caret !== undefined) caretAfter.current = caret;
  };

  const handlePaste = (e: ClipboardEvent<Field>) => {
    onPaste?.(e as ClipboardEvent<HTMLInputElement>);
    if (e.defaultPrevented || disabled || rest.readOnly) return;
    const pasted = e.clipboardData.getData("text/plain");
    const el = e.currentTarget;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const report = cleanHidden(pasted);
    const whole = start === 0 && end === text.length;
    // One line: line breaks become spaces, as the browser would do with a plain paste.
    const joined = multiline ? report.text : report.text.replace(/\r?\n/g, " ");
    const cleaned = whole && trim ? joined.trim() : joined;
    const trimmed = cleaned.length !== joined.length;
    if (!report.total && !trimmed) return;
    e.preventDefault();
    const next = text.slice(0, start) + cleaned + text.slice(end);
    const caret = start + cleaned.length;
    update(next, caret);
    setChanged(true);
    const raw = pasted.replace(/\r?\n/g, multiline ? "\n" : " ");
    setUndo({ before: text.slice(0, start) + raw + text.slice(end), after: next, caret: start + raw.length, report, trimmed });
  };

  // Undo only while the value is still what the cleaned paste produced.
  const canUndo = undo && undo.after === text;
  const leftover = canUndo ? null : cleanHidden(text);
  const hidden = leftover && leftover.total > 0 ? leftover : null;
  const looks = lookalikes === "warn" && kept !== text ? findLookalikes(text) : null;
  const flagged = looks && looks.findings.length > 0 ? looks : null;

  const removedText = canUndo ? (undo.report.total ? fill(t.removed, { count: undo.report.total, chars: undo.report.total === 1 ? t.char : t.chars, list: list(undo.report.found) }) : t.trimmed) : "";
  const hiddenText = hidden ? fill(t.contains, { count: hidden.total, chars: hidden.total === 1 ? t.char : t.chars, list: list(hidden.found) }) : "";
  const lookText = flagged ? fill(t.lookalike, { count: flagged.findings.length, chars: flagged.findings.length === 1 ? t.lookalikeOne : t.lookalikeMany, they: flagged.findings.length === 1 ? t.it : t.they }) : "";

  const refocus = (caret = text.length) => {
    caretAfter.current = caret;
    field.current?.focus();
  };

  const props = {
    ref: field,
    id: fieldId,
    value: text,
    disabled,
    onPaste: handlePaste,
    onChange: (e: { target: { value: string } }) => update(e.target.value),
    "aria-describedby": cn(noticeId, describedBy),
    className: cn(fieldClass, multiline ? "min-h-16 resize-y px-3 py-2 leading-relaxed" : "h-8 px-3 pointer-coarse:h-10", flagged || hidden ? "shadow-[0_0_0_1px_rgb(217_119_6/0.55),0_0_0_4px_rgb(217_119_6/0.1)]" : ""),
    ...rest,
  };

  return (
    <div data-slot="clean-paste-input" data-state={flagged || hidden ? "warning" : canUndo ? "cleaned" : "idle"} className={cn("grid w-full max-w-md min-w-0 gap-1.5", className)}>
      {label && (
        <label htmlFor={fieldId} className="w-fit text-[13px] font-medium">
          {label}
        </label>
      )}
      {/* One set of props for both fields; the textarea takes the same attributes the input does. */}
      {multiline ? <textarea rows={rows} {...(props as unknown as ComponentProps<"textarea">)} /> : <input type="text" {...props} />}
      {/* Only the sentences are spoken; the buttons beside them are not part of the announcement. */}
      <span role="status" className="sr-only">
        {changed ? [removedText, hiddenText, lookText].filter(Boolean).join(" ") : ""}
      </span>
      <div id={noticeId} className="grid min-h-5 gap-2 text-[12.5px] leading-snug empty:min-h-0">
        {canUndo ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 flex-none text-emerald-700 dark:text-emerald-400">
              <path d="M3.5 8.5 6.5 11.5 12.5 5" />
            </svg>
            <span className="min-w-0 text-foreground">{removedText}</span>
            <Button
              variant="quiet"
              size="sm"
              disabled={disabled}
              onClick={() => {
                const back = undo;
                setUndo(null);
                update(back.before);
                refocus(back.caret);
              }}
            >
              {t.undo}
            </Button>
          </p>
        ) : hidden ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-amber-800 dark:text-amber-200">
            <span className="min-w-0">{hiddenText}</span>
            <Button
              variant="secondary"
              size="xs"
              disabled={disabled}
              onClick={() => {
                update(hidden.text);
                refocus(hidden.text.length);
              }}
            >
              {t.remove}
            </Button>
          </p>
        ) : !flagged && hint ? (
          <p className="text-muted-foreground">{hint}</p>
        ) : null}
        {flagged && (
          <div className="grid gap-2 rounded-[10px] bg-amber-500/[0.08] px-3 py-2.5 dark:bg-amber-400/[0.08]">
            <p className="text-amber-800 dark:text-amber-200">{lookText}</p>
            <p className="font-mono text-[13px] break-all whitespace-pre-wrap text-foreground">
              {(() => {
                const out: ReactNode[] = [];
                let at = 0;
                flagged.findings.forEach((f, i) => {
                  if (f.start > at) out.push(<span key={`t${i}`}>{text.slice(at, f.start)}</span>);
                  out.push(
                    <mark key={`m${i}`} className="rounded-[3px] bg-amber-400/35 px-px text-foreground shadow-[inset_0_-1.5px_0_rgb(217_119_6)] dark:bg-amber-300/25">
                      {f.char}
                    </mark>,
                  );
                  at = f.end;
                });
                if (at < text.length) out.push(<span key="tail">{text.slice(at)}</span>);
                return out;
              })()}
            </p>
            <ul className="grid gap-0.5 text-muted-foreground">
              {flagged.findings.slice(0, 6).map((f) => (
                <li key={f.start} className="[overflow-wrap:anywhere]">
                  <span className="font-mono text-foreground">{f.char}</span> {f.codePoint} {f.name.toLowerCase()}
                  {f.looksLike && (
                    <>
                      {" "}
                      {t.looksLike} <span className="font-mono text-foreground">{f.looksLike}</span>
                    </>
                  )}
                </li>
              ))}
              {flagged.findings.length > 6 && <li>…</li>}
            </ul>
            <div className="flex flex-wrap gap-1.5">
              {flagged.plain !== null && (
                <Button
                  variant="primary"
                  size="xs"
                  disabled={disabled}
                  className="max-w-full"
                  onClick={() => {
                    const plain = flagged.plain ?? text;
                    update(plain);
                    refocus(plain.length);
                  }}
                >
                  <span className="truncate">{fill(t.usePlain, { plain: flagged.plain.length > 40 ? `${flagged.plain.slice(0, 39)}…` : flagged.plain })}</span>
                </Button>
              )}
              <Button
                variant="secondary"
                size="xs"
                disabled={disabled}
                onClick={() => {
                  setKept(text);
                  refocus();
                }}
              >
                {t.keep}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
