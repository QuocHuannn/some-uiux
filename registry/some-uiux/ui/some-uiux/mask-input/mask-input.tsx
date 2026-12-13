"use client";
/** @registry name="mask-input" type="ui" title="Mask input" description="A text field that formats as you type: phone, date, time, card number with a Luhn check, expiry, postal code, MAC address, currency or your own pattern. The rest of the pattern shows as a ghost, the caret never jumps, Backspace steps over separators." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/mask-input.tsx @8385bba.
 *
 * MaskInput: a native input whose text is rebuilt from the characters you typed (the raw value) on every change. Pattern
 * tokens are `#` a digit, `A` a letter, `*` a letter or digit and `H` a hex digit; anything else is a separator that
 * appears once a character follows it. The caret stays after the same typed character, so editing in the middle works,
 * and Backspace or Delete next to a separator removes the character beyond it. While focused, the rest of the pattern
 * shows in muted ink after the text ("12/0M/YYYY"). `currency` formats a number with the locale's symbol and grouping.
 * A complete value runs `validate` (card numbers use the Luhn check); after the field is left, a partial or failing value
 * is marked invalid.
 */

import { useId, useLayoutEffect, useMemo, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { fieldClass } from "../field-class";

/* ── Patterns ── */

export interface MaskPattern {
  /** `#` digit, `A` letter, `*` letter or digit, `H` hex digit; any other character is a separator. */
  pattern: string;
  /** What the empty slots show while typing, same length as `pattern`, e.g. "MM/DD/YYYY". Default: `_` per slot. */
  template?: string;
  /** Upper-case letters as they are typed. */
  upper?: boolean;
  /** Checks a complete value (raw characters, no separators). */
  validate?: (raw: string) => boolean;
}

export type MaskPreset = "phone" | "date" | "time" | "creditCard" | "cardExpiry" | "zipCode" | "macAddress" | "licensePlate";

const TOKEN: Record<string, RegExp> = { "#": /\d/, A: /[a-z]/i, "*": /[a-z0-9]/i, H: /[0-9a-f]/i };

/** Luhn checksum, used for card numbers. */
export function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return digits.length > 0 && sum % 10 === 0;
}

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const MASK_PRESETS: Record<MaskPreset, MaskPattern> = {
  phone: { pattern: "(###) ###-####" },
  date: {
    pattern: "##/##/####",
    template: "MM/DD/YYYY",
    validate: (raw) => {
      const m = Number(raw.slice(0, 2));
      const d = Number(raw.slice(2, 4));
      const y = Number(raw.slice(4));
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      return m >= 1 && m <= 12 && d >= 1 && d <= (m === 2 && !leap ? 28 : (DAYS[m - 1] ?? 31)) && y >= 1900 && y <= 2199;
    },
  },
  time: { pattern: "##:##", template: "HH:MM", validate: (raw) => Number(raw.slice(0, 2)) <= 23 && Number(raw.slice(2)) <= 59 },
  creditCard: { pattern: "#### #### #### ####", validate: luhn },
  cardExpiry: {
    pattern: "##/##",
    template: "MM/YY",
    validate: (raw) => {
      const m = Number(raw.slice(0, 2));
      if (m < 1 || m > 12) return false;
      const now = new Date();
      const y = 2000 + Number(raw.slice(2));
      return y > now.getFullYear() || (y === now.getFullYear() && m >= now.getMonth() + 1);
    },
  },
  zipCode: { pattern: "#####" },
  macAddress: { pattern: "HH:HH:HH:HH:HH:HH", upper: true },
  licensePlate: { pattern: "***-***", upper: true },
};

/** The slot tokens of a pattern, in order. */
const slotsOf = (pattern: string) => [...pattern].filter((c) => c in TOKEN);

/**
 * Fits typed characters to a pattern's slots, in order: a character that does not fit the next slot is dropped, and
 * nothing goes past the last slot. Returns the raw value (no separators).
 */
export function fitRaw(chars: string, pattern: string, upper = false): string {
  const slots = slotsOf(pattern);
  let out = "";
  for (const c of chars) {
    const slot = slots[out.length];
    if (!slot) break;
    if (TOKEN[slot]!.test(c)) out += upper ? c.toUpperCase() : c;
  }
  return out;
}

/** The raw value written into the pattern: separators appear only once a character follows them. */
export function formatMask(raw: string, pattern: string): string {
  let out = "";
  let i = 0;
  for (const p of pattern) {
    if (i >= raw.length) break;
    if (p in TOKEN) out += raw[i++];
    else out += p;
  }
  return out;
}

/* ── Currency ── */

interface CurrencyParts {
  prefix: string;
  suffix: string;
  group: string;
  decimal: string;
  digits: number;
}

