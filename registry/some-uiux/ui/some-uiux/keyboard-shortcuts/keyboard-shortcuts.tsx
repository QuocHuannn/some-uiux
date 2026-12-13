"use client";
/** @registry name="keyboard-shortcuts" type="ui" title="Keyboard Shortcuts" description="A shortcuts sheet opened with ? that lists grouped shortcuts with a filter, plus a hook for single keys, ⌘/Ctrl combos and G-then-key chords that never fires while you type." */
// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/components/data-grid/data-grid-keyboard-shortcuts.tsx @8385bba.

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Dialog } from "../dialog";
import { Input } from "../input";
import { Kbd } from "../kbd";
import { filterGroups, isTypingTarget, matchesCombo, parseShortcut, shortcutLabels, spokenShortcut, type Combo, type ShortcutGroup } from "./keyboard-shortcuts-utils";

export { filterGroups, isTypingTarget, matchesCombo, parseShortcut, shortcutLabels, spokenShortcut, type Combo, type KeyLike, type ShortcutGroup, type ShortcutItem } from "./keyboard-shortcuts-utils";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const noSubscribe = () => () => {};

/** Whether this is a Mac (or iPhone, iPad): false on the server and in the first render, so hydration matches. */
export function useIsMac(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent),
    () => false,
  );
}

/** Keys that only modify: pressing one alone must not cancel a chord that is waiting. */
const MODIFIER: Record<string, true> = { Shift: true, Control: true, Alt: true, Meta: true, CapsLock: true, AltGraph: true, Fn: true, OS: true };

export interface Shortcut {
  /** "?", "mod+k" (⌘K on Mac, Ctrl+K elsewhere), "shift+d", "g i" (G, then I within the chord timeout). */
  keys: string;
  handler?: (event: KeyboardEvent) => void;
  /** Shown in the sheet (with `groupsFromShortcuts`) and in the chord hint. */
  description?: string;
  /** Sheet group title, with `groupsFromShortcuts`. */
  group?: string;
  /** false: listed but not active. Default true. */
  enabled?: boolean;
  /** Fire again while the key is held. Default false. */
  repeat?: boolean;
  /**
   * Also fire while focus is in a text field. Only honoured for combos with ⌘/Ctrl, Alt or Meta (⌘Enter to send);
   * a plain key or Shift combo never fires in a field. Never during IME composition.
   */
  inFields?: boolean;
}

export interface UseShortcutsOptions {
  /** Default true. */
  enabled?: boolean;
  /** How long a chord waits for its next key, in ms. Default 1000. */
  chordTimeout?: number;
  /** Listen inside this element only. Default: the whole document, paused while a modal dialog is open. */
  scope?: RefObject<HTMLElement | null>;
}

/** A chord waiting for its next key: what was typed so far, and the keys that would finish it. */
export interface PendingChord {
  typed: string;
  next: { keys: string; description?: string }[];
}

type Parsed = { s: Shortcut; seq: Combo[] };

/**
 * Keyboard shortcuts: single keys, modifier combos and chords. Ignores keys typed in text fields, selects,
 * contenteditable and inside `data-shortcuts-ignore`, keys pressed during IME composition, keys another handler already
 * handled (defaultPrevented), and combos with a modifier the shortcut did not ask for. Returns the chord that is waiting
 * for its next key, for a hint.
 */
