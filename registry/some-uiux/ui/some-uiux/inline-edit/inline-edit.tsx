"use client";
/** @registry name="inline-edit" type="ui" title="Inline Edit" description="Rename in place with a save that can fail: the text becomes a field without moving, Enter saves optimistically, a spinner then a drawn check follow the save, and a rejected save rolls the text back with the reason and Try again." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/inline-edit/inline-edit.tsx via https://uiarc.dev/r/inline-edit.json (fetched 2026-12-15).

import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { Spinner } from "../spinner";

export type InlineEditVariant = "title" | "body";

export interface InlineEditProps {
  /** The saved value. A new value from outside replaces the text while it is not being edited or saved. */
  value: string;
  /** Persists the new value. Return a promise to show the saving state; reject it to roll back. */
  onSave: (next: string) => void | Promise<unknown>;
  /** What the value is, e.g. "Project name". Names the text and the field. */
  label: string;
  /** Returns a message when the draft cannot be saved; the field stays open. */
  validate?: (next: string) => string | null | undefined;
  /** Shown in muted ink when the value is empty. */
  placeholder?: string;
  /** Wraps and grows in height. Enter still saves; Shift+Enter adds a line break. */
  multiline?: boolean;
  /** "title" for names and headings, "body" for descriptions. */
  variant?: InlineEditVariant;
  /** The element that holds the text, so a title can stay a heading. */
  as?: "span" | "p" | "div" | "h1" | "h2" | "h3";
  maxLength?: number;
  disabled?: boolean;
  className?: string;
}

