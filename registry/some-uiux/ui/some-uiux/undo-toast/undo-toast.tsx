"use client";
/** @registry name="undo-toast" type="ui" title="Undo Toast" description="Remove rows from a list in one click and take it back: the row slides out and the list closes up, a toast counts down on a ring, further removals pile into that same toast, and Undo or Cmd/Ctrl+Z reopens each row at its old index. Nothing is final until the timer ends; if saving then fails, the rows reappear with a message." */

/*
 * Undo Toast. Removed rows stay in the list, folded away (grid rows 1fr to 0fr on the glide curve, content slipping
 * aside on transform and opacity), until the batch commits; that is what lets undo reopen them at their exact index.
 * The countdown is one WAAPI animation on the ring: pausing it (hover, focus, a hidden tab) stops the ring exactly
 * where it is, and its finish commits. Seconds re-render once per whole second.
 */

import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle, Odometer } from "@/lib/some-uiux/motion";
import { useExit } from "@/components/ui/some-uiux/use-floating";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";

export interface UndoAction {
  /** The verb, used in failure copy: "Archive". */
  label: string;
  /** Past tense for the toast: "archived". */
  done: string;
  icon?: ReactNode;
}

export interface UndoEntry<T> {
  key: string;
  item: T;
  /** Index in the list when it was removed. */
  index: number;
  kind: string;
}

export interface UndoRowContext {
  /** Remove this row with an action kind (default: the first key of `actions`). */
  remove: (kind?: string) => void;
  /** True while the row is folded away. */
  removed: boolean;
  /** Changes each time the row is put back (0 before). */
  restoredAt: number;
}

export interface UndoToastHandle {
  remove: (key: string, kind?: string) => void;
  undo: () => void;
  commit: () => void;
}

export interface UndoToastProps<T> {
  /** A stable key per item: removed and restored rows keep their identity. */
  getKey: (item: T) => string;
  renderItem: (item: T, ctx: UndoRowContext) => ReactNode;
  /** Accessible name of the list. */
  label: string;
  /** Controlled items. Removed rows stay here, folded, until their batch commits. */
  items?: readonly T[];
  defaultItems?: readonly T[];
  /** The list without the committed rows; never called while a removal can still be undone. */
  onItemsChange?: (items: T[]) => void;
  /** Kinds of removal. Default archive and delete. */
  actions?: Record<string, UndoAction>;
  /** Singular and plural nouns for the toast. Default ["item", "items"]. */
  noun?: readonly [string, string];
  /** How long the undo window stays open, ms. Refills when a row joins the batch. Default 6000. */
  duration?: number;
  /** Fires the moment a row leaves, so an optimistic client can tell the server straight away. */
  onRemove?: (entries: UndoEntry<T>[]) => void;
  /** On undo. A promise shows Restoring; a rejection keeps the rows removed and restarts the countdown. */
  onUndo?: (entries: UndoEntry<T>[]) => void | Promise<unknown>;
  /** When the window closes, or when the list goes away before that. A rejection opens the rows again and says so. */
  onCommit?: (entries: UndoEntry<T>[]) => void | Promise<unknown>;
  /** Cmd+Z (Apple) or Ctrl+Z undoes the pending batch, except inside a text field. Default true. */
  undoShortcut?: boolean;
  /** Hovering or focusing the toast pauses the countdown. Default true. */
  pauseOnHover?: boolean;
  /** Shown once every row is gone. */
  empty?: ReactNode;
  /** "container" pins the toast inside the list's own box, near its lower edge (leave ~76px of padding); "viewport" pins it to the screen. */
  toastPlacement?: "container" | "viewport";
  ref?: Ref<UndoToastHandle>;
  className?: string;
  style?: CSSProperties;
}