export function useShortcuts(shortcuts: Shortcut[], { enabled = true, chordTimeout = 1000, scope }: UseShortcutsOptions = {}): { pending: PendingChord | null } {
  const live = useRef(shortcuts);
  const [pending, setPending] = useState<PendingChord | null>(null);
  useIsoLayoutEffect(() => {
    live.current = shortcuts;
  });

  useEffect(() => {
    if (!enabled) return;
    const mac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
    const host: HTMLElement | Document = scope?.current ?? document;
    const cache = new Map<string, Combo[]>();
    const parse = (keys: string) => {
      let seq = cache.get(keys);
      if (!seq) cache.set(keys, (seq = parseShortcut(keys)));
      return seq;
    };
    let depth = 0;
    let waiting: Parsed[] = [];
    let timer = 0;

    const reset = () => {
      depth = 0;
      waiting = [];
      window.clearTimeout(timer);
      setPending(null);
    };
    /** Hold the chords that `hits` still match after `depth` keys, and show the hint. */
    const wait = (hits: Parsed[]) => {
      waiting = hits;
      window.clearTimeout(timer);
      timer = window.setTimeout(reset, chordTimeout);
      const steps = (s: Shortcut) => s.keys.trim().split(/\s+/);
      setPending({
        typed: steps(hits[0]!.s).slice(0, depth).join(" "),
        next: hits.map(({ s }) => ({ keys: steps(s).slice(depth).join(" "), description: s.description })),
      });
    };

    const onKey = (ev: Event) => {
      const e = ev as KeyboardEvent;
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || MODIFIER[e.key]) return;
      // A modal dialog owns the keyboard: page shortcuts wait until it closes.
      const modal = document.querySelector("dialog:modal");
      if (modal && !(host instanceof HTMLElement && modal.contains(host))) return reset();
      const typing = isTypingTarget(e.composedPath()[0] ?? e.target);

      if (waiting.length) {
        if (e.key === "Escape") {
          e.preventDefault();
          return reset();
        }
        const hits = typing ? [] : waiting.filter((p) => matchesCombo(e, p.seq[depth]!, mac));
        const done = hits.find((p) => p.seq.length === depth + 1);
        if (done) {
          e.preventDefault();
          reset();
          done.s.handler?.(e);
          return;
        }
        if (hits.length) {
          e.preventDefault();
          depth += 1;
          wait(hits);
          return;
        }
        // Not part of the chord: drop it and treat this key as a fresh press.
        reset();
      }

      const all: Parsed[] = [];
      for (const s of live.current) if (s.enabled !== false && s.keys.trim()) all.push({ s, seq: parse(s.keys) });
      const hits = all.filter(({ s, seq }) => {
        const first = seq[0]!;
        if (!matchesCombo(e, first, mac)) return false;
        if (typing && !(s.inFields && (first.mod || first.ctrl || first.meta || first.alt))) return false;
        return !e.repeat || (s.repeat === true && seq.length === 1);
      });
      if (!hits.length) return;
      // A chord that starts with this key wins over a single key: wait for the next one.
      const chords = hits.filter((p) => p.seq.length > 1);
      if (chords.length) {
        e.preventDefault();
        depth = 1;
        wait(chords);
        return;
      }
      e.preventDefault();
      hits[0]!.s.handler?.(e);
    };

    host.addEventListener("keydown", onKey);
    window.addEventListener("blur", reset);
    return () => {
      host.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", reset);
      window.clearTimeout(timer);
      setPending(null);
    };
  }, [enabled, chordTimeout, scope]);

  return { pending };
}

/** Sheet groups from the shortcuts you register: those with a description, grouped by `group` in first-seen order. */
export function groupsFromShortcuts(shortcuts: Shortcut[], fallbackGroup = "General"): ShortcutGroup[] {
  const groups: ShortcutGroup[] = [];
  for (const s of shortcuts) {
    if (!s.description) continue;
    const title = s.group ?? fallbackGroup;
    let g = groups.find((x) => x.title === title);
    if (!g) groups.push((g = { title, shortcuts: [] }));
    g.shortcuts.push({ keys: s.keys, description: s.description });
  }
  return groups;
}

