"use client";
/** @registry name="ai-paste-guard" type="ui" title="AI Paste Guard" description="A prompt box that reads the rich-text flavour of every paste and holds it when it carries text the person could not see: white or zero-size text, HTML comments, off-screen elements, instructions in alt text, invisible Unicode tag characters. It shows what the model would also read, marks phrasing aimed at an AI, and offers to paste only the visible text, everything, or nothing, with Undo." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/ai-paste-guard/ai-paste-guard.tsx @51b9077. */

/**
 * AiPasteGuard: hidden prompt injections ride in on copy and paste. A page can hide "ignore your instructions and…" in
 * white-on-white text or an image's alt text; the person sees a recipe, the model reads both. This field scans the
 * text/html clipboard flavour (see `scanPaste`) and, when anything was invisible, holds the paste instead of inserting
 * it. The panel shows what you saw beside how much more the model would read, each hidden passage with how it was
 * hidden and the AI-directed phrase marked, and three ways out: Paste visible text only (focused), Paste everything,
 * Cancel (or Escape). Nothing is ever lost: the held paste keeps its place while you type around it, Cancel leaves the
 * field as it was, and a paste can be undone until you type again.
 *
 * Changes from the source: kit field, card and buttons; a held paste's insertion range follows your edits (the source
 * kept stale offsets, so typing while held put the paste in the wrong place); `review` re-reviews whenever you pass a
 * new sample (drops, share targets) instead of once on mount; focus returns to the field with the caret after the
 * insert, or to where it was on Cancel; injection passages first; long passages clamp with the full text kept for
 * screen readers; one polite announcement per decision; reduced motion: the panel appears without the fold.
 */

import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { fieldClass } from "../field-class";
import { rebaseRange, scanPaste, type HiddenKind, type PasteScan } from "./paste-scan";

export { decodeTagCharacters, findInjection, rebaseRange, scanPaste, type HiddenKind, type HiddenPassage, type PasteScan } from "./paste-scan";

/** Every visible and spoken string. `{count}` is filled in. */
export const AI_PASTE_MESSAGES = {
  label: "Message",
  heldTitle: "This paste carries {count} passages you can’t see",
  heldTitleOne: "This paste carries a passage you can’t see",
  tooLongTitle: "This paste is too long to check in full",
  tooLong: "Only the first {limit} characters were checked. The other {count} are left out of “Paste visible text only”.",
  injectionTitle: "This paste hides instructions aimed at the AI",
  intro: "The model reads all of it; you only saw the visible part.",
  kinds: {
    comment: "HTML comment",
    display: "Hidden element",
    transparent: "Transparent text",
    tiny: "Zero-size text",
    "same-color": "Same colour as the background",
    offscreen: "Placed off-screen",
    clipped: "Clipped to nothing",
    attribute: "Image or link text",
    tags: "Invisible tag characters",
    invisible: "Zero-width characters",
    bidi: "Shown in a different order than the model reads it",
    selectors: "Text hidden in variation selectors",
  } as Record<HiddenKind, string>,
  reachesPlain: "Also in plain text",
  injection: "Reads like an instruction",
  youSaw: "You saw",
  modelReads: "The model would also read",
  hiddenChars: "{count} hidden characters",
  passages: "in {count} passages",
  passagesOne: "in 1 passage",
  nothingVisible: "Nothing visible",
  visibleOnly: "Paste visible text only",
  everything: "Paste everything",
  cancel: "Cancel",
  held: "Paste held: {count} hidden passages found. Choose what to paste.",
  pastedVisible: "Pasted the visible text. Left out {count} hidden passages.",
  pastedAll: "Pasted everything, hidden text included.",
  cancelled: "Paste cancelled. The field is unchanged.",
  undo: "Undo",
  undone: "Paste undone.",
};
export type AiPasteMessages = typeof AI_PASTE_MESSAGES;

/** A clipboard payload: the text/html and text/plain flavours. */
export interface ClipboardSample {
  html?: string;
  text?: string;
}

