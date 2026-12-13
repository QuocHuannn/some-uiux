/** Pure parts of Keyboard Shortcuts: parse a shortcut, match a key event, label it for Mac or PC, filter groups. No React. */

/** One key press of a shortcut: a key and the modifiers held with it. */
export interface Combo {
  /** event.key, lower case (" " for Space). */
  key: string;
  /** ⌘ on Mac, Ctrl elsewhere. */
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  /** null: the key is a symbol whose Shift depends on the keyboard layout ("?", "/"), so Shift is not checked. */
  shift: boolean | null;
}

export interface ShortcutItem {
  /** "?", "mod+k", "shift+d", "g i" (G, then I). */
  keys: string;
  description: string;
}

export interface ShortcutGroup {
  title: string;
  shortcuts: ShortcutItem[];
}

const ALIAS: Record<string, string> = {
  esc: "escape",
  return: "enter",
  space: " ",
  spacebar: " ",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  del: "delete",
  plus: "+",
  pgup: "pageup",
  pgdn: "pagedown",
};

/**
 * Parse a shortcut. Steps are separated by spaces ("g i": G, then I), keys within a step by "+" ("mod+shift+z").
 * Modifiers: mod (⌘ on Mac, Ctrl elsewhere), ctrl, meta (also cmd), alt (also option), shift. Write Space as "space"
 * and + as "plus".
 */
export function parseShortcut(keys: string): Combo[] {
  return keys
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((step) => {
      const parts = step.toLowerCase().split("+");
      const raw = parts.pop() ?? "";
      const key = ALIAS[raw] ?? raw;
      const has = (...names: string[]) => names.some((n) => parts.includes(n));
      const symbol = key.length === 1 && !/[a-z0-9 ]/.test(key);
      return {
        key,
        mod: has("mod"),
        ctrl: has("ctrl", "control"),
        meta: has("meta", "cmd", "command"),
        alt: has("alt", "option", "opt"),
        shift: has("shift") ? true : symbol ? null : false,
      };
    });
}

export interface KeyLike {
  key: string;
  code?: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/**
 * Whether a keydown is this combo. The modifiers must be exactly the ones asked for: a held modifier the combo does not
 * name means no match. A letter or digit also matches by its physical key when the layout types a non-Latin character
 * there (Cyrillic, Greek) or Option turns it into a symbol on a Mac.
 */
export function matchesCombo(e: KeyLike, c: Combo, mac: boolean): boolean {
  const wantMeta = c.meta || (c.mod && mac);
  const wantCtrl = c.ctrl || (c.mod && !mac);
  if (e.metaKey !== wantMeta || e.ctrlKey !== wantCtrl || e.altKey !== c.alt) return false;
  if (c.shift !== null && e.shiftKey !== c.shift) return false;
  if (e.key.toLowerCase() === c.key) return true;
  // Only when the typed character is not plain ASCII: on AZERTY the A key must not answer to "q".
  if (e.code && !/^[\x20-\x7e]$/.test(e.key)) {
    if (/^[a-z]$/.test(c.key)) return e.code === `Key${c.key.toUpperCase()}`;
    if (/^[0-9]$/.test(c.key)) return e.code === `Digit${c.key}`;
  }
  return false;
}

/** Input types that take text. A focused checkbox or button does not, so shortcuts still work there. */
const NON_TEXT: Record<string, true> = { checkbox: true, radio: true, button: true, submit: true, reset: true, range: true, color: true, file: true, image: true };

/**
 * Whether keys pressed on this element are typing: a text input, textarea, select, contenteditable, an ARIA textbox,
 * searchbox, combobox or spinbutton, or anything inside an element with `data-shortcuts-ignore`.
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== "function") return false;
  const el = target as HTMLElement;
  if (el.closest("[data-shortcuts-ignore]")) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") return !NON_TEXT[(el as HTMLInputElement).type];
  if (el.isContentEditable) return true;
  const role = el.getAttribute("role");
  return role === "textbox" || role === "searchbox" || role === "combobox" || role === "spinbutton";
}

const NAMES: Record<string, [label: string, spoken: string]> = {
  escape: ["Esc", "Escape"],
  enter: ["Enter", "Enter"],
  " ": ["Space", "Space"],
  tab: ["Tab", "Tab"],
  backspace: ["⌫", "Backspace"],
  delete: ["Del", "Delete"],
  arrowup: ["↑", "Up arrow"],
  arrowdown: ["↓", "Down arrow"],
  arrowleft: ["←", "Left arrow"],
  arrowright: ["→", "Right arrow"],
  pageup: ["PgUp", "Page up"],
  pagedown: ["PgDn", "Page down"],
  home: ["Home", "Home"],
  end: ["End", "End"],
  "/": ["/", "slash"],
  "?": ["?", "question mark"],
  ".": [".", "period"],
  ",": [",", "comma"],
  "+": ["+", "plus"],
  "-": ["-", "minus"],
};

/** Labels and spoken names of one combo's keys, modifiers first in the platform's order. */
function comboParts(c: Combo, mac: boolean): [label: string, spoken: string][] {
  const out: [string, string][] = [];
  if (mac) {
    if (c.ctrl) out.push(["⌃", "Control"]);
    if (c.alt) out.push(["⌥", "Option"]);
    if (c.shift) out.push(["⇧", "Shift"]);
    if (c.mod || c.meta) out.push(["⌘", "Command"]);
  } else {
    if (c.mod || c.ctrl) out.push(["Ctrl", "Control"]);
    if (c.meta) out.push(["Win", "Windows"]);
    if (c.alt) out.push(["Alt", "Alt"]);
    if (c.shift) out.push(["Shift", "Shift"]);
  }
  // Letters, digits and F-keys read as themselves, upper case.
  out.push(NAMES[c.key] ?? [c.key.toUpperCase(), c.key.toUpperCase()]);
  return out;
}

/** Key labels per step: "mod+k" → [["⌘", "K"]] on a Mac, [["Ctrl", "K"]] elsewhere; "g i" → [["G"], ["I"]]. */
export function shortcutLabels(keys: string, mac: boolean): string[][] {
  return parseShortcut(keys).map((c) => comboParts(c, mac).map((p) => p[0]));
}

/** What a screen reader should hear: "Command K", "G then I", "question mark". */
export function spokenShortcut(keys: string, mac: boolean): string {
  return parseShortcut(keys)
    .map((c) => comboParts(c, mac).map((p) => p[1]).join(" "))
    .join(" then ");
}

/**
 * Groups with only the shortcuts that match every word of `query` in their description, group title, key labels or
 * spoken key names. Empty groups are dropped; an empty query keeps everything.
 */
export function filterGroups(groups: ShortcutGroup[], query: string, mac: boolean): ShortcutGroup[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return groups;
  return groups
    .map((g) => ({
      ...g,
      shortcuts: g.shortcuts.filter((s) => {
        // The short names people type for Mac keys ("cmd", "opt") match too.
        const short = mac ? parseShortcut(s.keys).map((c) => `${c.mod || c.meta ? "cmd " : ""}${c.alt ? "opt alt " : ""}${c.ctrl ? "ctrl" : ""}`).join(" ") : "";
        const hay = `${s.description} ${g.title} ${shortcutLabels(s.keys, mac).flat().join(" ")} ${spokenShortcut(s.keys, mac)} ${short}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      }),
    }))
    .filter((g) => g.shortcuts.length > 0);
}