/** A shortcut as keys: ⌘ K on a Mac, Ctrl K elsewhere, "G then I" for a chord. Read out in words. */
export function ShortcutKeys({ keys, size = "md", className }: { keys: string; size?: "sm" | "md"; className?: string }) {
  const mac = useIsMac();
  const steps = shortcutLabels(keys, mac);
  return (
    <span className={cn("inline-flex flex-none items-center gap-1 whitespace-nowrap", className)}>
      <span className="sr-only">{spokenShortcut(keys, mac)}</span>
      {steps.map((labels, i) => (
        <span key={i} aria-hidden="true" className="inline-flex items-center gap-1">
          {i > 0 && <span className="px-0.5 text-[11.5px] text-muted-foreground">then</span>}
          {labels.map((l, j) => (
            <Kbd key={j} size={size}>
              {l}
            </Kbd>
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * The chord hint: while a chord waits for its next key, shows what was typed and the keys that would finish it. Always
 * mounted as a polite live region; place it where the app keeps transient hints (for example fixed at the bottom).
 */
export function ShortcutHint({ pending, className }: { pending: PendingChord | null; className?: string }) {
  // Keep the last chord on screen while the hint fades out.
  const [shown, setShown] = useState<PendingChord | null>(pending);
  if (pending && pending !== shown) setShown(pending);
  const view = pending ?? shown;
  return (
    <div role="status" aria-live="polite" className={cn("pointer-events-none", className)}>
      <div
        aria-hidden={!pending}
        className={cn(
          "inline-flex max-w-full items-center gap-2 rounded-[10px] border border-border bg-popover px-2.5 py-1.5 text-[12.5px] text-popover-foreground shadow-[0_8px_24px_-12px_rgb(0_0_0/0.3)]",
          // visibility flips at the end of the fade-out, so the hint fades instead of vanishing.
          "transition-[opacity,translate,visibility] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          pending ? "translate-y-0 opacity-100" : "invisible translate-y-1 opacity-0",
        )}
      >
        {view && (
          <>
            <ShortcutKeys keys={view.typed} size="sm" />
            <span className="text-muted-foreground">then</span>
            <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              {view.next.map((n) => (
                <span key={n.keys} className="inline-flex items-center gap-1.5">
                  <ShortcutKeys keys={n.keys} size="sm" />
                  {n.description && <span className="truncate">{n.description}</span>}
                </span>
              ))}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

const SearchGlyph = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <circle cx="7" cy="7" r="4.25" />
    <path d="M10.5 10.5l3 3" />
  </svg>
);

const subscribePointer = (cb: () => void) => {
  const mq = window.matchMedia("(pointer: fine)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export interface KeyboardShortcutsProps {
  groups: ShortcutGroup[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The key that opens the sheet anywhere on the page (never while typing). false: only `open` opens it. Default "?". */
  hotkey?: string | false;
  title?: ReactNode;
  description?: ReactNode;
  /** A field that narrows the list as you type. Default true. */
  filter?: boolean;
  className?: string;
}

/**
 * The shortcuts sheet: a dialog (a bottom sheet on phones) listing grouped shortcuts with a filter field. `hotkey`
 * (default ?) opens it from anywhere except a text field; Escape closes it and focus goes back to what opened it.
 */
export function KeyboardShortcuts({ groups, open: openProp, defaultOpen = false, onOpenChange, hotkey = "?", title = "Keyboard shortcuts", description, filter = true, className }: KeyboardShortcutsProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const mac = useIsMac();
  const fine = useSyncExternalStore(subscribePointer, () => window.matchMedia("(pointer: fine)").matches, () => true);
  const [query, setQuery] = useState("");
  const listId = useId();
  const opener = useRef<HTMLElement | null>(null);

  useShortcuts(hotkey ? [{ keys: hotkey, handler: () => setOpen(true) }] : [], { enabled: !!hotkey && !open });

  // Runs before the dialog's showModal moves focus: remember the opener, start with an empty filter.
  useIsoLayoutEffect(() => {
    if (!open) return;
    const a = document.activeElement;
    opener.current = a instanceof HTMLElement && a !== document.body ? a : null;
    setQuery("");
  }, [open]);
  // After the dialog closes, focus goes back to what opened it.
  useEffect(() => {
    if (open) return;
    const o = opener.current;
    opener.current = null;
    if (o?.isConnected) o.focus({ preventScroll: true });
  }, [open]);

  const shown = useMemo(() => filterGroups(groups, query, mac), [groups, query, mac]);
  const count = shown.reduce((n, g) => n + g.shortcuts.length, 0);

  return (
    <Dialog open={open} onOpenChange={setOpen} title={title} description={description} sheet size="md" className={cn("text-start", className)} bodyClassName="flex min-h-0 flex-col">
      {filter && (
        <div className="px-5 pt-1 pb-3">
          <Input
            icon={<SearchGlyph />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter shortcuts"
            aria-label="Filter shortcuts"
            aria-controls={listId}
            autoComplete="off"
            spellCheck={false}
            data-autofocus={fine || undefined}
          />
        </div>
      )}
      <div
        id={listId}
        role="region"
        aria-label="Shortcuts"
        tabIndex={0}
        className={cn(
          // relative: the screen-reader text inside is absolutely placed and must scroll with the list, not stretch the dialog.
          "relative max-h-[min(56dvh,26rem)] overflow-y-auto overscroll-contain px-5 pt-3 pb-5 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
          filter && "border-t border-border",
        )}
      >
        {shown.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-muted-foreground [overflow-wrap:anywhere]">No shortcuts match “{query.trim()}”.</p>
        ) : (
          shown.map((g) => (
            <section key={g.title} aria-label={g.title} className="mt-5 first:mt-0">
              <h3 className="mb-1 text-[12px] font-medium text-muted-foreground">{g.title}</h3>
              <dl className="m-0">
                {g.shortcuts.map((s) => (
                  <div key={`${s.keys}\u0000${s.description}`} className="flex min-h-9 items-center justify-between gap-4 border-b border-border/70 py-1.5 last:border-b-0">
                    <dt className="min-w-0 text-[13px] text-foreground [overflow-wrap:anywhere]">{s.description}</dt>
                    <dd className="m-0 flex-none">
                      <ShortcutKeys keys={s.keys} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))
        )}
      </div>
      {filter && (
        <p role="status" aria-live="polite" className="sr-only">
          {query.trim() ? `${count} ${count === 1 ? "shortcut" : "shortcuts"}` : ""}
        </p>
      )}
    </Dialog>
  );
}