type Phase = "idle" | "saving" | "saved" | "failed";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Pencil = () => (
  <svg {...S} className="size-3.5">
    <path d="M10.6 2.9a1.5 1.5 0 0 1 2.1 0l.4.4a1.5 1.5 0 0 1 0 2.1L6.3 12.2 3 13l.8-3.3z" />
    <path d="M9.5 4l2.5 2.5" />
  </svg>
);
const CheckSmall = () => (
  <svg {...S} strokeWidth={1.75} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Cross = () => (
  <svg {...S} strokeWidth={1.75} className="size-3.5">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
/** The tick draws itself from its short stroke, the way a hand writes it. */
const DrawnCheck = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path className="su-m-stroke" pathLength={1} d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Alert = ({ className }: { className?: string }) => (
  <svg {...S} className={cn("size-3.5 flex-none", className)}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 4.75V8.5M8 11v.01" />
  </svg>
);

const TYPE: Record<InlineEditVariant, string> = {
  title: "text-[18px] leading-7 font-semibold tracking-[-0.01em]",
  body: "text-[13.5px] leading-[1.55]",
};

/** Same box for the text and the field, so the field replaces the text without moving a pixel. */
const BOX = "rounded-[7px] px-1.5 py-0.5";

type CaretDocument = Document & {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

const ICON_BUTTON = cn(
  "grid size-6 cursor-pointer place-items-center rounded-[6px] text-muted-foreground pointer-coarse:size-8",
  "transition-[background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground motion-reduce:transition-none",
  focusRing,
);

/**
 * Click-to-edit text for names and short fields that are read far more often than they change. The text turns into a
 * field in place with the same metrics and the caret where you clicked. Enter saves optimistically; a spinner then a
 * check follow the save. Escape rolls the text back. A rejected save restores the last saved value and says why.
 */
export function InlineEdit({ value, onSave, label, validate, placeholder = "", multiline = false, variant = "title", as: Tag = "span", maxLength, disabled = false, className }: InlineEditProps) {
  const ids = useId();
  const displayHintId = `${ids}-display`;
  const editHintId = `${ids}-edit`;
  const messageId = `${ids}-message`;
  const [committed, setCommitted] = useState(value);
  const [shown, setShown] = useState(value);
  const [seen, setSeen] = useState(value);
  // Each new text layer rolls in: up for a new value, down for a rollback. Layer 0 is the first paint and stays still.
  const [layer, setLayer] = useState({ key: 0, dir: 1 });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const display = useRef<HTMLButtonElement>(null);
  const control = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const selection = useRef<number | "all" | null>(null);
  const focusDisplay = useRef(false);
  const saveRun = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // A new value from outside replaces the text, unless the person is typing or a save is still in flight.
  if (value !== seen) {
    setSeen(value);
    if (value !== committed) {
      setCommitted(value);
      if (!editing && phase !== "saving" && value !== shown) {
        setShown(value);
        setLayer((l) => ({ key: l.key + 1, dir: 1 }));
      }
    }
  }

  const saving = phase === "saving";
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Focus follows the mode: into the field with the caret where the text was clicked, and back to the text after Enter or Escape.
  useLayoutEffect(() => {
    const field = control.current;
    if (editing && field && selection.current !== null) {
      const at = selection.current;
      selection.current = null;
      field.focus({ preventScroll: true });
      if (at === "all") field.select();
      else field.setSelectionRange(at, at);
    }
    if (!editing && focusDisplay.current) {
      focusDisplay.current = false;
      display.current?.focus({ preventScroll: true });
    }
  });

  function startEdit(at: number | "all", text = shown) {
    if (editing || saving || disabled) return;
    setDraft(text);
    setEditing(true);
    setError(null);
    setFailed(null);
    if (phase !== "idle") setPhase("idle");
    selection.current = at;
  }

  /** The caret lands on the character that was clicked, the way it would in a text field. */
  function caretAt(x: number, y: number) {
    const node = display.current?.querySelector("[data-layer]")?.firstChild;
    if (!node || !shown) return shown.length;
    const doc = document as CaretDocument;
    const pos = doc.caretPositionFromPoint?.(x, y);
    if (pos) return pos.offsetNode === node ? Math.min(pos.offset, shown.length) : shown.length;
    const range = doc.caretRangeFromPoint?.(x, y);
    return range && range.startContainer === node ? Math.min(range.startOffset, shown.length) : shown.length;
  }

  const clean = (text: string) => (multiline ? text.trim() : text.replace(/\s+/g, " ").trim());

  function submit(source: "key" | "button" | "blur") {
    const next = clean(draft);
    const problem = validate?.(next) || null;
    if (problem) {
      setError(problem);
      if (source !== "blur") control.current?.focus();
      return;
    }
    setEditing(false);
    setError(null);
    if (source !== "blur") focusDisplay.current = true;
    if (next === shown) {
      // Trimmed spaces would shift the text in one frame, so a cleaned value arrives with the text motion instead.
      if (next !== draft) setLayer((l) => ({ key: l.key + 1, dir: 1 }));
      return;
    }
    const previous = committed;
    const run = ++saveRun.current;
    setShown(next);
    if (next !== draft) setLayer((l) => ({ key: l.key + 1, dir: 1 }));
    setPhase("saving");
    setAnnouncement(`Saving ${label.toLowerCase()}`);
    Promise.resolve()
      .then(() => onSave(next))
      .then(
        () => {
          if (run !== saveRun.current) return;
          setCommitted(next);
          setPhase("saved");
          setAnnouncement(`${label} saved`);
          later(() => setPhase((p) => (p === "saved" ? "idle" : p)), 1800);
        },
        () => {
          if (run !== saveRun.current) return;
          setShown(previous);
          setLayer((l) => ({ key: l.key + 1, dir: -1 }));
          setPhase("failed");
          setFailed(next);
          setAnnouncement("");
        },
      );
  }

  function cancel() {
    setEditing(false);
    setError(null);
    focusDisplay.current = true;
    if (draft !== shown) setLayer((l) => ({ key: l.key + 1, dir: -1 }));
  }

  function onChange(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const next = e.target.value;
    setDraft(next);
    if (error) setError(validate?.(clean(next)) || null);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229 && !(multiline && e.shiftKey)) {
      e.preventDefault();
      submit("key");
    }
  }

  // Leaving the component saves, the way a rename does; switching windows does not.
  function onBlur(e: FocusEvent<HTMLDivElement>) {
    if (!editing) return;
    const next = e.relatedTarget as Node | null;
    if (next && root.current?.contains(next)) return;
    if (!next && !document.hasFocus()) return;
    submit("blur");
  }

  const noun = label.toLowerCase();
  const message: { key: string; node: ReactNode } | null = error
    ? { key: `e:${error}`, node: error }
    : failed && !editing
      ? {
          key: `f:${failed}`,
          node: (
            <>
              Couldn&rsquo;t save &ldquo;{failed}&rdquo;, so the last saved {noun} is back.{" "}
              <button
                type="button"
                onClick={() => startEdit(failed.length, failed)}
                className={cn("cursor-pointer rounded-[4px] font-medium text-foreground underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground", focusRing)}
              >
                Try again
              </button>
            </>
          ),
        }
      : null;
  const slot = editing ? "edit" : disabled ? "none" : phase;
  const describedBy = (hint: string) => [hint, message ? messageId : null].filter(Boolean).join(" ");
  const layerText = editing ? draft : shown;
  const empty = !layerText;
  const fieldProps = {
    value: draft,
    onChange,
    onKeyDown,
    maxLength,
    placeholder,
    "aria-label": label,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy(editHintId),
    autoComplete: "off",
    spellCheck: variant === "body",
    enterKeyHint: "done" as const,
    className: cn(
      "absolute inset-0 m-0 size-full resize-none overflow-hidden border-0 bg-transparent font-[inherit] text-[length:inherit] leading-[inherit] tracking-[inherit] text-foreground outline-none placeholder:text-muted-foreground",
      BOX,
      multiline ? "whitespace-pre-wrap break-words" : "whitespace-pre",
    ),
  };

  return (
    <div ref={root} data-slot="inline-edit" data-editing={editing || undefined} data-phase={phase} className={cn("group/ie grid min-w-0", className)} onBlur={onBlur}>
      <MotionStyle />
      <Tag className={cn("m-0 flex min-w-0 items-start gap-1", TYPE[variant])}>
        <span
          className={cn(
            "relative -mx-1.5 inline-grid min-w-0 max-w-[calc(100%+0.75rem)] rounded-[7px]",
            "transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
            // An empty field keeps room for a few characters, so the caret never sits in a sliver.
            editing && "min-w-24 bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
            editing && error && "shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
          )}
        >
          {/* The text stays in flow while editing, hidden and mirroring the draft, so it sizes the box and can roll back on Escape. */}
          <button
            ref={display}
            type="button"
            disabled={disabled}
            tabIndex={editing ? -1 : undefined}
            aria-label={`${label}: ${shown || placeholder || "empty"}`}
            aria-describedby={describedBy(displayHintId)}
            aria-disabled={saving || undefined}
            onClick={(e: MouseEvent<HTMLButtonElement>) => {
              if (saving) return;
              // A keyboard activation selects everything, ready to retype; a click puts the caret where it landed.
              startEdit(e.detail === 0 ? "all" : caretAt(e.clientX, e.clientY));
            }}
            className={cn(
              "min-w-0 cursor-text text-left outline-none",
              BOX,
              !editing && !disabled && "hover:bg-muted/70 focus-visible:bg-muted/70",
              !editing && focusRing,
              editing && "invisible",
              disabled && "cursor-not-allowed text-muted-foreground",
              saving && "cursor-progress",
            )}
          >
            <span
              key={layer.key}
              data-layer=""
              // A block, so the roll can move it; single line truncates, multiline wraps like the field.
              className={cn(
                "block",
                multiline ? "whitespace-pre-wrap break-words" : "overflow-hidden text-ellipsis whitespace-pre",
                empty && "text-muted-foreground",
                layer.key > 0 && "motion-safe:animate-[su-inline-edit-in_var(--su-dur)_var(--su-ease-out)_backwards]",
              )}
              style={layer.key > 0 ? ({ "--su-ie-from": `${layer.dir * 0.3}em` } as CSSProperties) : undefined}
            >
              {/* A zero-width space keeps the line box, so an empty value never collapses. */}
              {(layerText || placeholder || "\u200b") + (multiline && editing ? "\u200b" : "")}
            </span>
          </button>
          {editing && (multiline ? <textarea ref={(n) => void (control.current = n)} {...fieldProps} rows={1} /> : <input ref={(n) => void (control.current = n)} type="text" {...fieldProps} />)}
        </span>
        <span className="flex h-7 flex-none items-center">
          {slot === "edit" ? (
            <span key="edit" data-su-m="pop" className="flex items-center gap-0.5">
              <button type="button" aria-label={`Save ${noun}`} onPointerDown={(e) => e.preventDefault()} onClick={() => submit("button")} className={ICON_BUTTON}>
                <CheckSmall />
              </button>
              <button type="button" aria-label="Cancel editing" onPointerDown={(e) => e.preventDefault()} onClick={cancel} className={ICON_BUTTON}>
                <Cross />
              </button>
            </span>
          ) : slot === "saving" ? (
            <span key="saving" data-su-m="pop" className="grid size-6 place-items-center text-muted-foreground">
              <Spinner label="" className="size-3.5" />
            </span>
          ) : slot === "saved" ? (
            <span key="saved" data-su-m="draw" className="grid size-6 place-items-center text-emerald-700 dark:text-emerald-400">
              <DrawnCheck />
            </span>
          ) : slot === "failed" ? (
            <span key="failed" data-su-m="pop" className="grid size-6 place-items-center text-red-600 dark:text-red-400">
              <Alert className="size-4" />
            </span>
          ) : slot === "idle" ? (
            <span
              key="idle"
              aria-hidden="true"
              onClick={() => startEdit(shown.length)}
              className="grid size-6 cursor-pointer place-items-center text-muted-foreground opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/ie:opacity-100 group-has-[button:focus-visible]/ie:opacity-100 pointer-coarse:opacity-100 motion-reduce:transition-none"
            >
              <Pencil />
            </span>
          ) : null}
        </span>
      </Tag>
      <Fold open={!!message}>
        <p id={messageId} className={cn("flex items-start gap-1.5 pt-1 text-[12px] leading-[1.45]", error || failed ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          <Alert className="mt-[2.5px]" />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <SwapText value={message?.key}>{message?.node}</SwapText>
          </span>
        </p>
      </Fold>
      <span id={displayHintId} className="sr-only">
        Activate to edit.
      </span>
      <span id={editHintId} className="sr-only">
        {multiline ? "Enter saves, Shift+Enter adds a line break, Escape cancels." : "Enter saves, Escape cancels."}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
        {failed && !editing ? ` Couldn’t save ${noun}. The last saved ${noun} is back.` : ""}
      </span>
    </div>
  );
}

export default InlineEdit;
