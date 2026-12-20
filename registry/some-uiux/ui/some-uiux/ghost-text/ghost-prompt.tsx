"use client";
/** @registry part-of="ghost-text" */
// Adapted from knowns-dev/knowns-ui (MIT, © 2026 Knowns Lab) registry/knowns/ui/knowns/ghost-prompt-input/ghost-prompt-input.tsx (v0.15.0), rebuilt on Ghost Text.

import { useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Kbd } from "../kbd";
import { GhostText, type GhostAcceptKind } from "./ghost-text";
import { matchPrompt, normalizePrompts, wrapIndex, type GhostPromptItem } from "./ghost-utils";

export type { GhostPromptItem, GhostPromptSuggestion } from "./ghost-utils";

const ArrowUp = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 13V3.5M3.75 7.5 8 3.25l4.25 4.25" />
  </svg>
);
const Chevron = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d={up ? "M4.5 9.75 8 6.25l3.5 3.5" : "M4.5 6.25 8 9.75l3.5-3.5"} />
  </svg>
);

const railButton = cn(
  "inline-flex h-6 cursor-pointer items-center rounded-[6px] text-[11.5px] font-medium text-muted-foreground",
  "transition-[background-color,color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground active:scale-[.94] motion-reduce:transition-none",
  "disabled:pointer-events-none disabled:opacity-40",
  focusRing,
);

export interface GhostPromptProps {
  /** Controlled text. */
  value?: string;
  /** Uncontrolled starting text. Default "". */
  defaultValue?: string;
  /** Every change: typing or an accepted suggestion. */
  onValueChange?: (value: string) => void;
  /** Follow-up prompts, in order. With nothing typed the active one shows in full; typing the start of any of them narrows to it. */
  suggestions: readonly GhostPromptItem[];
  /** Enter or the send button, with the trimmed text. Clear the value here when controlled. */
  onSubmit?: (value: string) => void;
  /** A suggestion was taken: the whole rest (Tab or the chip) or one word (Ctrl/Cmd+Right). */
  onAccept?: (text: string, kind: GhostAcceptKind) => void;
  /** Shown when no suggestion is visible. Default "Ask a follow-up…". */
  placeholder?: string;
  /** The clickable Tab key right after the ghost text. Default true. */
  showTabChip?: boolean;
  /** The lower rail: a pill per labelled suggestion, a counter and previous/next. Default true. */
  showCycleControls?: boolean;
  /** Sending: the send button spins and ignores presses, suggestions hide. */
  loading?: boolean;
  /** An error under the composer, with Retry when `onRetry` is set. */
  error?: string;
  onRetry?: () => void;
  disabled?: boolean;
  /** Names the field. Default "Follow-up prompt". */
  "aria-label"?: string;
  id?: string;
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement | HTMLTextAreaElement>;
}

/**
 * A chat composer that proposes the next prompt as ghost text after the caret. Tab or the inline Tab key takes it,
 * Ctrl/Cmd+Right takes a word, Up/Down (with nothing typed) or the rail cycles through the suggestions, Esc hides it.
 */
