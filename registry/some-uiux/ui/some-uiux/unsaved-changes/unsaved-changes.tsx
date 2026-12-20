"use client";
/** @registry name="unsaved-changes" type="ui" title="Unsaved Changes" description="Keeps edits from being lost on the way out: useUnsavedChanges asks before a reload or tab close, and its confirmLeave() opens a dialog (Keep editing, Discard, Save) before any navigation you start, resolving true when it is fine to go. UnsavedBar is the save bar that rises while there are changes, nudges when a leave was stopped, shows the saved state, and hands focus back to the field you came from when it goes." */
/* Adapted from aidankmcalister/sureui (MIT, © 2026 Aidan McAlister) components/ui/sureui/unsaved-changes.tsx @4730d30. */

/**
 * Unsaved Changes: two pieces that work together or alone.
 *
 * `useUnsavedChanges({ when, onSave, onDiscard })` returns `{ confirmLeave, dialog, asking }`. While `when` is true a
 * reload or tab close shows the browser's own prompt, and `confirmLeave()` opens the dialog; it resolves true once the
 * edits are saved or discarded, false on Keep editing, Escape, the backdrop or Close. Calls while it is open share one
 * answer. Save stays in the dialog until it settles; a failure shows the reason there and keeps everything. While `when`
 * is false it resolves true at once. It does not know your router: await it before any navigation you start.
 *
 * `UnsavedBar` is the bar for the same form: it rises from the bottom of its container while `dirty`, with Discard and
 * Save; `nudge` (a number you bump when confirmLeave said no) shakes it once and rings it so the eye finds it; after a
 * save it shows a check for a moment and folds away. When it goes while focus is on one of its buttons, focus returns to
 * the field the person came from, or to `restoreFocus()`.
 *
 * Changes from the source: the kit Dialog and buttons instead of a confirm-dialog dependency, a single Discard (the
 * dialog opens on Keep editing, so a stray Enter keeps the work), Save errors shown in the dialog instead of closing it,
 * and the save bar itself (the source had none) with its focus handoff, nudge and reduced motion (no rise or shake).
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Dialog } from "../dialog";

/** Every visible string of the leave dialog. */
export const UNSAVED_MESSAGES = {
  title: "Discard unsaved changes?",
  saveTitle: "Save changes before leaving?",
  description: "Your changes haven’t been saved yet.",
  keep: "Keep editing",
  discard: "Discard changes",
  save: "Save and leave",
  saving: "Saving…",
  saveFailed: "Couldn’t save. Your changes are still here.",
  discardFailed: "Couldn’t discard. Your changes are still here.",
};
export type UnsavedMessages = typeof UNSAVED_MESSAGES;

export interface UnsavedChangesOptions {
  /** There are unsaved changes. */
  when: boolean;
  /** Offers Save in the dialog. Resolve once saved; throw (or reject with an Error) to keep the dialog open with the reason. */
  onSave?: () => unknown;
  /** Runs when the person discards, before confirmLeave resolves true. */
  onDiscard?: () => unknown;
  /** Ask before a reload or tab close while `when`. Default true. */
  beforeUnload?: boolean;
  messages?: Partial<UnsavedMessages>;
}

export interface UnsavedChangesApi {
  /** Resolves true when it is fine to leave (nothing unsaved, saved, or discarded), false to stay. */
  confirmLeave: () => Promise<boolean>;
  /** Render it once, anywhere: the dialog confirmLeave opens. */
  dialog: ReactNode;
  /** The dialog is open. */
  asking: boolean;
}