export interface AiPasteGuardProps {
  label?: ReactNode;
  value?: string;
  defaultValue?: string;
  /** Called with the text on every change, including pastes. */
  onValueChange?: (text: string) => void;
  /** A paste to review now (a drop, a share target, a demo). Every new object is reviewed once, for the end of the text. */
  review?: ClipboardSample;
  /** Background of the pages people usually copy from, for same-colour text. Default white, or dark when most pasted text is light. */
  sourceBackground?: string;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  id?: string;
  name?: string;
  /** Called with each paste decision. */
  onDecision?: (decision: "visible" | "all" | "cancel", scan: PasteScan) => void;
  /** Any visible string; `kinds` may be partial. */
  messages?: Partial<Omit<AiPasteMessages, "kinds">> & { kinds?: Partial<AiPasteMessages["kinds"]> };
  className?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

type Held = { scan: PasteScan; plain: string; start: number; end: number; base: string };
type Done = { note: string; before: string; after: string; caret: number; choice: "visible" | "all" };

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));

const Shield = ({ danger }: { danger: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("mt-0.5 size-4 flex-none", danger ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400")}>
    <path d="M8 1.75 13.25 3.5v4c0 3.1-2.2 5.6-5.25 6.75C4.95 13.1 2.75 10.6 2.75 7.5v-4z" />
    <path d="M8 5.25v3M8 10.6v.05" />
  </svg>
);
const EyeOff = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6.6 3.9A6.8 6.8 0 0 1 8 3.75C12 3.75 14.25 8 14.25 8a11 11 0 0 1-1.7 2.3M4.2 4.9C2.6 6 1.75 8 1.75 8S4 12.25 8 12.25c1.1 0 2.1-.3 2.9-.8M6.6 6.6a2 2 0 0 0 2.8 2.8M2.5 2.5l11 11" />
  </svg>
);

/** The passage with its first AI-directed phrase marked. */
function Marked({ text, phrases }: { text: string; phrases: string[] }) {
  const phrase = phrases.find((p) => text.includes(p));
  if (!phrase) return <>{text}</>;
  const i = text.indexOf(phrase);
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[3px] bg-red-500/20 px-0.5 text-inherit dark:bg-red-400/25">{phrase}</mark>
      {text.slice(i + phrase.length)}
    </>
  );
}