export function GhostPrompt({
  value: controlled,
  defaultValue = "",
  onValueChange,
  suggestions,
  onSubmit,
  onAccept,
  placeholder = "Ask a follow-up…",
  showTabChip = true,
  showCycleControls = true,
  loading = false,
  error,
  onRetry,
  disabled = false,
  "aria-label": ariaLabel = "Follow-up prompt",
  id,
  name,
  className,
  ref,
}: GhostPromptProps) {
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const keysId = useId();
  const [own, setOwn] = useState(defaultValue);
  const value = controlled ?? own;
  const prompts = normalizePrompts(suggestions);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const blocked = disabled || loading;
  const match = blocked || dismissed ? null : matchPrompt(value, prompts, active);
  const shownIndex = match ? match.index : wrapIndex(active, 0, prompts.length);
  const canCycle = prompts.length > 1 && value.length === 0 && !blocked;
  const labelled = prompts.some((p) => p.label);

  const setValue = (next: string) => {
    if (controlled === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const focusField = () => field.current?.focus();
  const setRef = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
    field.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };

  const pick = (index: number) => {
    if (prompts.length === 0 || blocked) return;
    const i = wrapIndex(index, 0, prompts.length);
    setActive(i);
    setDismissed(false);
    setAnnouncement(`Suggestion ${i + 1} of ${prompts.length}: ${prompts[i]!.text}`);
  };

  // The rail's Accept button: the same as Tab, then the caret goes back to the end of the field.
  const acceptAll = () => {
    if (!match) return;
    const next = value + match.suffix;
    setValue(next);
    setAnnouncement("Suggestion inserted.");
    onAccept?.(match.suffix, "all");
    requestAnimationFrame(() => {
      const el = field.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.length, next.length);
    });
  };

  const submit = () => {
    const text = value.trim();
    if (!text || blocked) return;
    // The send button may go disabled under the pointer once the text clears: keep focus in the field.
    focusField();
    onSubmit?.(text);
  };

  const keyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && canCycle && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      pick(shownIndex + (e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className={cn("w-full", className)} data-slot="ghost-prompt" data-ghost={match ? "" : undefined}>
      <div
        className={cn(
          "overflow-hidden rounded-2xl bg-card",
          "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)]",
          "transition-[box-shadow] duration-(--su-dur) ease-(--su-ease-out)",
          "has-[textarea:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_70%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_14%,transparent),0_8px_24px_-12px_rgb(0_0_0/0.12)]",
          error && "shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_1px_2px_rgb(0_0_0/0.04)]",
          "dark:bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))]",
          disabled && "opacity-60",
        )}
      >
        <div className="flex items-end gap-2 py-2 pr-2 pl-3.5">
          <GhostText
            ref={setRef}
            id={id}
            name={name}
            multiline
            rows={1}
            value={value}
            onChange={(next) => {
              if (next.length === 0) setDismissed(false);
              setValue(next);
            }}
            suggestion={match?.suffix ?? null}
            onAccept={(text, kind) => {
              setAnnouncement(kind === "all" ? "Suggestion inserted." : "Word inserted.");
              onAccept?.(text, kind);
            }}
            onDismiss={() => {
              setDismissed(true);
              setAnnouncement("Suggestion dismissed.");
            }}
            onKeyDown={keyDown}
            showHint={showTabChip}
            hintPlacement="inline"
            placeholder={placeholder}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-describedby={keysId}
            className="min-w-0 flex-1"
            fieldClassName="max-h-40 min-h-8 rounded-none bg-transparent px-0 py-1.5 leading-5 shadow-none [field-sizing:content] focus-visible:shadow-none dark:bg-transparent"
          />
          <Button
            variant="primary"
            size="sm"
            icon={<ArrowUp />}
            aria-label={loading ? "Sending" : "Send prompt"}
            loading={loading}
            disabled={disabled || (!loading && value.trim().length === 0)}
            onClick={submit}
            className="flex-none rounded-full! transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97]"
          />
        </div>

        {(showCycleControls || showTabChip) && prompts.length > 0 && (
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-[color-mix(in_srgb,var(--foreground)_8%,transparent)] px-2.5 py-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-0.5">
              {showCycleControls && labelled ? (
                prompts.map((p, i) => {
                  const on = Boolean(match) && i === shownIndex;
                  return (
                    <button
                      key={`${i}-${p.label ?? p.text}`}
                      type="button"
                      aria-pressed={on}
                      title={p.text}
                      disabled={blocked || value.length > 0}
                      onClick={() => pick(i)}
                      className={cn(railButton, "px-2", on && "bg-muted text-foreground")}
                    >
                      {p.label ?? `#${i + 1}`}
                    </button>
                  );
                })
              ) : showTabChip ? (
                <button type="button" aria-disabled={!match || undefined} onClick={acceptAll} className={cn(railButton, "gap-1.5 px-1.5", !match && "opacity-40")}>
                  <Kbd size="sm">Tab</Kbd>
                  {match ? "Accept suggestion" : "No suggestion"}
                </button>
              ) : null}
            </div>

            {showCycleControls && prompts.length > 1 && (
              <div className="ml-auto flex flex-none items-center gap-1">
                <span className="mr-1 text-[11.5px] text-muted-foreground tabular-nums" aria-hidden="true">
                  {shownIndex + 1} / {prompts.length}
                </span>
                <button type="button" disabled={!canCycle} onClick={() => pick(shownIndex - 1)} aria-label="Previous suggestion" title="Previous suggestion (Up arrow)" className={cn(railButton, "w-6 justify-center")}>
                  <Chevron up />
                </button>
                <button type="button" disabled={!canCycle} onClick={() => pick(shownIndex + 1)} aria-label="Next suggestion" title="Next suggestion (Down arrow)" className={cn(railButton, "w-6 justify-center")}>
                  <Chevron />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-2 flex items-center justify-between gap-2 px-1 text-[12.5px] text-red-600 dark:text-red-400">
          <span className="min-w-0">{error}</span>
          {onRetry && (
            <button
              type="button"
              onClick={() => {
                focusField();
                onRetry();
              }}
              className={cn("flex-none cursor-pointer rounded-[6px] px-1.5 py-0.5 font-medium underline underline-offset-2 hover:text-foreground", focusRing)}
            >
              Retry
            </button>
          )}
        </div>
      )}

      <span id={keysId} className="sr-only">
        {canCycle ? "Up or Down Arrow shows another suggestion. Enter sends, Shift plus Enter adds a line." : "Enter sends, Shift plus Enter adds a line."}
      </span>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}

export default GhostPrompt;