export function useUnsavedChanges({ when, onSave, onDiscard, beforeUnload = true, messages }: UnsavedChangesOptions): UnsavedChangesApi {
  const t = { ...UNSAVED_MESSAGES, ...messages };
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState<"" | "save" | "discard">("");
  const [error, setError] = useState("");
  const answer = useRef<{ promise: Promise<boolean>; resolve: (ok: boolean) => void } | null>(null);
  const latest = useRef({ when, onSave, onDiscard });
  useLayoutEffect(() => {
    latest.current = { when, onSave, onDiscard };
  });

  useEffect(() => {
    if (!when || !beforeUnload) return;
    const onLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [when, beforeUnload]);

  const settle = useCallback((ok: boolean) => {
    answer.current?.resolve(ok);
    answer.current = null;
    setAsking(false);
    setBusy("");
    setError("");
  }, []);

  // Nothing left to lose (saved elsewhere, reset): an open question answers itself.
  useEffect(() => {
    if (!when && answer.current) settle(true);
  }, [when, settle]);

  // A pending question must not hang forever if the form goes away.
  useEffect(() => () => answer.current?.resolve(false), []);

  const confirmLeave = useCallback(() => {
    if (!latest.current.when) return Promise.resolve(true);
    if (!answer.current) {
      const { promise, resolve } = Promise.withResolvers<boolean>();
      answer.current = { promise, resolve };
      setAsking(true);
    }
    return answer.current.promise;
  }, []);

  const run = async (kind: "save" | "discard") => {
    const fn = kind === "save" ? latest.current.onSave : latest.current.onDiscard;
    if (busy) return;
    setBusy(kind);
    setError("");
    try {
      await fn?.();
      settle(true);
    } catch (e) {
      setBusy("");
      setError(e instanceof Error && e.message ? e.message : kind === "save" ? t.saveFailed : t.discardFailed);
    }
  };

  const dialog = (
    <Dialog
      open={asking}
      onOpenChange={(open) => !open && !busy && settle(false)}
      size="sm"
      title={onSave ? t.saveTitle : t.title}
      description={t.description}
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" data-autofocus="" aria-disabled={!!busy || undefined} onClick={() => !busy && settle(false)}>
            {t.keep}
          </Button>
          <Button variant="destructive" loading={busy === "discard"} aria-disabled={busy === "save" || undefined} onClick={() => void run("discard")}>
            {t.discard}
          </Button>
          {onSave && (
            <Button loading={busy === "save"} aria-disabled={busy === "discard" || undefined} onClick={() => void run("save")}>
              {busy === "save" ? t.saving : t.save}
            </Button>
          )}
        </div>
      }
    >
      {error && (
        <p role="alert" className="flex items-start gap-1.5 pb-1 text-[12.5px] text-red-600 dark:text-red-400">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="mt-0.5 size-3.5 flex-none">
            <circle cx="8" cy="8" r="6.25" />
            <path d="M8 5v3.5M8 10.9v.1" />
          </svg>
          {error}
        </p>
      )}
    </Dialog>
  );

  return { confirmLeave, dialog, asking };
}

/* ── Save bar ── */

export interface UnsavedBarProps {
  /** There are unsaved changes: the bar shows. */
  dirty: boolean;
  /** Saves. Resolve once saved (the bar shows the saved state, then folds away); throw to show `failedText` and keep it. */
  onSave: () => unknown;
  /** Throws the edits away. Without it there is no Discard. */
  onDiscard?: () => void;
  /** Bump to draw the eye to the bar (after confirmLeave said no): one shake and a ring. */
  nudge?: number;
  /** Where focus goes when the bar hides while focused. Default: the element focused before the bar was. */
  restoreFocus?: () => HTMLElement | null;
  message?: ReactNode;
  saveLabel?: string;
  savingLabel?: string;
  discardLabel?: string;
  savedText?: string;
  failedText?: string;
  /** "sticky" sits at the bottom of the scrolling container (default); "static" stays in flow. */
  position?: "sticky" | "static";
  /** Polite announcement when changes appear and after a save. Default true. */
  announce?: boolean;
  className?: string;
}

