"use client";
/** @registry name="editable" type="ui" title="Editable" description="Inline edit: text that turns into a field in place on click, Enter or F2. Enter saves, Escape restores, blur saves; a check can keep it open with a message. Single line that grows with the text, or multiline." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/editable.tsx @8385bba.
 *
 * Editable: the value reads as plain text (a button, so it is reachable and named "Edit <label>"). Activating it swaps in
 * a field at the same spot, with the same type and padding, so nothing jumps; the text is selected. Enter saves (in
 * multiline, Enter saves and Shift+Enter breaks the line), Escape restores the saved text, and leaving the field saves
 * (`submitOnBlur`). `validate` returns a message to keep the field open and marked invalid; `required` refuses an empty
 * value. Focus returns to the text after Enter or Escape. Reduced motion: no transition.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useAutosize } from "../chat-composer/use-autosize";

export type EditableSize = "sm" | "md" | "lg" | "xl";
export type EditableActivation = "click" | "dblclick";

const SIZE: Record<EditableSize, string> = {
  sm: "text-[12.5px] leading-5",
  md: "text-[13.5px] leading-5",
  lg: "text-[15px] leading-6 font-medium",
  xl: "text-[20px] leading-7 font-semibold tracking-tight",
};

/** Same box for the text and the field: the field replaces the text without moving a pixel. */
const BOX = "-mx-1.5 rounded-[7px] px-1.5 py-0.5";

const Pencil = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M10.6 2.9a1.5 1.5 0 0 1 2.1 0l.4.4a1.5 1.5 0 0 1 0 2.1L6.3 12.2 3 13l.8-3.3z" />
    <path d="M9.5 4l2.5 2.5" />
  </svg>
);

export interface EditableProps {
  /** The saved text. Controlled. */
  value?: string;
  defaultValue?: string;
  /** Called with the new text on save (not on every keystroke). */
  onValueChange?: (value: string) => void;
  /** Called on every keystroke while editing. */
  onDraftChange?: (draft: string) => void;
  /** Called when Escape restores the saved text. */
  onCancel?: () => void;
  /** Whether the field is open. Controlled. */
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  /** What a click on the text does: open on a single click (default) or a double click. Enter and F2 always open. */
  activation?: EditableActivation;
  /** Save when focus leaves the field. Default true; false restores instead. */
  submitOnBlur?: boolean;
  /** Returns a message to refuse the draft and keep the field open (marked invalid), or null to accept. */
  validate?: (draft: string) => string | null | undefined;
  /** Refuses an empty value with "<label> can't be empty". */
  required?: boolean;
  maxLength?: number;
  /** Trim spaces at both ends on save. Default true. */
  trim?: boolean;
  /** A textarea that grows with the text, up to `maxRows`. */
  multiline?: boolean;
  maxRows?: number;
  /** Shown in muted ink when the value is empty, and in the empty field. */
  placeholder?: string;
  /** What the value is, e.g. "Project name". Names the text ("Edit Project name") and the field. */
  label: string;
  /** Hides the pencil that appears on hover and focus. */
  hideIcon?: boolean;
  /** Text size; the field matches it. Default "md". */
  size?: EditableSize;
  disabled?: boolean;
  /** Shows the value without the edit affordance. */
  readOnly?: boolean;
  /** Renders the saved value, e.g. a link or a formatted number. The field still edits the plain text. */
  renderValue?: (value: string) => ReactNode;
  name?: string;
  id?: string;
  className?: string;
}