export const DEFAULT_UNDO_ACTIONS: Record<string, UndoAction> = {
  archive: { label: "Archive", done: "archived" },
  delete: { label: "Delete", done: "deleted" },
};

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** "Conversation archived", "3 conversations archived", "2 archived, 1 deleted". */
export function batchMessage(entries: readonly { kind: string }[], actions: Record<string, UndoAction>, noun: readonly [string, string]): { count: number; text: string } {
  const counts = new Map<string, number>();
  for (const e of entries) counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
  const n = entries.length;
  if (counts.size > 1) return { count: n, text: [...counts].map(([k, c]) => `${c} ${actions[k]?.done ?? k}`).join(", ") };
  const done = actions[entries[0]?.kind ?? ""]?.done ?? "removed";
  return { count: n, text: n === 1 ? `${cap(noun[0])} ${done}` : `${n} ${noun[1]} ${done}` };
}

const subscribeNone = () => () => {};
const isApple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
const subscribePointer = (cb: () => void) => {
  const mq = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(pointer: fine)") : null;
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
const finePointer = () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: fine)").matches;

const FOCUSABLE = "[data-su-undo-row], button:not([disabled]), a[href], input, [tabindex]:not([tabindex='-1'])";

type ToastState = { phase: "pending" | "restoring" | "restored" | "error"; text: string; count: number; nudge: number; refill: number };

const CheckIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const AlertIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-4">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.75v3.75M8 11h.01" />
  </svg>
);