function currencyParts(locale: string, currency: string): CurrencyParts {
  const fmt = new Intl.NumberFormat(locale, { style: "currency", currency });
  const parts = fmt.formatToParts(1234.5);
  const first = parts.findIndex((p) => p.type === "integer");
  let last = -1;
  parts.forEach((p, i) => {
    if (p.type === "integer" || p.type === "fraction" || p.type === "decimal" || p.type === "group") last = i;
  });
  return {
    prefix: parts.slice(0, first).map((p) => p.value).join(""),
    suffix: parts.slice(last + 1).map((p) => p.value).join(""),
    group: parts.find((p) => p.type === "group")?.value ?? ",",
    decimal: parts.find((p) => p.type === "decimal")?.value ?? ".",
    digits: fmt.resolvedOptions().maximumFractionDigits ?? 2,
  };
}

/** Raw currency text: digits and at most one ".", with no more decimals than the currency has. Leading zeros go. */
export function fitCurrency(chars: string, decimal: string, digits: number): string {
  let int = "";
  let frac: string | null = null;
  for (const c of chars) {
    if (/\d/.test(c)) {
      if (frac === null) int += c;
      else if (frac.length < digits) frac += c;
    } else if ((c === decimal || c === ".") && frac === null && digits > 0) frac = "";
  }
  int = int.replace(/^0+(?=\d)/, "");
  if (frac !== null && int === "") int = "0";
  return frac === null ? int : `${int}.${frac}`;
}

export function formatCurrency(raw: string, c: CurrencyParts): string {
  if (raw === "") return "";
  const [int = "", frac] = raw.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, c.group);
  return `${c.prefix}${grouped}${frac === undefined ? "" : c.decimal + frac}${c.suffix}`;
}

/* ── Component ── */

export type MaskInputSize = "sm" | "md" | "lg";

const SIZE: Record<MaskInputSize, { box: string; pad: string; icon: string; iconPad: string }> = {
  sm: { box: "h-7 rounded-[8px] text-[12.5px] pointer-coarse:h-9", pad: "px-2.5", icon: "left-2.5 [&_svg]:size-3.5", iconPad: "pl-7.5" },
  md: { box: "h-8 rounded-[9px] text-[13.5px] pointer-coarse:h-10", pad: "px-3", icon: "left-3 [&_svg]:size-4", iconPad: "pl-9" },
  lg: { box: "h-9 rounded-[10px] text-sm pointer-coarse:h-11", pad: "px-3.5", icon: "left-3.5 [&_svg]:size-[17px]", iconPad: "pl-10" },
};

export interface MaskInputState {
  /** Typed characters without separators ("5551234567"; currency: "1234.5"). */
  raw: string;
  /** Every slot is filled (currency: any number). */
  complete: boolean;
  /** Complete and accepted by `validate`. */
  valid: boolean;
}

