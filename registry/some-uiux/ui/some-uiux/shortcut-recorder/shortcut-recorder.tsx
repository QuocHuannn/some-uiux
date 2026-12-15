"use client";
/** @registry name="shortcut-recorder" type="ui" title="Shortcut Recorder" description="A field that records a keyboard shortcut: held modifiers light up as keys while you build the chord, a combination already in use asks before it is taken, Escape cancels, Backspace clears and reset restores the default. Records in the format Keyboard Shortcuts reads." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/shortcut-recorder/shortcut-recorder.tsx via https://uiarc.dev/r/shortcut-recorder.json (fetched 2026-12-15).

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { SURFACE } from "../field-class";
import { Kbd } from "../kbd";
import { shortcutLabels, spokenShortcut, useIsMac } from "../keyboard-shortcuts/keyboard-shortcuts";
import { findConflict, hasStrongModifier, heldModifiers, shortcutFromEvent, type ShortcutBinding } from "./shortcut-recorder-utils";

export { RESERVED_SHORTCUTS, canonicalShortcut, findConflict, hasStrongModifier, heldModifiers, isModifierKey, sameShortcut, shortcutFromEvent, type KeyEventLike, type ShortcutBinding } from "./shortcut-recorder-utils";

export interface ShortcutRecorderProps {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  /** The shortcut, e.g. "mod+shift+k". null is none. */
  value?: string | null;
  defaultValue?: string | null;
  /** `replaced` is the binding the shortcut was taken from after "Use anyway", so you can unbind it there. */
  onValueChange?: (value: string | null, details: { replaced?: ShortcutBinding }) => void;
  /** What the reset button restores. Default: defaultValue. */
  resetValue?: string | null;
  /** Shortcuts already in use. Recording one of them asks before taking it. */
  bindings?: ShortcutBinding[];
  /** Also ask about combinations the browser or system keeps, such as ⌘W and ⌘C. Default true. */
  warnReserved?: boolean;
  /** Require ⌘/Ctrl, ⌥/Alt or ⌃ (function keys are always allowed), so the shortcut never fires while typing. Default true. */
  requireModifier?: boolean;
  /** Key labels for a Mac (⌘ ⌥ ⇧) or a PC (Ctrl Alt Shift). Default: the visitor's platform. */
  platform?: "mac" | "pc";
  placeholder?: string;
  description?: ReactNode;
  disabled?: boolean;
  id?: string;
  className?: string;
}

type Pending = { shortcut: string; binding: ShortcutBinding; reserved: boolean };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Reset = () => (
  <svg {...S} className="size-3.5">
    <path d="M3 8a5 5 0 1 0 1.46-3.54" />
    <path d="M3 2.5v3h3" />
  </svg>
);
const Clear = () => (
  <svg {...S} className="size-3.5">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);

/** Modifier key labels in the platform's order: ⌃ ⌥ ⇧ ⌘ on a Mac, Ctrl Win Alt Shift elsewhere (the order of Keyboard Shortcuts). */
function modifierLabels(mods: string[], mac: boolean) {
  const has = (m: string) => mods.includes(m);
  if (mac) return [has("ctrl") && "⌃", has("alt") && "⌥", has("shift") && "⇧", has("mod") && "⌘"].filter((l): l is string => !!l);
  return [has("mod") && "Ctrl", has("meta") && "Win", has("alt") && "Alt", has("shift") && "Shift"].filter((l): l is string => !!l);
}

const ACTION = cn(
  // 24px with the ring drawn just inside it, so the focus ring keeps about 5px from the field's edges.
  "grid size-6 flex-none cursor-pointer place-items-center rounded-[6px] text-muted-foreground pointer-coarse:size-8",
  "transition-[background-color,color,scale,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground active:scale-[.94] motion-reduce:transition-none",
  "starting:scale-75 starting:opacity-0",
  focusRing,
  // After focusRing, so it wins over its 2px offset.
  "focus-visible:outline-offset-[-1px]",
);

/**
 * A field that records a keyboard shortcut. Press it, then press the combination: held modifiers light up as keys while
 * you build the chord, the finished shortcut settles into place, and a combination that is already taken asks before
 * it is used. Escape cancels, Backspace clears, and the reset button restores the default.
 */