/** Text that becomes a field in place: Enter saves, Escape restores, blur saves. */
export function Editable({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onDraftChange,
  onCancel,
  editing: editingProp,
  defaultEditing = false,
  onEditingChange,
  activation = "click",
  submitOnBlur = true,
  validate,
  required,
  maxLength,
  trim = true,
  multiline = false,
  maxRows = 6,
  placeholder = "Empty",
  label,
  hideIcon = false,
  size = "md",
  disabled,
  readOnly,
  renderValue,
  name,
  id,
  className,
}: EditableProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [ownEditing, setOwnEditing] = useState(defaultEditing);
  const editing = (editingProp ?? ownEditing) && !disabled && !readOnly;
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const text = useRef<HTMLButtonElement>(null);
  const mirror = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  // Where focus goes once the field closes: back to the text after Enter or Escape, nowhere after a blur.
  const refocus = useRef(false);
  const auto = useId();
  const fieldId = id ?? auto;
  const errId = `${fieldId}-error`;

  const setEditing = (next: boolean) => {
    if (editingProp === undefined) setOwnEditing(next);
    onEditingChange?.(next);
  };

  // Opening starts the draft from the saved value and selects it.
  const wasEditing = useRef(editing);
  useLayoutEffect(() => {
    if (editing && !wasEditing.current) {
      setDraft(value);
      setError(null);
    }
    wasEditing.current = editing;
  }, [editing, value]);
  useEffect(() => {
    if (!editing) return;
    const el = field.current ?? area.current;
    el?.focus({ preventScroll: true });
    el?.select();
  }, [editing]);
  useEffect(() => {
    if (editing || !refocus.current) return;
    refocus.current = false;
    text.current?.focus({ preventScroll: true });
  }, [editing]);

  // Single line: the field is as wide as its text (plus room for the caret), never wider than the row.
  useLayoutEffect(() => {
    if (!editing || multiline || !mirror.current) return;
    setWidth(Math.ceil(mirror.current.getBoundingClientRect().width) + 2);
  }, [editing, multiline, draft, placeholder, size]);
  // Re-measure on open too (the textarea mounts then), not only when the draft changes.
  useAutosize(area, editing ? `open:${draft}` : "", maxRows);

  const open = () => {
    if (disabled || readOnly) return;
    setEditing(true);
  };

  const save = (from: "key" | "blur") => {
    const next = trim ? draft.trim() : draft;
    const problem = required && next === "" ? `${label} can't be empty` : (validate?.(next) ?? null);
    if (problem) {
      // Enter keeps the field open with the message; leaving the field with a refused draft restores the saved value,
      // so no editor is left open behind the user.
      if (from === "blur") cancel("blur");
      else setError(problem);
      return;
    }
    setError(null);
    refocus.current = from === "key";
    if (next !== value) {
      if (valueProp === undefined) setOwn(next);
      onValueChange?.(next);
    }
    setEditing(false);
  };

  const cancel = (from: "key" | "blur") => {
    refocus.current = from === "key";
    setDraft(value);
    setError(null);
    onCancel?.();
    setEditing(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancel("key");
    } else if (e.key === "Enter" && (!multiline || !e.shiftKey)) {
      e.preventDefault();
      save("key");
    }
  };

  const shown = value === "" ? null : renderValue ? renderValue(value) : value;
  const fieldClass = cn(
    BOX,
    SIZE[size],
    "block max-w-full min-w-[3ch] bg-card text-foreground outline-none placeholder:text-muted-foreground",
    "shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
    "aria-invalid:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
    "dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]",
  );

  return (
    <div data-slot="editable" data-editing={editing || undefined} className={cn("min-w-0", className)}>
      {editing ? (
        <div className="relative min-w-0">
          {!multiline && (
            // Measures the draft in the field's type, for the single-line width. The clipping box keeps a long draft from
            // widening the page.
            <span aria-hidden="true" className="pointer-events-none invisible absolute inset-0 overflow-hidden">
              <span ref={mirror} className={cn(BOX, SIZE[size], "absolute top-0 left-0 whitespace-pre")}>
                {draft || placeholder}
              </span>
            </span>
          )}
          {multiline ? (
            <textarea
              ref={area}
              id={fieldId}
              aria-label={label}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errId : undefined}
              aria-required={required || undefined}
              value={draft}
              maxLength={maxLength}
              placeholder={placeholder}
              rows={1}
              onChange={(e) => {
                setDraft(e.target.value);
                setError(null);
                onDraftChange?.(e.target.value);
              }}
              onKeyDown={onKeyDown}
              onBlur={() => (submitOnBlur ? save("blur") : cancel("blur"))}
              className={cn(fieldClass, "w-[calc(100%+0.75rem)] resize-none")}
            />
          ) : (
            <input
              ref={field}
              id={fieldId}
              aria-label={label}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errId : undefined}
              aria-required={required || undefined}
              value={draft}
              maxLength={maxLength}
              placeholder={placeholder}
              onChange={(e) => {
                setDraft(e.target.value);
                setError(null);
                onDraftChange?.(e.target.value);
              }}
              onKeyDown={onKeyDown}
              onBlur={() => (submitOnBlur ? save("blur") : cancel("blur"))}
              style={{ width: width ?? undefined }}
              className={fieldClass}
            />
          )}
          {error && (
            <p id={errId} className="mt-1.5 text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </div>
      ) : readOnly || disabled ? (
        <span className={cn("inline-block max-w-full break-words", BOX, "mx-0 px-0", SIZE[size], disabled && "opacity-50", value === "" && "text-muted-foreground")}>
          {shown ?? placeholder}
        </span>
      ) : (
        <button
          ref={text}
          type="button"
          aria-label={`Edit ${label}${value ? `: ${value}` : ""}`}
          aria-keyshortcuts="Enter F2"
          onClick={activation === "click" ? open : undefined}
          onDoubleClick={activation === "dblclick" ? open : undefined}
          onKeyDown={(e) => {
            if (e.key === "F2" || (activation === "dblclick" && (e.key === "Enter" || e.key === " "))) {
              e.preventDefault();
              open();
            }
          }}
          className={cn(
            "group/editable inline-flex max-w-full cursor-text items-start gap-1.5 text-left break-words whitespace-pre-wrap",
            BOX,
            SIZE[size],
            "transition-[background-color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] motion-reduce:transition-none",
            value === "" && "text-muted-foreground",
            focusRing,
          )}
        >
          <span className="min-w-0">{shown ?? placeholder}</span>
          {!hideIcon && (
            <span
              aria-hidden="true"
              className={cn(
                "grid flex-none place-items-center self-center text-muted-foreground opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/editable:opacity-100 group-focus-visible/editable:opacity-100 motion-reduce:transition-none",
                "pointer-coarse:opacity-100",
              )}
            >
              <Pencil />
            </span>
          )}
        </button>
      )}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}