export function UndoToast<T>({
  getKey,
  renderItem,
  label,
  items: itemsProp,
  defaultItems = [],
  onItemsChange,
  actions = DEFAULT_UNDO_ACTIONS,
  noun = ["item", "items"],
  duration = 6000,
  onRemove,
  onUndo,
  onCommit,
  undoShortcut = true,
  pauseOnHover = true,
  empty,
  toastPlacement = "container",
  ref,
  className,
  style,
}: UndoToastProps<T>) {
  const [own, setOwn] = useState<readonly T[]>(defaultItems);
  const items = itemsProp ?? own;
  const [removed, setRemoved] = useState<ReadonlyMap<string, string>>(new Map());
  const [batch, setBatch] = useState<UndoEntry<T>[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [restored, setRestored] = useState<ReadonlyMap<string, { n: number; order: number }>>(new Map());
  const [live, setLive] = useState({ text: "", n: 0 });
  const [seconds, setSeconds] = useState(Math.ceil(duration / 1000));
  const apple = useSyncExternalStore(subscribeNone, isApple, () => true);
  const fine = useSyncExternalStore(subscribePointer, finePointer, () => true);

  const ringRef = useRef<SVGCircleElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const anim = useRef<Animation | null>(null);
  const holds = useRef(new Set<string>());
  const pendingFocus = useRef<{ key: string | null; control: number } | null>(null);
  const restoreStamp = useRef(0);
  const firstKey = actions ? Object.keys(actions)[0] ?? "remove" : "remove";

  const liveId = useId();
  const say = (text: string) => setLive((l) => ({ text, n: l.n + 1 }));

  // Everything the callbacks below need from the last commit.
  const latest = useRef({ items, batch, removed, toast, onCommit, onUndo, onRemove, onItemsChange, actions, noun, getKey, own: itemsProp === undefined });
  useEffect(() => {
    latest.current = { items, batch, removed, toast, onCommit, onUndo, onRemove, onItemsChange, actions, noun, getKey, own: itemsProp === undefined };
  });

  const restore = useCallback((entries: UndoEntry<T>[], how: "undo" | "error") => {
    const keys = new Set(entries.map((e) => e.key));
    restoreStamp.current += 1;
    const stamp = restoreStamp.current;
    const ordered = [...entries].sort((a, b) => a.index - b.index);
    setRemoved((m) => {
      const next = new Map(m);
      keys.forEach((k) => next.delete(k));
      return next;
    });
    setRestored((m) => {
      const next = new Map(m);
      ordered.forEach((e, order) => next.set(e.key, { n: stamp, order }));
      return next;
    });
    setBatch((b) => b.filter((e) => !keys.has(e.key)));
    if (how === "undo") {
      const { noun: nn } = latest.current;
      const text = entries.length === 1 ? `${cap(nn[0])} restored` : `${entries.length} ${nn[1]} restored`;
      setToast((t) => ({ phase: "restored", text, count: entries.length, nudge: (t?.nudge ?? 0) + 1, refill: t?.refill ?? 0 }));
      say(`${text}.`);
    }
  }, []);

  const commit = useCallback((leaving = false) => {
    const { batch: entries, onCommit: commitFn, actions: acts, noun: nn } = latest.current;
    if (!entries.length) return;
    // Taken: a callback that closes the list must not have them committed again on the way out.
    latest.current.batch = [];
    anim.current?.cancel();
    anim.current = null;
    const keys = new Set(entries.map((e) => e.key));
    // The toast is about to leave: focus inside it (Escape, or the timer running out on a focused Undo) moves to
    // the live row nearest the removed ones first, or to the list itself when none is left.
    if (groupRef.current?.contains(document.activeElement)) {
      const { items: cur, getKey: keyOf, removed: gone } = latest.current;
      const from = Math.min(...entries.map((e) => e.index));
      const liveIdx = cur.map((it, i) => ({ k: keyOf(it), i })).filter(({ k }) => !gone.has(k) && !keys.has(k));
      const target = liveIdx.find(({ i }) => i >= from) ?? liveIdx[liveIdx.length - 1];
      const li = target ? listRef.current?.querySelector<HTMLElement>(`[data-su-undo-key="${CSS.escape(target.k)}"]`) : null;
      (li?.querySelector<HTMLElement>(FOCUSABLE) ?? listRef.current)?.focus();
    }
    setBatch([]);
    setToast(null);
    const rest = () => latest.current.items.filter((it) => !keys.has(latest.current.getKey(it)));
    const finish = () => {
      const next = rest();
      if (latest.current.own) setOwn(next);
      if (!leaving) latest.current.onItemsChange?.(next);
      setRemoved((m) => {
        const n2 = new Map(m);
        keys.forEach((k) => n2.delete(k));
        return n2;
      });
    };
    let result: void | Promise<unknown>;
    try {
      result = commitFn?.(entries);
      // Not after the answer: by then the page may keep another list in the same place.
      if (leaving) latest.current.onItemsChange?.(rest());
    } catch (err) {
      result = Promise.reject(err);
    }
    if (!result || typeof (result as Promise<unknown>).then !== "function") return finish();
    (result as Promise<unknown>).then(finish, () => {
      restore(entries, "error");
      const kind = entries[0]?.kind ?? "";
      const verb = (acts[kind]?.label ?? "Remove").toLowerCase();
      const text = `Couldn’t ${verb} ${entries.length === 1 ? nn[0] : `${entries.length} ${nn[1]}`}`;
      setToast((t) => ({ phase: "error", text, count: entries.length, nudge: (t?.nudge ?? 0) + 1, refill: t?.refill ?? 0 }));
      say(`${text}.`);
    });
  }, [restore]);

  const undo = useCallback(
    (fromToast = false) => {
      const { batch: entries, onUndo: undoFn, toast: t } = latest.current;
      if (!entries.length || t?.phase === "restoring") return;
      // Taken back: an onUndo that closes the list must not commit them. The next render puts them back if it fails.
      latest.current.batch = [];
      anim.current?.pause();
      if (fromToast) pendingFocus.current = { key: [...entries].sort((a, b) => a.index - b.index)[0]!.key, control: 0 };
      let result: void | Promise<unknown>;
      try {
        result = undoFn?.(entries);
      } catch (err) {
        result = Promise.reject(err);
      }
      if (!result || typeof (result as Promise<unknown>).then !== "function") {
        anim.current?.cancel();
        anim.current = null;
        restore(entries, "undo");
        return;
      }
      setToast((s) => (s ? { ...s, phase: "restoring" } : s));
      (result as Promise<unknown>).then(
        () => {
          anim.current?.cancel();
          anim.current = null;
          restore(entries, "undo");
        },
        () => {
          pendingFocus.current = null;
          setToast((s) => ({ phase: "pending", text: "Couldn’t undo, try again", count: entries.length, nudge: (s?.nudge ?? 0) + 1, refill: (s?.refill ?? 0) + 1 }));
          say("Couldn’t undo, try again.");
        },
      );
    },
    [restore],
  );

  const remove = useCallback(
    (key: string, kind?: string) => {
      const { items: cur, removed: gone, getKey: keyOf, actions: acts, noun: nn, batch: b, onRemove: removeFn } = latest.current;
      if (gone.has(key)) return;
      const index = cur.findIndex((it) => keyOf(it) === key);
      if (index < 0) return;
      const k = kind && acts[kind] ? kind : firstKey;
      const entry: UndoEntry<T> = { key, item: cur[index]!, index, kind: k };
      // Hand focus to the same control on the next live row, or the previous one.
      const li = listRef.current?.querySelector<HTMLElement>(`[data-su-undo-key="${CSS.escape(key)}"]`);
      if (li && li.contains(document.activeElement)) {
        const controls = [...li.querySelectorAll<HTMLElement>(FOCUSABLE)];
        const control = Math.max(0, controls.indexOf(document.activeElement as HTMLElement));
        const liveKeys = cur.map(keyOf).filter((x) => x === key || !gone.has(x));
        const at = liveKeys.indexOf(key);
        pendingFocus.current = { key: liveKeys[at + 1] ?? liveKeys[at - 1] ?? null, control };
      }
      setRemoved((m) => new Map(m).set(key, k));
      const nextBatch = [...b, entry];
      latest.current.batch = nextBatch;
      latest.current.removed = new Map(gone).set(key, k);
      setBatch(nextBatch);
      const msg = batchMessage(nextBatch, acts, nn);
      setToast((t) => ({ phase: "pending", text: msg.text, count: msg.count, nudge: (t?.nudge ?? 0) + 1, refill: (t?.refill ?? 0) + 1 }));
      say(nextBatch.length === 1 ? `${msg.text}. ${apple ? "Command" : "Control"} Z or Undo brings it back.` : `${msg.text}.`);
      removeFn?.([entry]);
    },
    [firstKey, apple],
  );

  useImperativeHandle(ref, () => ({ remove, undo: () => undo(false), commit: () => commit() }), [remove, undo, commit]);

  // The countdown: one linear animation on the ring, restarted (full) whenever a row joins the batch.
  const exit = useExit(!!toast, 160);
  // The last toast stays drawn through its exit.
  const [lastToast, setLastToast] = useState(toast);
  if (toast && toast !== lastToast) setLastToast(toast);
  const refill = toast?.phase === "pending" ? toast.refill : -1;
  useLayoutEffect(() => {
    if (refill < 0) return;
    const ring = ringRef.current;
    anim.current?.cancel();
    if (!ring || typeof ring.animate !== "function") {
      const t = setTimeout(commit, duration);
      return () => clearTimeout(t);
    }
    const a = ring.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], { duration, easing: "linear", fill: "forwards" });
    a.onfinish = () => {
      if (anim.current === a) commit();
    };
    anim.current = a;
    // A hold whose element went away (the Undo button replaced by a check, a toast that left under the pointer)
    // fires no blur or pointerleave: drop holds that no longer match before deciding to pause.
    const group = groupRef.current;
    if (!group?.contains(document.activeElement)) holds.current.delete("focus");
    if (!group?.matches(":hover")) holds.current.delete("hover");
    if (holds.current.size || document.visibilityState === "hidden") a.pause();
    setSeconds(Math.ceil(duration / 1000));
    const tick = setInterval(() => {
      const t = Number(a.currentTime ?? 0);
      setSeconds(Math.max(0, Math.ceil((duration - t) / 1000)));
    }, 200);
    return () => clearInterval(tick);
  }, [refill, duration, commit]);
  // A list that goes away does not wait out the countdown: what was removed is committed at once.
  useEffect(
    () => () => {
      anim.current?.cancel();
      if (latest.current.toast?.phase !== "restoring") commit(true);
    },
    [commit],
  );

  const hold = useCallback((reason: string, on: boolean) => {
    if (on) holds.current.add(reason);
    else holds.current.delete(reason);
    const a = anim.current;
    if (!a || a.playState === "finished") return;
    if (holds.current.size) a.pause();
    else a.play();
  }, []);

  useEffect(() => {
    const onVis = () => hold("hidden", document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [hold]);

  // A finished message (restored, error) leaves on its own.
  const phase = toast?.phase;
  const nudge = toast?.nudge;
  useEffect(() => {
    if (phase !== "restored" && phase !== "error") return;
    const t = setTimeout(() => setToast(null), phase === "error" ? 4000 : 2400);
    return () => clearTimeout(t);
  }, [phase, nudge]);

  // Cmd/Ctrl+Z from anywhere, except text fields that have their own undo.
  useEffect(() => {
    if (!undoShortcut || !batch.length) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== "z" || e.shiftKey || e.altKey || !(apple ? e.metaKey : e.ctrlKey)) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return;
      e.preventDefault();
      undo(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [undoShortcut, batch.length, apple, undo]);

  // Focus hand-off after a removal or an undo from the toast.
  useEffect(() => {
    const pf = pendingFocus.current;
    if (!pf) return;
    pendingFocus.current = null;
    if (pf.key === null) {
      undoRef.current?.focus();
      return;
    }
    const li = listRef.current?.querySelector<HTMLElement>(`[data-su-undo-key="${CSS.escape(pf.key)}"]`);
    const controls = li ? [...li.querySelectorAll<HTMLElement>(FOCUSABLE)] : [];
    (controls[pf.control] ?? controls[0])?.focus({ preventScroll: false });
  });

  const liveCount = items.reduce((n, it) => n + (removed.has(getKey(it)) ? 0 : 1), 0);
  const shownToast = toast ?? lastToast;

  const toastEl =
    exit.mounted && shownToast ? (
      <div
        ref={groupRef}
        role="group"
        aria-label="Undo"
        aria-describedby={liveId}
        data-state={exit.closing ? "closed" : "open"}
        onPointerEnter={(e) => pauseOnHover && e.pointerType === "mouse" && hold("hover", true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && hold("hover", false)}
        onFocus={() => pauseOnHover && hold("focus", true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && hold("focus", false)}
        onKeyDown={(e: KeyboardEvent) => {
          if (e.key === "Escape" && latest.current.batch.length) {
            e.preventDefault();
            hold("focus", false);
            commit();
          }
        }}
        className={cn(
          "z-40 mx-auto w-[calc(100%-24px)] max-w-[372px] animate-[su-undo-toast-in_var(--su-dur-glide)_var(--su-ease-glide)_backwards] motion-reduce:animate-[su-undo-toast-fade_var(--su-dur-fast)_linear_backwards]",
          "data-[state=closed]:animate-[su-undo-toast-out_160ms_var(--su-ease-out)_forwards]",
          toastPlacement === "viewport" ? "fixed inset-x-0 bottom-4" : "absolute inset-x-0 bottom-3",
        )}
      >
        <div
          key={shownToast.nudge}
          className="flex min-h-12 items-center gap-2.5 rounded-xl bg-popover py-2 ps-3 pe-2 text-[13px] text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)] animate-[su-undo-toast-nudge_var(--su-dur-slow)_var(--su-ease-out)] motion-reduce:animate-none"
        >
          {/* Ring and seconds while pending; a check when restored; an alert after a failure. */}
          <span aria-hidden="true" className={cn("relative grid size-6 flex-none place-items-center", shownToast.phase === "restored" ? STATE_TEXT.finished : shownToast.phase === "error" ? "text-destructive" : "text-muted-foreground")}>
            {shownToast.phase === "pending" ? (
              <>
                <svg viewBox="0 0 24 24" className="absolute inset-0 size-6 -rotate-90">
                  <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2" />
                  <circle ref={ringRef} cx="12" cy="12" r="10" fill="none" stroke="var(--su-accent, var(--primary))" strokeWidth="2" strokeLinecap="round" pathLength={1} strokeDasharray="1" />
                </svg>
                <Odometer value={seconds} className="text-[10.5px] font-semibold text-foreground" ms={280} />
              </>
            ) : shownToast.phase === "restoring" ? (
              <Spinner label="" className="size-4" />
            ) : shownToast.phase === "restored" ? (
              <span className="animate-[su-undo-toast-check_var(--su-dur-slow)_var(--su-ease-out)_backwards] motion-reduce:animate-none">
                <CheckIcon />
              </span>
            ) : (
              <AlertIcon />
            )}
          </span>
          <p className="min-w-0 flex-1 truncate">
            <span key={shownToast.text.replace(/\d+/g, "#")} className="inline-block animate-[su-undo-toast-swap_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none">
              {shownToast.phase === "restoring" ? "Restoring…" : <ToastText text={shownToast.text} />}
            </span>
          </p>
          {(shownToast.phase === "pending" || shownToast.phase === "restoring") && (
            <button
              ref={undoRef}
              type="button"
              onClick={() => undo(true)}
              disabled={shownToast.phase === "restoring"}
              aria-keyshortcuts={undoShortcut ? (apple ? "Meta+Z" : "Control+Z") : undefined}
              className={cn(
                "inline-flex h-8 flex-none items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-[color:var(--su-accent,var(--primary))] transition-colors duration-(--su-dur-fast) hover:bg-muted disabled:opacity-60 motion-reduce:transition-none",
                focusRing,
              )}
            >
              Undo
              {undoShortcut && fine && (
                <kbd aria-hidden="true" className="rounded-[5px] bg-muted px-1 font-sans text-[11px] leading-[18px] font-medium text-muted-foreground">
                  {apple ? "⌘Z" : "Ctrl Z"}
                </kbd>
              )}
            </button>
          )}
        </div>
      </div>
    ) : null;

  return (
    <div className={cn("relative w-full min-w-0", className)} style={style}>
      <MotionStyle />
      <ul ref={listRef} aria-label={label} tabIndex={-1} className="flex flex-col outline-none">
        {/* eslint-disable-next-line react-hooks/refs -- ctx.remove reads the latest state from a ref, but only when a row calls it from an event handler */}
        {items.map((item) => {
          const key = getKey(item);
          const isGone = removed.has(key);
          const back = restored.get(key);
          return (
            <li
              key={key}
              data-su-undo-key={key}
              aria-hidden={isGone || undefined}
              inert={isGone || undefined}
              className={cn(
                "grid transition-[grid-template-rows] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                isGone ? "grid-rows-[0fr]" : "grid-rows-[1fr]",
              )}
              style={!isGone && back ? { transitionDelay: `${back.order * 35}ms` } : undefined}
            >
              <div className="relative min-h-0 overflow-hidden">
                <div
                  className={cn(
                    "relative transition-[opacity,transform] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                    isGone ? "translate-x-7 scale-[.98] opacity-0" : "translate-x-0 opacity-100",
                  )}
                  style={!isGone && back ? { transitionDelay: `${back.order * 35 + 60}ms` } : undefined}
                >
                  {back && !isGone && (
                    <span key={back.n} aria-hidden="true" className="pointer-events-none absolute inset-0 animate-[su-undo-toast-glow_900ms_var(--su-ease-out)_both] rounded-[10px] bg-[color:var(--su-accent,var(--primary))] opacity-0 motion-reduce:hidden" style={{ animationDelay: `${back.order * 35 + 60}ms` }} />
                  )}
                  {renderItem(item, { remove: (kind) => remove(key, kind), removed: isGone, restoredAt: back?.n ?? 0 })}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {liveCount === 0 && empty !== undefined && <div className="animate-[su-undo-toast-swap_var(--su-dur-slow)_var(--su-ease-out)_backwards] motion-reduce:animate-none">{empty}</div>}
      {toastEl}
      <div id={liveId} role="status" aria-live="polite" className="sr-only">
        <span key={live.n}>{live.text}</span>
      </div>
    </div>
  );
}

/** The toast sentence with its leading count rolling. */
function ToastText({ text }: { text: string }) {
  const m = /^(\d+)(.*)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      <Odometer value={Number(m[1])} />
      {m[2]}
    </>
  );
}

export interface UndoToastRowProps {
  title: ReactNode;
  leading?: ReactNode;
  description?: ReactNode;
  /** A time or similar at the trailing edge; it hides while the actions are showing, in the same cell. */
  meta?: ReactNode;
  /** The row's buttons (UndoToastRowAction). They appear while the row is pointed at or holds focus, and never hide on touch screens. */
  actions?: ReactNode;
  /** Single-key shortcuts while the row itself is focused: { e: archive, Backspace: remove }. */
  shortcuts?: Record<string, () => void>;
  /** Accessible name of the row. */
  label?: string;
  /** Title in medium weight. */
  unread?: boolean;
  className?: string;
}

/** A ready-made row: leading media, two truncated lines, and metadata that gives way to actions without reflowing. */
export function UndoToastRow({ title, leading, description, meta, actions, shortcuts, label, unread, className }: UndoToastRowProps) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey) return;
    const fn = shortcuts?.[e.key] ?? shortcuts?.[e.key.toLowerCase()];
    if (!fn) return;
    e.preventDefault();
    fn();
  };
  return (
    <div
      data-su-undo-row=""
      tabIndex={0}
      aria-label={label}
      onKeyDown={onKey}
      className={cn("group/row relative flex min-w-0 items-center gap-3 rounded-[10px] px-3 py-2.5 outline-none hover:bg-muted/60 focus-visible:bg-muted/60", focusRing, "focus-visible:-outline-offset-2", className)}
    >
      {leading && <span className="flex-none">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[13.5px]", unread ? "font-semibold" : "font-medium")}>{title}</span>
        {description && <span className="line-clamp-2 text-[12.5px] text-muted-foreground sm:line-clamp-1">{description}</span>}
      </span>
      {(meta || actions) && (
        <span className="grid flex-none items-center justify-items-end">
          {meta && (
            <span className="col-start-1 row-start-1 text-[12px] text-muted-foreground tabular-nums transition-opacity duration-(--su-dur-fast) group-focus-within/row:opacity-0 group-hover/row:opacity-0 motion-reduce:transition-none [@media(hover:none)]:opacity-0">
              {meta}
            </span>
          )}
          {actions && (
            <span className="col-start-1 row-start-1 flex gap-0.5 opacity-0 transition-opacity duration-(--su-dur-fast) group-focus-within/row:opacity-100 group-hover/row:opacity-100 motion-reduce:transition-none [@media(hover:none)]:opacity-100">
              {actions}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

/** Circular glyph button for one row action; its label is both the accessible name and the tooltip. Clicks stop at the button. */
export function UndoToastRowAction({ label, icon, onClick }: { label: string; icon: ReactNode; onClick: () => void }) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        aria-label={label}
        onClick={(e: MouseEvent) => {
          e.stopPropagation();
          onClick();
        }}
        className={cn("grid size-8 place-items-center rounded-full text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-background hover:text-foreground motion-reduce:transition-none [&_svg]:size-4", focusRing)}
      >
        {icon}
      </button>
    </Tooltip>
  );
}

export default UndoToast;