export function ShortcutRecorder({
  label,
  hideLabel = false,
  value,
  defaultValue = null,
  onValueChange,
  resetValue,
  bindings = [],
  warnReserved = true,
  requireModifier = true,
  platform,
  placeholder = "Record shortcut",
  description,
  disabled = false,
  id,
  className,
}: ShortcutRecorderProps) {
  const detectedMac = useIsMac();
  const mac = platform ? platform === "mac" : detectedMac;
  const uid = useId();
  const buttonId = id ?? `${uid}-button`;
  const labelId = `${uid}-label`;
  const messageId = `${uid}-message`;

  const [inner, setInner] = useState<string | null>(defaultValue);
  const current = value !== undefined ? value : inner;
  const restoreTo = resetValue !== undefined ? resetValue : defaultValue;

  const [recording, setRecording] = useState(false);
  const [live, setLive] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [settled, setSettled] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const buttonRef = useRef<HTMLButtonElement>(null);

  const spoken = (s: string | null) => (s ? spokenShortcut(s, mac) : "none");

  const commit = useCallback(
    (next: string | null, replaced?: ShortcutBinding) => {
      setPending(null);
      setNudge(null);
      if (value === undefined) setInner(next);
      onValueChange?.(next, { replaced });
      setSettled((n) => n + 1);
      setAnnouncement(next ? `Shortcut set to ${spokenShortcut(next, mac)}` : "Shortcut cleared");
    },
    [mac, onValueChange, value],
  );

  useEffect(() => {
    if (!settled) return;
    const t = window.setTimeout(() => setSettled(0), 700);
    return () => window.clearTimeout(t);
  }, [settled]);

  const start = () => {
    if (disabled) return;
    setPending(null);
    setNudge(null);
    setLive([]);
    setRecording(true);
    setAnnouncement("Recording. Press the new shortcut, or Escape to cancel.");
  };
  const stop = () => {
    setRecording(false);
    setLive([]);
  };

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (!recording) {
      if ((e.key === "Backspace" || e.key === "Delete") && current) {
        e.preventDefault();
        commit(null);
      }
      return;
    }
    if (e.nativeEvent.isComposing) return;
    // Tab and Shift+Tab still leave the field, so a keyboard user is never trapped in it.
    if (e.key === "Tab" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      stop();
      return;
    }
    // The chord belongs to the recorder: keep it from the page's own shortcuts (a ⌘K menu) and from an enclosing dialog.
    e.preventDefault();
    e.stopPropagation();
    const bare = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
    if (bare && e.key === "Escape") {
      stop();
      setNudge(null);
      setAnnouncement("Recording canceled");
      return;
    }
    if (bare && (e.key === "Backspace" || e.key === "Delete")) {
      stop();
      commit(null);
      return;
    }
    const shortcut = shortcutFromEvent(e.nativeEvent, mac);
    if (!shortcut) {
      setLive(heldModifiers(e, mac));
      return;
    }
    if (requireModifier && !hasStrongModifier(shortcut)) {
      const hint = mac ? "Include ⌘, ⌥ or ⌃" : "Include Ctrl or Alt";
      setNudge(hint);
      setAnnouncement(hint);
      setLive(heldModifiers(e, mac));
      return;
    }
    stop();
    const conflict = findConflict(shortcut, { current, bindings, reserved: warnReserved, mac });
    if (conflict) {
      setPending({ shortcut, binding: conflict.binding, reserved: conflict.reserved });
      setAnnouncement(`${spokenShortcut(shortcut, mac)} is ${conflict.reserved ? "reserved for" : "used by"} ${conflict.binding.label}. Use anyway, or record another.`);
      return;
    }
    commit(shortcut);
  }

  const shown = pending?.shortcut ?? current;
  const labels = recording ? modifierLabels(live, mac) : shown ? (shortcutLabels(shown, mac)[0] ?? []) : [];
  // Keys that were not on screen a moment ago pop in, one after another; keys that stay do not move.
  const [chips, setChips] = useState({ key: labels.join(" "), fresh: new Set<string>() });
  const labelKey = labels.join(" ");
  if (chips.key !== labelKey) {
    const before = new Set(chips.key.split(" "));
    setChips({ key: labelKey, fresh: new Set(labels.filter((l) => !before.has(l))) });
  }
  const state = recording ? "recording" : pending ? "conflict" : "idle";
  const canReset = !disabled && !recording && (pending !== null || (current ?? null) !== (restoreTo ?? null));
  const canClear = !disabled && !recording && !!current && !pending;
  const message = pending
    ? { tone: "warning" as const, key: `c-${pending.shortcut}` }
    : nudge
      ? { tone: "hint" as const, key: `n-${nudge}`, text: nudge }
      : recording
        ? { tone: "hint" as const, key: "rec", text: "Esc to cancel, Backspace to clear" }
        : description
          ? { tone: "hint" as const, key: "d", text: description }
          : null;

  let freshIndex = 0;
  return (
    <div data-slot="shortcut-recorder" className={cn("grid min-w-0", disabled && "opacity-50", className)}>
      <MotionStyle />
      <span id={labelId} className={hideLabel ? "sr-only" : "mb-1.5 text-[13px] font-medium"}>
        {label}
      </span>
      {/* One frame holds the recorder and its actions, so every recorder in a list has the same width. */}
      <div
        data-state={state}
        className={cn(
          "flex h-9 min-w-0 items-center rounded-[9px] pointer-coarse:h-11",
          SURFACE,
          "has-[button[aria-pressed]:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          "data-[state=recording]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          "data-[state=conflict]:shadow-[0_0_0_1px_rgb(245_158_11/0.7),0_0_0_4px_rgb(245_158_11/0.14)]",
        )}
      >
        <button
          ref={buttonRef}
          id={buttonId}
          type="button"
          disabled={disabled}
          aria-labelledby={`${labelId} ${buttonId}`}
          aria-describedby={message ? messageId : undefined}
          aria-pressed={recording}
          data-state={state}
          onClick={(e) => {
            if (!recording) return start();
            // A click (not Enter or Space, which arrive as keys) stops recording.
            if (e.detail !== 0) {
              stop();
              setAnnouncement("Recording canceled");
            }
          }}
          onKeyDown={onKeyDown}
          onKeyUp={(e) => {
            if (recording) setLive(heldModifiers(e, mac));
          }}
          onBlur={() => {
            if (!recording) return;
            stop();
            setNudge(null);
          }}
          className={cn(
            "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-[inherit] bg-transparent px-2.5 text-left text-[13px] outline-none",
            "disabled:cursor-not-allowed",
          )}
        >
          <span className="sr-only">{recording ? "Recording" : shown ? spoken(shown) : placeholder}</span>
          <span aria-hidden="true" className="flex min-w-0 items-center gap-1 overflow-hidden">
            {recording && <span className="mr-0.5 size-1.5 flex-none rounded-full bg-red-500 motion-safe:animate-[su-shortcut-rec_1.2s_ease-in-out_infinite]" />}
            {labels.map((l) => {
              const fresh = chips.fresh.has(l);
              return (
                <Kbd
                  key={l}
                  data-su-m={fresh ? "pop" : undefined}
                  style={fresh ? { animationDelay: `${recording ? 0 : freshIndex++ * 35}ms` } : undefined}
                  className={cn(
                    "h-6 min-w-6 flex-none px-1.5 text-[12px] transition-[translate,background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                    (recording || settled > 0) && !pending && "translate-y-px border-b bg-muted text-foreground",
                    pending && "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                  )}
                >
                  {l}
                </Kbd>
              );
            })}
            {labels.length === 0 && (
              <span className={cn("truncate", recording ? "text-foreground" : "text-muted-foreground")}>
                <SwapText value={recording}>{recording ? "Press keys" : placeholder}</SwapText>
              </span>
            )}
          </span>
        </button>
        {(canReset || canClear) && (
          <span className="flex flex-none items-center gap-1 pr-1.5">
          {canReset && (
            <button
              type="button"
              aria-label={`Reset to ${spoken(restoreTo ?? null)}`}
              onClick={() => {
                commit(restoreTo ?? null);
                buttonRef.current?.focus();
              }}
              className={ACTION}
            >
              <Reset />
            </button>
          )}
          {canClear && (
            <button
              type="button"
              aria-label="Clear shortcut"
              onClick={() => {
                commit(null);
                buttonRef.current?.focus();
              }}
              className={ACTION}
            >
              <Clear />
            </button>
          )}
          </span>
        )}
      </div>

      <Fold open={!!message}>
        <div id={messageId} className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-1.5 text-[12px] leading-[1.45]", message?.tone === "warning" ? "text-amber-800 dark:text-amber-300" : "text-muted-foreground")}>
          <SwapText value={message?.key}>
            {pending ? (
              <>
                {pending.reserved ? "Reserved for" : "Already used by"} <strong className="font-medium">{pending.binding.label}</strong>
              </>
            ) : (
              message?.text
            )}
          </SwapText>
          {pending && (
            <span className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  commit(pending.shortcut, pending.reserved ? undefined : pending.binding);
                  buttonRef.current?.focus();
                }}
                className={cn("cursor-pointer rounded-[4px] font-medium text-foreground underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground", focusRing)}
              >
                Use anyway
              </button>
              <button
                type="button"
                onClick={() => {
                  setPending(null);
                  setAnnouncement("Kept the previous shortcut");
                  buttonRef.current?.focus();
                }}
                className={cn("cursor-pointer rounded-[4px] text-muted-foreground underline decoration-foreground/20 underline-offset-2 hover:text-foreground", focusRing)}
              >
                Cancel
              </button>
            </span>
          )}
        </div>
      </Fold>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}

export default ShortcutRecorder;
