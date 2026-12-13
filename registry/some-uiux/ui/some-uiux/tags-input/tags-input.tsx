"use client";
/** @registry name="tags-input" type="ui" title="Tags input" description="Type a word and press Enter or a comma to turn it into a tag. Paste a list, step through tags with the arrow keys, remove with Backspace or Delete; duplicates, a limit and your own check are refused with a message." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) packages/tags-input/src @8385bba.
 *
 * TagsInput: tags (the kit's Tag, small) and a text field share one field frame that wraps. Enter or a delimiter turns the
 * text into a tag; a paste splits on delimiters and new lines. The text field is the only Tab stop: Backspace in an empty
 * field (or ArrowLeft at its start) moves to the last tag, the arrows walk the tags, Home and End jump, Backspace or Delete
 * removes the focused tag and moves on, Escape returns to the field. A duplicate, a tag over `max` or one refused by
 * `validate` is not added: the message shows under the field and is announced; adds and removals are announced too.
 */

import { useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SURFACE } from "../field-class";
import { Tag } from "../tag";

export type TagsInputSize = "sm" | "md";

/* ── Pure helpers (exported for tests) ── */

/** Splits pasted or typed text into candidate tags on the delimiters and new lines, trimmed, empties dropped. */
export function splitTags(text: string, delimiters: string[]): string[] {
  const chars = delimiters.filter((d) => d.length === 1);
  if (!chars.length) return [text.trim()].filter(Boolean);
  const re = new RegExp(`[${chars.map((c) => c.replace(/[\\\]^-]/g, "\\$&")).join("")}\\n\\r]`);
  return text
    .split(re)
    .map((t) => t.trim())
    .filter(Boolean);
}

export type TagRejection = "duplicate" | "max" | "invalid";

/**
 * Adds `candidates` to `tags` in order. Returns the new list and the first refusal (with its message), if any.
 * Duplicates compare case-insensitively.
 */
export function addTags(
  tags: string[],
  candidates: string[],
  o: { max?: number; allowDuplicates?: boolean; validate?: (tag: string, tags: string[]) => string | null | undefined },
): { tags: string[]; added: string[]; rejected?: { tag: string; reason: TagRejection; message: string } } {
  const next = [...tags];
  const added: string[] = [];
  let rejected: { tag: string; reason: TagRejection; message: string } | undefined;
  for (const tag of candidates) {
    const refuse = (reason: TagRejection, message: string) => {
      rejected ??= { tag, reason, message };
    };
    if (o.max !== undefined && next.length >= o.max) {
      refuse("max", `Up to ${o.max} ${o.max === 1 ? "tag" : "tags"}`);
      break;
    }
    if (!o.allowDuplicates && next.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      refuse("duplicate", `“${tag}” is already added`);
      continue;
    }
    const problem = o.validate?.(tag, next);
    if (problem) {
      refuse("invalid", problem);
      continue;
    }
    next.push(tag);
    added.push(tag);
  }
  return { tags: next, added, rejected };
}

/* ── Component ── */

const FRAME: Record<TagsInputSize, string> = {
  sm: "min-h-7 gap-1 rounded-[8px] p-0.5 pl-1 text-[12.5px] pointer-coarse:min-h-9",
  md: "min-h-8 gap-1 rounded-[9px] p-1 text-[13.5px] pointer-coarse:min-h-10",
};

const Clear = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="m5 5 6 6m0-6-6 6" />
  </svg>
);

export interface TagsInputProps {
  /** The tags. Controlled. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (tags: string[]) => void;
  /** Called when a tag is refused, with why. */
  onReject?: (tag: string, reason: TagRejection) => void;
  /** Most tags allowed. */
  max?: number;
  /** Return a message to refuse a tag, e.g. "Use letters and digits". */
  validate?: (tag: string, tags: string[]) => string | null | undefined;
  /** Keys and characters that add the typed text. Default ["Enter", ","]. Single characters also split a paste. */
  delimiters?: string[];
  /** Add the typed text when the field loses focus. Default true. */
  addOnBlur?: boolean;
  allowDuplicates?: boolean;
  /** Shows a clear-all button once there are tags. */
  clearable?: boolean;
  placeholder?: string;
  /** Names the field and the tag list, e.g. "Topics". */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  invalid?: boolean;
  disabled?: boolean;
  /** Shows the tags without the field or remove buttons. */
  readOnly?: boolean;
  size?: TagsInputSize;
  /** id of the text field, for a Field label. */
  id?: string;
  /** One hidden input per tag, for a form. */
  name?: string;
  className?: string;
}

