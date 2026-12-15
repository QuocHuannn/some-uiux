// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/shortcut-recorder/shortcut-recorder.tsx via https://uiarc.dev/r/shortcut-recorder.json (fetched 2026-12-15).
// Pure parts of Shortcut Recorder: read a keydown into a shortcut string in the format Keyboard Shortcuts uses
// ("mod+shift+k"), compare shortcuts however they were written, and find conflicts. No React. Exported for tests.

import { parseShortcut, type Combo } from "../keyboard-shortcuts/keyboard-shortcuts-utils";

export interface KeyEventLike {
  key: string;
  code: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

export interface ShortcutBinding {
  /** Any spelling Keyboard Shortcuts reads: "mod+k", "cmd+shift+p", "ctrl+alt+delete". */
  shortcut: string;
  /** What it does, e.g. "Command menu". */
  label: string;
}

/** Combinations browsers and systems keep for themselves. Recording one asks first. */
export const RESERVED_SHORTCUTS: ShortcutBinding[] = [
  { shortcut: "mod+w", label: "Close tab" },
  { shortcut: "mod+t", label: "New tab" },
  { shortcut: "mod+n", label: "New window" },
  { shortcut: "mod+q", label: "Quit" },
  { shortcut: "mod+l", label: "Address bar" },
  { shortcut: "mod+r", label: "Reload" },
  { shortcut: "mod+shift+t", label: "Reopen tab" },
  { shortcut: "mod+c", label: "Copy" },
  { shortcut: "mod+v", label: "Paste" },
  { shortcut: "mod+x", label: "Cut" },
  { shortcut: "mod+z", label: "Undo" },
  { shortcut: "mod+a", label: "Select all" },
];

const MODIFIER_KEYS: Record<string, true> = { Meta: true, OS: true, Control: true, Alt: true, AltGraph: true, Shift: true };

/** Physical keys that are named, in the names Keyboard Shortcuts reads. */
const NAMED: Record<string, string> = {
  Space: "space",
  Enter: "enter",
  NumpadEnter: "enter",
  Escape: "escape",
  Backspace: "backspace",
  Delete: "delete",
  Tab: "tab",
  ArrowUp: "arrowup",
  ArrowDown: "arrowdown",
  ArrowLeft: "arrowleft",
  ArrowRight: "arrowright",
  Home: "home",
  End: "end",
  PageUp: "pageup",
  PageDown: "pagedown",
};

/** The US-layout character of a punctuation key, for when the typed character cannot be trusted (⌥ on a Mac). */
const PUNCT: Record<string, string> = { Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Minus: "-", Equal: "=", Backquote: "`" };

export const isModifierKey = (key: string) => !!MODIFIER_KEYS[key];

/**
 * A keydown as a shortcut string ("mod+shift+k"), or null while only modifiers are down or for keys that never make a
 * shortcut (Caps Lock, dead keys, an IME composing). `mod` is ⌘ on a Mac and Ctrl elsewhere.
 *
 * Letters and digits are read from the physical key, so ⌥K records as alt+k (not "˚") and a Cyrillic layout records
 * the Latin letter on that key. A symbol typed with Shift ("?", "!") is kept as the symbol without shift, the way
 * Keyboard Shortcuts matches symbols, so the recorded shortcut fires with `useShortcuts` on any layout.
 */
export function shortcutFromEvent(e: KeyEventLike, mac: boolean): string | null {
  if (isModifierKey(e.key) || e.key === "CapsLock" || e.key === "Fn" || e.key === "Dead" || e.key === "Process" || e.key === "Unidentified") return null;
  let key: string | null = null;
  let shift = e.shiftKey;
  if (/^Key[A-Z]$/.test(e.code)) key = e.code.slice(3).toLowerCase();
  else if (NAMED[e.code]) key = NAMED[e.code] ?? null;
  else if (/^F\d{1,2}$/.test(e.key)) key = e.key.toLowerCase();
  else {
    const printable = e.key.length === 1 && /^[\x21-\x7e]$/.test(e.key);
    const digit = /^(Digit|Numpad)(\d)$/.exec(e.code)?.[2];
    if (printable && !/[a-z0-9]/i.test(e.key) && !(mac && e.altKey) && e.key !== "+") {
      // A symbol: its Shift belongs to the layout, so keep the character and drop Shift.
      key = e.key;
      shift = false;
    } else if (digit !== undefined) key = digit;
    else if (PUNCT[e.code]) key = PUNCT[e.code] ?? null;
    else if (e.key === "+") {
      key = "plus";
      shift = false;
    } else if (printable) key = e.key.toLowerCase();
  }
  if (!key) return null;
  // Read the flags one by one: a native KeyboardEvent keeps them as prototype getters, which a spread would drop.
  return [...heldModifiers({ metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: shift }, mac), key].join("+");
}

/** The modifiers held in an event, as shortcut parts in the recorder's order. */
export function heldModifiers(e: Pick<KeyEventLike, "metaKey" | "ctrlKey" | "altKey" | "shiftKey">, mac: boolean): string[] {
  const mods: string[] = [];
  if (mac ? e.metaKey : e.ctrlKey) mods.push("mod");
  if (mac && e.ctrlKey) mods.push("ctrl");
  if (!mac && e.metaKey) mods.push("meta");
  if (e.altKey) mods.push("alt");
  if (e.shiftKey) mods.push("shift");
  return mods;
}

function comboKey(c: Combo, mac: boolean) {
  const meta = c.meta || (c.mod && mac);
  const ctrl = c.ctrl || (c.mod && !mac);
  return `${meta ? "M" : ""}${ctrl ? "C" : ""}${c.alt ? "A" : ""}${c.shift ? "S" : ""}+${c.key}`;
}

/** One spelling per combination on this platform: "cmd+k" and "mod+k" are the same on a Mac, "ctrl+k" and "mod+k" elsewhere. */
export function canonicalShortcut(shortcut: string, mac: boolean) {
  return parseShortcut(shortcut)
    .map((c) => comboKey(c, mac))
    .join(" ");
}

export const sameShortcut = (a: string, b: string, mac: boolean) => canonicalShortcut(a, mac) === canonicalShortcut(b, mac);

/** True when `shortcut` holds ⌘/Ctrl, ⌥/Alt or ⌃ (or is a function key), so it cannot fire while someone types. */
export function hasStrongModifier(shortcut: string) {
  return parseShortcut(shortcut).every((c) => c.mod || c.ctrl || c.meta || c.alt || /^f\d{1,2}$/.test(c.key));
}

/**
 * The binding a new shortcut collides with: one of `bindings` first, then (with `reserved`) a browser or system
 * combination. Null when it is free, or when it is the current value.
 */
export function findConflict(shortcut: string, { current, bindings, reserved, mac }: { current?: string | null; bindings: ShortcutBinding[]; reserved: boolean; mac: boolean }): { binding: ShortcutBinding; reserved: boolean } | null {
  if (current && sameShortcut(current, shortcut, mac)) return null;
  const taken = bindings.find((b) => sameShortcut(b.shortcut, shortcut, mac));
  if (taken) return { binding: taken, reserved: false };
  const kept = reserved ? RESERVED_SHORTCUTS.find((b) => sameShortcut(b.shortcut, shortcut, mac)) : undefined;
  return kept ? { binding: kept, reserved: true } : null;
}