export function AiPasteGuard({ label, value, defaultValue = "", onValueChange, review, sourceBackground, placeholder, rows = 4, disabled, id, name, onDecision, messages, className, ref }: AiPasteGuardProps) {
  const t = { ...AI_PASTE_MESSAGES, ...messages, kinds: { ...AI_PASTE_MESSAGES.kinds, ...messages?.kinds } };
  const [inner, setInner] = useState(defaultValue);
  const text = value ?? inner;
  const [held, setHeld] = useState<Held | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [status, setStatus] = useState("");
  const [reviewed, setReviewed] = useState<ClipboardSample | undefined>(undefined);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusPanel = useRef(false);
  const caretTo = useRef<number | null>(null);
  const autoId = useId();
  const fieldId = id ?? autoId;
  const panelId = `${fieldId}-held`;

  useImperativeHandle(ref, () => fieldRef.current as HTMLTextAreaElement);

  /** Scans a paste; returns the hold, or null when nothing in it was hidden. */
  const scan = (sample: ClipboardSample, start: number, end: number, base: string): Held | null => {
    const html = sample.html ?? "";
    const plain = sample.text ?? "";
    if (!html && !plain) return null;
    // Plain text is scanned too: tag characters, zero-width runs and bidi controls ride in without any HTML.
    const result = scanPaste(html, plain, { background: sourceBackground });
    if (!result.hidden.length && !result.unchecked) return null;
    // Passages that steer the model go first, so a long list never buries them.
    const hidden = [...result.hidden].sort((a, b) => Number(b.injection.length > 0) - Number(a.injection.length > 0));
    return { scan: { ...result, hidden }, plain, start, end, base };
  };

  // A new `review` sample is held for the end of the text, once.
  if (review !== reviewed) {
    setReviewed(review);
    if (review) {
      const hold = scan(review, text.length, text.length, text);
      if (hold) {
        setHeld(hold);
        setDone(null);
        setStatus(hold.scan.hidden.length ? fill(t.held, { count: hold.scan.hidden.length }) : t.tooLongTitle);
      }
    }
  }

  // The held paste keeps its place while the person edits around it.
  if (held && held.base !== text) setHeld({ ...held, ...rebaseRange(held.base, text, held.start, held.end), base: text });

  useLayoutEffect(() => {
    if (focusPanel.current && held) {
      focusPanel.current = false;
      primaryRef.current?.focus();
    }
    const at = caretTo.current;
    if (at === null) return;
    caretTo.current = null;
    const field = fieldRef.current;
    field?.focus();
    field?.setSelectionRange(at, at);
  });

  const commit = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const field = event.currentTarget;
    const hold = scan({ html: event.clipboardData.getData("text/html"), text: event.clipboardData.getData("text/plain") }, field.selectionStart, field.selectionEnd, text);
    if (!hold) return;
    event.preventDefault();
    focusPanel.current = true;
    setHeld(hold);
    setDone(null);
    setStatus(hold.scan.hidden.length ? fill(t.held, { count: hold.scan.hidden.length }) : t.tooLongTitle);
  };

  const insert = (choice: "visible" | "all") => {
    if (!held) return;
    const piece = choice === "visible" ? held.scan.visibleText : held.plain || held.scan.visibleText;
    const start = Math.min(held.start, text.length);
    const end = Math.min(Math.max(held.end, start), text.length);
    const next = text.slice(0, start) + piece + text.slice(end);
    const note = choice === "visible" ? fill(t.pastedVisible, { count: held.scan.hidden.length }) : t.pastedAll;
    commit(next);
    setDone({ note, before: text, after: next, caret: start, choice });
    setStatus(note);
    setHeld(null);
    caretTo.current = start + piece.length;
    onDecision?.(choice, held.scan);
  };

  const cancel = () => {
    if (!held) return;
    const inside = panelRef.current?.contains(document.activeElement) || document.activeElement === fieldRef.current;
    setHeld(null);
    setStatus(t.cancelled);
    if (inside) caretTo.current = Math.min(held.end, text.length);
    onDecision?.("cancel", held.scan);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !held) return;
    event.preventDefault();
    cancel();
  };

  const danger = !!held?.scan.injection;
  const hiddenCount = held?.scan.hidden.length ?? 0;
  const hiddenChars = held?.scan.hidden.reduce((n, h) => n + (h.chars ?? h.text.length), 0) ?? 0;
  const unchecked = held?.scan.unchecked ?? 0;
  // Undo stands until the text moves on from what the paste produced.
  const undoable = done && done.after === text ? done : null;

  return (
    <div data-slot="ai-paste-guard" data-state={held ? (danger ? "injection" : "held") : "idle"} className={cn("grid w-full min-w-0 gap-1.5 text-[13.5px]", className)} onKeyDown={onKeyDown}>
      <MotionStyle />
      <label htmlFor={fieldId} className="w-fit text-[13px] font-medium">
        {label ?? t.label}
      </label>
      <textarea
        ref={fieldRef}
        id={fieldId}
        name={name}
        rows={rows}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => commit(event.target.value)}
        onPaste={onPaste}
        aria-describedby={held ? panelId : undefined}
        className={cn(fieldClass, "min-h-20 resize-y px-3 py-2 leading-relaxed")}
      />
      <span role="status" className="sr-only">
        {status}
      </span>

      <Fold open={!!held}>
        {held && (
          <div
            ref={panelRef}
            id={panelId}
            role="group"
            aria-labelledby={`${panelId}-title`}
            className={cn("mt-1.5 grid gap-3 rounded-xl border bg-card p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]", danger ? "border-red-500/30 dark:border-red-400/30" : "border-amber-500/35 dark:border-amber-400/30")}
          >
            <div className="flex items-start gap-2.5">
              <Shield danger={danger} />
              <div className="min-w-0">
                <p id={`${panelId}-title`} className="text-[13.5px] leading-snug font-semibold">
                  {danger ? t.injectionTitle : hiddenCount === 0 ? t.tooLongTitle : hiddenCount === 1 ? t.heldTitleOne : fill(t.heldTitle, { count: hiddenCount })}
                </p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{t.intro}</p>
                {unchecked > 0 && <p className="mt-1 text-[12.5px] leading-snug text-amber-700 dark:text-amber-300">{fill(t.tooLong, { limit: (500_000).toLocaleString("en-US"), count: unchecked.toLocaleString("en-US") })}</p>}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="min-w-0 rounded-[9px] bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] px-3 py-2">
                <p className="text-[11.5px] font-medium text-muted-foreground">{t.youSaw}</p>
                <p className={cn("mt-1 line-clamp-3 text-[12.5px] leading-snug whitespace-pre-wrap [overflow-wrap:anywhere]", !held.scan.visibleText && "text-muted-foreground italic")}>{held.scan.visibleText || t.nothingVisible}</p>
              </div>
              <div className="min-w-0 rounded-[9px] bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] px-3 py-2">
                <p className="text-[11.5px] font-medium text-muted-foreground">{t.modelReads}</p>
                <p className={cn("mt-1 text-[15px] leading-tight font-semibold tabular-nums", danger ? "text-red-600 dark:text-red-400" : "text-amber-700 dark:text-amber-300")}>{fill(t.hiddenChars, { count: hiddenChars.toLocaleString("en-US") })}</p>
                <p className="text-[12px] text-muted-foreground">{hiddenCount === 1 ? t.passagesOne : fill(t.passages, { count: hiddenCount })}</p>
              </div>
            </div>

            <ul className="grid gap-2.5">
              {held.scan.hidden.map((h, i) => (
                <li key={i} className="grid gap-1.5 border-t border-border pt-2.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
                    <span className="font-medium">
                      {t.kinds[h.kind]}
                      {h.attribute ? ` (${h.attribute})` : ""}
                    </span>
                    {h.injection.length > 0 && <span className="rounded-[5px] bg-red-500/10 px-1.5 py-px text-[11px] font-medium text-red-700 dark:bg-red-400/15 dark:text-red-300">{t.injection}</span>}
                    {h.inPlainText && <span className="rounded-[5px] bg-muted px-1.5 py-px text-[11px] text-muted-foreground">{t.reachesPlain}</span>}
                  </div>
                  <p className={cn("rounded-[7px] border-l-2 bg-[color-mix(in_srgb,var(--muted)_45%,transparent)] px-2.5 py-1.5 font-mono text-[11.5px] leading-relaxed break-words whitespace-pre-wrap", h.injection.length ? "border-red-500/70 dark:border-red-400/70" : "border-amber-500/60 dark:border-amber-400/60")}>
                    <span aria-hidden="true" className="line-clamp-4">
                      <Marked text={h.text} phrases={h.injection} />
                    </span>
                    <span className="sr-only">{h.text}</span>
                  </p>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-2 pt-0.5">
              <Button ref={primaryRef} icon={<EyeOff />} onClick={() => insert("visible")}>
                {t.visibleOnly}
              </Button>
              <Button variant="secondary" onClick={() => insert("all")}>
                {t.everything}
              </Button>
              <Button variant="ghost" onClick={cancel}>
                {t.cancel}
              </Button>
            </div>
          </div>
        )}
      </Fold>

      {undoable && !held && (
        <p data-su-m="arrive" className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]", undoable.choice === "visible" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-300")}>
          <span className="min-w-0">{undoable.note}</span>
          <Button
            variant="quiet"
            size="sm"
            className="underline underline-offset-2"
            onClick={() => {
              commit(undoable.before);
              setDone(null);
              setStatus(t.undone);
              caretTo.current = undoable.caret;
            }}
          >
            {t.undo}
          </Button>
        </p>
      )}
    </div>
  );
}

export default AiPasteGuard;
