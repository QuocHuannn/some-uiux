/** @registry part-of="keycap-keyboard" */
/* Board layouts for KeycapKeyboard (no React). A cap is matched to physical keys by KeyboardEvent.code, so every
   keyboard layout lights the cap in the same place; the character typed comes from the key event itself. */

export type CapKind = "char" | "enter" | "backspace" | "space" | "caps" | "tab" | "shift" | "mod" | "gap";

export interface CapDef {
  /** KeyboardEvent.code it answers to ("KeyA", "Digit1", "ShiftLeft"), or "" for a gap. */
  code: string;
  kind: CapKind;
  /** Width in caps. Default 1. */
  w: number;
  /** Characters a click types: plain and with Shift. */
  chars?: [string, string];
  /** Accessible name. */
  name: string;
  /** Short legend for a modifier ("ctrl", "alt", "cmd"). */
  legend?: string;
}

/** A row token in `keys`: one character, or a named key. */
export type KeyToken = string;

const PUNCT: Record<string, { code: string; shifted: string; name: string }> = {
  "`": { code: "Backquote", shifted: "~", name: "Backquote" },
  "-": { code: "Minus", shifted: "_", name: "Minus" },
  "=": { code: "Equal", shifted: "+", name: "Equals" },
  "[": { code: "BracketLeft", shifted: "{", name: "Left bracket" },
  "]": { code: "BracketRight", shifted: "}", name: "Right bracket" },
  "\\": { code: "Backslash", shifted: "|", name: "Backslash" },
  ";": { code: "Semicolon", shifted: ":", name: "Semicolon" },
  "'": { code: "Quote", shifted: '"', name: "Quote" },
  ",": { code: "Comma", shifted: "<", name: "Comma" },
  ".": { code: "Period", shifted: ">", name: "Period" },
  "/": { code: "Slash", shifted: "?", name: "Slash" },
};
const DIGIT_SHIFT = ")!@#$%^&*(";

/** One cap from a row token. Width suffix: "space:6", "shift:2.25". "gap:0.5" leaves room. */
export function capFor(token: KeyToken): CapDef {
  const [raw = "", width] = token.length > 1 && token.includes(":") ? token.split(":") : [token];
  const w = width ? Number(width) || 1 : 1;
  const named = raw.toLowerCase();
  if (raw.length > 1 || raw === "") {
    switch (named) {
      case "gap":
        return { code: "", kind: "gap", w, name: "" };
      case "space":
        return { code: "Space", kind: "space", w: width ? w : 5, name: "Space" };
      case "backspace":
        return { code: "Backspace", kind: "backspace", w: width ? w : 1.5, name: "Backspace" };
      case "enter":
        return { code: "Enter", kind: "enter", w: width ? w : 1.5, name: "Enter" };
      case "shift":
      case "shiftleft":
        return { code: "ShiftLeft", kind: "shift", w: width ? w : 1.5, name: "Shift" };
      case "shiftright":
        return { code: "ShiftRight", kind: "shift", w: width ? w : 1.5, name: "Shift" };
      case "tab":
        return { code: "Tab", kind: "tab", w: width ? w : 1.5, name: "Tab" };
      case "caps":
        return { code: "CapsLock", kind: "caps", w: width ? w : 1.75, name: "Caps Lock" };
      case "ctrl":
      case "ctrlright":
        return { code: named === "ctrl" ? "ControlLeft" : "ControlRight", kind: "mod", w, name: "Control", legend: "ctrl" };
      case "alt":
      case "altright":
        return { code: named === "alt" ? "AltLeft" : "AltRight", kind: "mod", w, name: "Alt", legend: "alt" };
      case "meta":
      case "metaright":
        return { code: named === "meta" ? "MetaLeft" : "MetaRight", kind: "mod", w, name: "Command", legend: "cmd" };
      default:
        return { code: `Char:${raw}`, kind: "char", w, chars: [raw, raw], name: raw };
    }
  }
  const c = raw;
  if (/[a-z]/i.test(c)) return { code: `Key${c.toUpperCase()}`, kind: "char", w, chars: [c.toLowerCase(), c.toUpperCase()], name: c.toUpperCase() };
  if (/\d/.test(c)) return { code: `Digit${c}`, kind: "char", w, chars: [c, DIGIT_SHIFT[Number(c)] ?? c], name: c };
  const p = PUNCT[c];
  if (p) return { code: p.code, kind: "char", w, chars: [c, p.shifted], name: p.name };
  return { code: `Char:${c}`, kind: "char", w, chars: [c, c], name: c };
}

const row = (s: string) => s.split(" ");

/** A full board in fifteen units a row: numbers, punctuation and modifiers. */
export const FULL: KeyToken[][] = [
  row("` 1 2 3 4 5 6 7 8 9 0 - = backspace:2"),
  row("tab:1.5 q w e r t y u i o p [ ] \\:1.5"),
  row("caps:1.75 a s d f g h j k l ; ' enter:2.25"),
  row("shift:2.25 z x c v b n m , . / shiftright:2.75"),
  row("ctrl:1.25 alt:1.25 meta:1.25 space:7.5 metaright:1.25 altright:1.25 ctrlright:1.25"),
];

/** Letters only, ten units a row, for narrow boards. */
export const LETTERS: KeyToken[][] = [
  row("q w e r t y u i o p"),
  row("gap:0.5 a s d f g h j k l gap:0.5"),
  row("shift:1.5 z x c v b n m backspace:1.5"),
  row(", space:6 . enter:2"),
];

/** Widest row of a board, in caps. */
export const rowUnits = (rows: CapDef[][]) => Math.max(1, ...rows.map((r) => r.reduce((sum, c) => sum + c.w, 0)));

/** Names for keys a screen reader would read badly as a bare character. */
export const charName = (c: string) => (c === " " ? "space" : c === "\n" ? "new line" : c);