export function UnsavedBar({
  dirty,
  onSave,
  onDiscard,
  nudge = 0,
  restoreFocus,
  message = "You have unsaved changes",
  saveLabel = "Save changes",
  savingLabel = "Saving…",
  discardLabel = "Discard",
  savedText = "All changes saved",
  failedText = "Couldn’t save. Your changes are still here.",
  position = "sticky",
  announce = true,
  className,
}: UnsavedBarProps) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const cameFrom = useRef<HTMLElement | null>(null);
  /** A press inside the bar removes the pressed button (Save turns into the saved note, Discard hides the bar). */
  const restorePending = useRef(false);
  const id = useId();
  // New edits after a save or a failure: the bar is about them now. Adjusted during render.
  const [lastDirty, setLastDirty] = useState(dirty);
  if (dirty !== lastDirty) {
    setLastDirty(dirty);
    if (dirty) {
      setSaved(false);
      setFailed(false);
    }
  }
  const shown = dirty || saving || saved;

  useEffect(() => {
    if (!saved) return;
    const t = window.setTimeout(() => setSaved(false), 1600);
    return () => window.clearTimeout(t);
  }, [saved]);

  // One shake per bump, played on the node itself so the buttons inside keep their focus. Reduced motion: the ring only.
  useEffect(() => {
    if (!nudge || prefersReducedMotion()) return;
    const anim = barRef.current?.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-5px)", offset: 0.2 }, { transform: "translateX(4px)", offset: 0.45 }, { transform: "translateX(-2px)", offset: 0.7 }, { transform: "translateX(0)" }],
      { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" },
    );
    return () => anim?.cancel();
  }, [nudge]);

  // The buttons went away (saved note, bar hidden) while one had focus: give focus back where it came from.
  useLayoutEffect(() => {
    if (shown && !saved) return;
    const root = rootRef.current;
    if (!root || !(restorePending.current || root.contains(document.activeElement))) return;
    restorePending.current = false;
    const to = restoreFocus?.() ?? cameFrom.current;
    if (to?.isConnected) to.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  }, [shown, saved, restoreFocus]);

  const focusInside = () => !!rootRef.current?.contains(document.activeElement);

  const save = async () => {
    if (saving) return;
    restorePending.current = focusInside();
    setSaving(true);
    setFailed(false);
    try {
      await onSave();
      setSaved(true);
    } catch {
      // Save stays where it was, so focus does too.
      restorePending.current = false;
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const onFocusIn = (event: FocusEvent) => {
    const from = event.relatedTarget as HTMLElement | null;
    if (from && !rootRef.current?.contains(from)) cameFrom.current = from;
  };

  const status = saved ? savedText : failed ? "" : dirty ? (typeof message === "string" ? message : "Unsaved changes") : "";

  return (
    <div
      ref={rootRef}
      data-slot="unsaved-bar"
      data-state={saving ? "saving" : saved ? "saved" : failed ? "failed" : dirty ? "dirty" : "clean"}
      onFocus={onFocusIn}
      inert={!shown || undefined}
      className={cn(
        "z-10 grid transition-[grid-template-rows,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
        position === "sticky" && "sticky bottom-3",
        shown ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        className,
      )}
    >
      <MotionStyle />
      <div className="min-h-0">
        <div
          ref={barRef}
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border bg-popover px-3.5 py-2.5 text-[13px] text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_-2px_rgb(0_0_0/0.08)] transition-[translate,box-shadow,border-color] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
            shown ? "translate-y-0" : "translate-y-3",
            nudge > 0 && dirty ? "border-amber-500/60 ring-4 ring-amber-500/15 dark:border-amber-400/50 dark:ring-amber-400/15" : "border-border",
          )}
        >
          <p id={`${id}-msg`} className="flex min-w-0 flex-1 basis-44 items-center gap-2">
            {saved ? (
              <>
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none" data-su-m="draw">
                  <circle cx="8" cy="8" r="7" className="su-m-ring origin-center fill-emerald-600 [transform-box:fill-box] dark:fill-emerald-500" />
                  <path className="su-m-stroke stroke-white dark:stroke-emerald-950" pathLength={1} d="M5 8.3 7 10.2l4-4.3" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="font-medium">{savedText}</span>
              </>
            ) : failed ? (
              <span role="alert" className="text-red-600 dark:text-red-400">
                {failedText}
              </span>
            ) : (
              <>
                <span aria-hidden="true" className="size-2 flex-none rounded-full bg-amber-500 shadow-[0_0_0_3px_rgb(245_158_11/0.2)] dark:bg-amber-400" />
                <span className="font-medium">{message}</span>
              </>
            )}
          </p>
          {!saved && (
            <div className="ml-auto flex flex-none items-center gap-1.5">
              {onDiscard && (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-disabled={saving || undefined}
                  onClick={() => {
                    if (saving) return;
                    restorePending.current = focusInside();
                    onDiscard();
                  }}
                >
                  {discardLabel}
                </Button>
              )}
              <Button size="sm" loading={saving} aria-describedby={`${id}-msg`} onClick={() => void save()}>
                {saving ? savingLabel : saveLabel}
              </Button>
            </div>
          )}
        </div>
      </div>
      {announce && (
        <span role="status" className="sr-only">
          {status}
        </span>
      )}
    </div>
  );
}

export default UnsavedBar;