/** Tags plus a text field in one frame: Enter or a comma adds, Backspace and the arrows edit. */
export function TagsInput({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  onReject,
  max,
  validate,
  delimiters = ["Enter", ","],
  addOnBlur = true,
  allowDuplicates = false,
  clearable = false,
  placeholder = "Add a tag",
  "aria-label": ariaLabel = "Tags",
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  invalid,
  disabled,
  readOnly,
  size = "md",
  id,
  name,
  className,
}: TagsInputProps) {
  const [own, setOwn] = useState(defaultValue);
  const tags = valueProp ?? own;
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [announce, setAnnounce] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const tagEls = useRef<(HTMLSpanElement | null)[]>([]);
  // Which tag holds focus (for the roving tabindex); -1 = the text field.
  const [active, setActive] = useState(-1);
  // Tags added since mount fade in; the first render draws them in place.
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const pendingFocus = useRef<number | null>(null);
  const auto = useId();
  const fieldId = id ?? auto;
  const msgId = `${fieldId}-msg`;
  const full = max !== undefined && tags.length >= max;

  const commit = (next: string[]) => {
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next);
  };

  useEffect(() => {
    const at = pendingFocus.current;
    if (at === null) return;
    pendingFocus.current = null;
    if (at < 0 || !tagEls.current[at]) input.current?.focus();
    else tagEls.current[at]?.focus();
  });

  const add = (candidates: string[]) => {
    if (!candidates.length) return true;
    const r = addTags(tags, candidates, { max, allowDuplicates, validate });
    if (r.added.length) {
      setFresh((f) => new Set([...f, ...r.added]));
      commit(r.tags);
    }
    if (r.rejected) {
      setMessage(r.rejected.message);
      onReject?.(r.rejected.tag, r.rejected.reason);
    } else setMessage("");
    setAnnounce(r.rejected ? r.rejected.message : r.added.length === 1 ? `Added ${r.added[0]}` : `Added ${r.added.length} tags`);
    // Clear the field once anything from it was added; keep it when everything was refused, to fix and retry.
    return r.added.length > 0 || !r.rejected;
  };

  const remove = (i: number, move: "back" | "forward" | "field") => {
    const tag = tags[i];
    if (tag === undefined) return;
    const next = tags.filter((_, k) => k !== i);
    commit(next);
    setMessage("");
    setAnnounce(`Removed ${tag}`);
    const to = move === "field" || next.length === 0 ? -1 : move === "back" ? Math.max(0, i - 1) : Math.min(i, next.length - 1);
    setActive(to);
    pendingFocus.current = to;
  };

  const focusTag = (i: number) => {
    const to = Math.max(-1, Math.min(i, tags.length));
    if (to >= tags.length || to < 0) {
      setActive(-1);
      input.current?.focus();
      return;
    }
    setActive(to);
    tagEls.current[to]?.focus();
  };

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
    if (delimiters.includes(e.key)) {
      if (e.key === "Enter" && !text.trim()) return; // let an empty Enter submit the form
      e.preventDefault();
      if (add(splitTags(text, delimiters))) setText("");
    } else if ((e.key === "Backspace" || e.key === "ArrowLeft") && atStart && tags.length) {
      e.preventDefault();
      focusTag(tags.length - 1);
    } else if (e.key === "Escape" && (text || message)) {
      e.preventDefault();
      e.stopPropagation();
      setText("");
      setMessage("");
    }
  };

  const onTagKey = (e: KeyboardEvent<HTMLSpanElement>, i: number) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    let handled = true;
    if (e.key === back) focusTag(Math.max(0, i - 1));
    else if (e.key === fwd) focusTag(i + 1);
    else if (e.key === "Home") focusTag(0);
    else if (e.key === "End") focusTag(-1);
    else if (e.key === "Backspace") remove(i, "back");
    else if (e.key === "Delete") remove(i, "forward");
    else if (e.key === "Escape") focusTag(-1);
    else handled = false;
    if (handled) e.preventDefault();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    const parts = splitTags(pasted, delimiters);
    // A single word pastes as text; a list becomes tags.
    if (parts.length < 2 && !/[\n\r]/.test(pasted) && !delimiters.some((d) => d.length === 1 && pasted.includes(d))) return;
    e.preventDefault();
    add(text.trim() ? [text.trim(), ...parts] : parts);
    setText("");
  };

  const interactive = !disabled && !readOnly;

  return (
    <div data-slot="tags-input" className={cn("flex w-full min-w-0 flex-col gap-1.5", className)}>
      <div
        role="group"
        aria-label={labelledBy ? undefined : ariaLabel}
        aria-labelledby={labelledBy}
        aria-disabled={disabled || undefined}
        onMouseDown={(e) => {
          // A press on the frame's padding puts the caret in the field.
          if (e.target === e.currentTarget && interactive) {
            e.preventDefault();
            input.current?.focus();
          }
        }}
        className={cn(
          "relative flex w-full flex-wrap items-center",
          SURFACE,
          FRAME[size],
          interactive && "cursor-text",
          "has-[input:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          (invalid || message) && "shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)] has-[input:focus-visible]:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
          disabled && "cursor-not-allowed opacity-50",
          // Room for the clear button, which stays pinned to the first row's right end however the tags wrap.
          clearable && interactive && tags.length > 0 && (size === "sm" ? "pr-7 pointer-coarse:pr-9" : "pr-8 pointer-coarse:pr-10"),
        )}
      >
        {tags.length > 0 && (
        <div role="list" aria-label={labelledBy ? undefined : ariaLabel} aria-labelledby={labelledBy} className="contents">
          {tags.map((tag, i) => (
            <Tag
              key={allowDuplicates ? `${tag}-${i}` : tag}
              ref={(el) => {
                tagEls.current[i] = el;
              }}
              role="listitem"
              size="sm"
              tabIndex={interactive ? (active === i ? 0 : -1) : undefined}
              aria-keyshortcuts={interactive ? "Backspace Delete" : undefined}
              onKeyDown={interactive ? (e) => onTagKey(e, i) : undefined}
              onFocus={() => setActive(i)}
              onRemove={interactive ? () => remove(i, "field") : undefined}
              removeTabIndex={-1}
              removeLabel={`Remove ${tag}`}
              className={cn(
                "max-w-[min(100%,16rem)] outline-none",
                focusRing,
                fresh.has(tag) && "transition-[opacity,scale,background-color,box-shadow] starting:scale-90 starting:opacity-0 motion-reduce:transition-none",
              )}
            >
              {tag}
            </Tag>
          ))}
        </div>
        )}
        {!readOnly && (
          <input
            ref={input}
            id={fieldId}
            value={text}
            disabled={disabled}
            placeholder={full ? `Limit of ${max} reached` : tags.length ? "" : placeholder}
            aria-label={labelledBy ? undefined : `Add to ${ariaLabel}`}
            aria-labelledby={labelledBy}
            aria-describedby={[describedBy, message && msgId].filter(Boolean).join(" ") || undefined}
            aria-invalid={invalid || !!message || undefined}
            autoComplete="off"
            enterKeyHint="enter"
            onChange={(e) => {
              setText(e.target.value);
              if (message) setMessage("");
            }}
            onKeyDown={onInputKey}
            onPaste={onPaste}
            onFocus={() => setActive(-1)}
            onBlur={() => {
              if (addOnBlur && text.trim() && add(splitTags(text, delimiters))) setText("");
            }}
            className="h-6 min-w-[6rem] flex-1 bg-transparent px-1.5 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          />
        )}
        {clearable && interactive && tags.length > 0 && (
          <button
            type="button"
            aria-label="Clear all tags"
            onClick={() => {
              commit([]);
              setMessage("");
              setAnnounce("Cleared all tags");
              setActive(-1);
              input.current?.focus();
            }}
            className={cn(
              "absolute grid size-6 cursor-pointer place-items-center rounded-[6px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground pointer-coarse:size-8",
              size === "sm" ? "top-0.5 right-0.5" : "top-1 right-1",
              focusRing,
            )}
          >
            <Clear />
          </button>
        )}
      </div>
      {message && (
        <p id={msgId} className="text-xs text-red-600 dark:text-red-400">
          {message}
        </p>
      )}
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
      {name && tags.map((t, i) => <input key={`${t}-${i}`} type="hidden" name={name} value={t} />)}
    </div>
  );
}