export interface MaskInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "value" | "defaultValue" | "onChange" | "pattern"> {
  /** A preset, "currency", or your own pattern. */
  mask: MaskPreset | "currency" | MaskPattern;
  /** The formatted text. Controlled. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, state: MaskInputState) => void;
  /** Currency code for mask="currency". Default "USD". */
  currency?: string;
  /** Locale for the currency symbol and separators. Default "en-US" (the same on the server and in the browser). */
  locale?: string;
  /** Marks the field invalid yourself. By default it is marked after you leave a partial or failing value. */
  invalid?: boolean;
  size?: MaskInputSize;
  /** Icon inside the field, on the left. */
  icon?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/** A field that formats as you type, with the rest of the pattern as a ghost and a caret that stays put. */
export function MaskInput({
  mask,
  value: valueProp,
  defaultValue,
  onValueChange,
  currency = "USD",
  locale = "en-US",
  invalid,
  size = "md",
  icon,
  placeholder,
  className,
  ref,
  "aria-describedby": describedBy,
  onBlur,
  onFocus,
  onKeyDown,
  ...rest
}: MaskInputProps) {
  const money = mask === "currency";
  const spec: MaskPattern | null = money ? null : typeof mask === "string" ? MASK_PRESETS[mask] : mask;
  const cur = useMemo(() => (money ? currencyParts(locale, currency) : null), [money, locale, currency]);

  const fit = (chars: string) => (cur ? fitCurrency(chars, cur.decimal, cur.digits) : fitRaw(chars, spec!.pattern, spec!.upper));
  const format = (raw: string) => (cur ? formatCurrency(raw, cur) : formatMask(raw, spec!.pattern));
  /** A character the mask keeps (as opposed to a separator it draws). */
  const used = spec ? Object.entries(TOKEN).filter(([k]) => spec.pattern.includes(k)).map(([, t]) => t) : [];
  const keeps = (c: string) => (cur ? /\d/.test(c) || c === cur.decimal : used.some((t) => t.test(c)));
  const raw = (text: string) => fit([...text].filter(keeps).join(""));

  const [own, setOwn] = useState(() => format(raw(defaultValue ?? "")));
  const value = valueProp ?? own;
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const inner = useRef<HTMLInputElement | null>(null);
  const caret = useRef<number | null>(null);
  const formatId = useId();

  const slots = spec ? slotsOf(spec.pattern).length : 0;
  const stateOf = (r: string): MaskInputState => {
    const complete = cur ? r !== "" && r !== "." : r.length === slots;
    return { raw: r, complete, valid: complete && (spec?.validate ? spec.validate(r) : true) };
  };
  const state = stateOf(raw(value));
  const bad = invalid ?? (touched && value !== "" && !state.valid);

  /** Index in `text` just after its `n`-th kept character (or after leading separators when n is 0). */
  const caretAfter = (text: string, n: number) => {
    if (n === 0) {
      if (cur) return cur.prefix.length;
      let i = 0;
      while (i < text.length && !keeps(text[i]!)) i++;
      return i;
    }
    let seen = 0;
    for (let i = 0; i < text.length; i++) if (keeps(text[i]!) && ++seen === n) return i + 1;
    return cur ? text.length - cur.suffix.length : text.length;
  };

  const commit = (nextRaw: string, kept: number) => {
    const text = format(nextRaw);
    caret.current = caretAfter(text, Math.min(kept, [...text].filter(keeps).length));
    if (valueProp === undefined) setOwn(text);
    if (text !== value) onValueChange?.(text, stateOf(nextRaw));
    else if (inner.current) inner.current.setSelectionRange(caret.current, caret.current);
  };

  useLayoutEffect(() => {
    const el = inner.current;
    if (caret.current === null || !el || document.activeElement !== el) return;
    el.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  const keyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const el = e.currentTarget;
    const at = el.selectionStart ?? 0;
    if (at !== el.selectionEnd || (e.key !== "Backspace" && e.key !== "Delete")) return;
    const text = el.value;
    // Next to a separator: remove the kept character beyond it instead of the separator (which would just come back).
    if (e.key === "Backspace" && at > 0 && !keeps(text[at - 1]!)) {
      let i = at - 1;
      while (i >= 0 && !keeps(text[i]!)) i--;
      e.preventDefault();
      if (i < 0) return;
      const before = [...text.slice(0, i)].filter(keeps).join("");
      commit(fit(before + [...text.slice(i + 1)].filter(keeps).join("")), [...before].length);
    } else if (e.key === "Delete" && at < text.length && !keeps(text[at]!)) {
      let i = at;
      while (i < text.length && !keeps(text[i]!)) i++;
      e.preventDefault();
      if (i >= text.length) return;
      const before = [...text.slice(0, at)].filter(keeps).join("");
      commit(fit(before + [...text.slice(i + 1)].filter(keeps).join("")), [...before].length);
    }
  };

  // The ghost: what is typed (invisible, for spacing), then the rest of the template.
  const template = spec ? (spec.template ?? [...spec.pattern].map((c) => (c in TOKEN ? "_" : c)).join("")) : "";
  const ghost = spec && focused && value.length < template.length ? template.slice(value.length) : "";
  const s = SIZE[size];

  return (
    <span data-slot="mask-input" className={cn("relative block w-full min-w-0", rest.disabled && "cursor-not-allowed", className)}>
      {icon && (
        <span aria-hidden="true" className={cn("pointer-events-none absolute top-1/2 z-[1] grid -translate-y-1/2 place-items-center text-muted-foreground", s.icon, rest.disabled && "opacity-50")}>
          {icon}
        </span>
      )}
      <input
        ref={(el) => {
          inner.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        type="text"
        inputMode={cur ? "decimal" : slotsOf(spec!.pattern).every((t) => t === "#") ? "numeric" : "text"}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={bad || undefined}
        placeholder={placeholder ?? (cur ? formatCurrency("0", cur) : template)}
        {...rest}
        aria-describedby={[describedBy, spec && formatId].filter(Boolean).join(" ") || undefined}
        value={value}
        onChange={(e) => {
          const el = e.target;
          const at = el.selectionStart ?? el.value.length;
          const kept = [...el.value.slice(0, at)].filter(keeps).length;
          commit(raw(el.value), kept);
        }}
        onKeyDown={keyDown}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          setTouched(true);
          onBlur?.(e);
        }}
        className={cn(fieldClass, "tabular-nums", s.box, s.pad, icon && s.iconPad)}
      />
      {ghost && (
        <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre tabular-nums", s.box, s.pad, icon && s.iconPad, "h-full")}>
          <span className="invisible">{value}</span>
          <span className="text-muted-foreground">{ghost}</span>
        </span>
      )}
      {spec && (
        <span id={formatId} className="sr-only">
          {`Format ${template}`}
        </span>
      )}
    </span>
  );
}
