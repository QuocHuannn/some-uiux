"use client";
/** @registry name="phone-input" type="ui" title="Phone input" description="A phone number field with a searchable country list (flag, name, calling code), formatting per country as you type, the trunk 0 or 1 dropped, and a pasted or typed +44… number that picks its country. The value is E.164. No phone library, no image assets." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/phone-input.tsx @9e4685e.
 *
 * PhoneInput: a country button and a tel field in one frame. The field shows the national number in the country's
 * pattern ("(415) 555-0132", "912 345 678"); the caret stays after the same digit while separators come and go, and
 * Backspace steps over them. A leading trunk prefix ("0912…", "1 415…") is shown while typing and left out of the
 * value. Typing or pasting "+" or "00" switches to an international number: the country follows the calling code,
 * and the field goes back to the national form when you leave it. The value is E.164 ("+84912345678"), "" when empty.
 * Country names come from Intl.DisplayNames; flags are regional-indicator emoji (some systems draw them as letters).
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent, type Ref } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { SURFACE } from "../field-class";
import { GlideHighlight, MenuCheck, useGlide } from "../menu";
import { FLOAT_FADE, FLOAT_SURFACE, useFloating } from "../use-floating";
import { MAIN_FOR_DIAL, PHONE_COUNTRIES, type PhoneCountry } from "./countries";

export { PHONE_COUNTRIES, type PhoneCountry } from "./countries";

/* ── Pure helpers (exported for tests) ── */

/** The regional-indicator emoji for an ISO code ("VN" → 🇻🇳). */
export function flagOf(code: string): string {
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** National digits in a pattern ("#" = digit). Digits past the pattern are kept at the end; no pattern groups in threes. */
export function formatNational(digits: string, pattern?: string): string {
  if (!digits) return "";
  if (!pattern) return digits.replace(/(\d{3})(?=\d{2})/g, "$1 ");
  let out = "";
  let i = 0;
  for (const ch of pattern) {
    if (i >= digits.length) break;
    out += ch === "#" ? digits[i++] : ch;
  }
  return out + digits.slice(i);
}

/** The pattern for a national number: the one for its leading digit if the country has one, else the main pattern. */
export const patternFor = (country: PhoneCountry, national: string) => (national && country.byPrefix?.[national[0]!]) || country.pattern;

/** How many digits a pattern holds. */
export const patternLength = (pattern?: string) => (pattern ? [...pattern].filter((c) => c === "#").length : 0);

/** The region a string of international digits (no "+") starts with: the longest calling code wins; a code shared by several keeps `current`, else the main region. */
export function detectCountry(digits: string, countries: PhoneCountry[], current?: PhoneCountry): PhoneCountry | null {
  let best: PhoneCountry[] = [];
  for (const c of countries) {
    if (!digits.startsWith(c.dial)) continue;
    if (!best.length || c.dial.length > best[0]!.dial.length) best = [c];
    else if (c.dial.length === best[0]!.dial.length) best.push(c);
  }
  if (!best.length) return null;
  if (current && best.some((c) => c.code === current.code)) return current;
  return best.find((c) => c.code === MAIN_FOR_DIAL[c.dial]) ?? best[0]!;
}

/** "+84912345678" → its region and national digits, or null. */
export function parsePhone(value: string, countries: PhoneCountry[], current?: PhoneCountry): { country: PhoneCountry; national: string } | null {
  const digits = value.replace(/\D/g, "");
  if (!value.trim().startsWith("+") || !digits) return null;
  const country = detectCountry(digits, countries, current);
  return country ? { country, national: digits.slice(country.dial.length) } : null;
}

/** Whether the national number has as many digits as its pattern (7 to 12 without one). A formatting check, not proof the number exists. */
export function isCompleteNumber(national: string, country: PhoneCountry): boolean {
  const need = patternLength(patternFor(country, national));
  return need ? national.length >= need : national.length >= 7 && national.length <= 12;
}

const CURRENT = -2;
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/đ/g, "d");
const MAX_E164 = 15;

/* ── Styles ── */

const frame = cn(
  "relative flex w-full min-w-0 items-center",
  SURFACE,
  "focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
  "has-[input[aria-invalid=true]]:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
  "has-[input[aria-invalid=true]]:focus-within:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
  "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50",
);
// Same heights, radius and type as Input (28 / 32 / 36px, taller on touch).
const SIZE = {
  sm: { frame: "h-7 rounded-[8px] text-[12.5px] pointer-coarse:h-9", button: "rounded-l-[8px] pl-2 pr-1.5 gap-1", input: "px-2" },
  md: { frame: "h-8 rounded-[9px] text-[13.5px] pointer-coarse:h-10", button: "rounded-l-[9px] pl-2.5 pr-2 gap-1.5", input: "px-2.5" },
  lg: { frame: "h-9 rounded-[10px] text-sm pointer-coarse:h-11", button: "rounded-l-[10px] pl-3 pr-2 gap-1.5", input: "px-3" },
};

const Chevron = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5 flex-none text-muted-foreground">
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </svg>
);
const SearchGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className="size-3.5 flex-none text-muted-foreground">
    <circle cx="7" cy="7" r="4.5" />
    <path d="M10.5 10.5 13.5 13.5" />
  </svg>
);

/* ── PhoneInput ── */

export interface PhoneValueInfo {
  /** ISO code of the region the number belongs to. */
  country: string;
  /** The national digits, without the trunk prefix. */
  national: string;
  /** The number has as many digits as its country's pattern. */
  complete: boolean;
}

export interface PhoneInputProps {
  /** E.164, e.g. "+14155550132"; "" when empty. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, info: PhoneValueInfo) => void;
  /** ISO code of the selected region. Default: from the value, else "US". */
  country?: string;
  defaultCountry?: string;
  onCountryChange?: (country: string) => void;
  /** Limit the list to these ISO codes. */
  countries?: string[];
  /** Listed first under "Suggested". */
  preferredCountries?: string[];
  /** Flag emoji in the button and the list. Default true; false shows the ISO code. */
  flags?: boolean;
  /** Locale for the country names. Default "en". */
  locale?: string;
  /** Default: the country's pattern filled with sample digits. */
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  /** id of the tel field, for a <label for> (and Field). */
  id?: string;
  /** Submits the E.164 value through a hidden input. */
  name?: string;
  autoComplete?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
  ref?: Ref<HTMLInputElement>;
}

interface Row {
  c: PhoneCountry;
  name: string;
}

export function PhoneInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  country: countryProp,
  defaultCountry,
  onCountryChange,
  countries,
  preferredCountries,
  flags = true,
  locale = "en",
  placeholder,
  size = "md",
  disabled = false,
  readOnly = false,
  invalid,
  id,
  name,
  autoComplete = "tel-national",
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ref,
}: PhoneInputProps) {
  const list = useMemo(() => {
    const only = countries?.map((c) => c.toUpperCase());
    const l = only ? PHONE_COUNTRIES.filter((c) => only.includes(c.code)) : PHONE_COUNTRIES;
    return l.length ? l : PHONE_COUNTRIES;
  }, [countries]);
  const regionNames = useMemo(() => {
    try {
      return new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      return null;
    }
  }, [locale]);
  const names = useMemo(() => new Map(list.map((c) => [c.code, regionNames?.of(c.code) ?? c.code])), [list, regionNames]);
  const nameOf = (c: PhoneCountry) => names.get(c.code) ?? c.code;
  const byCode = (code: string | undefined) => (code ? list.find((c) => c.code === code.toUpperCase()) : undefined);

  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [ownCountry, setOwnCountry] = useState(() => parsePhone(value, list, byCode(countryProp ?? defaultCountry))?.country.code ?? (countryProp ?? defaultCountry ?? "US").toUpperCase());
  const country = byCode(countryProp ?? ownCountry) ?? byCode("US") ?? list[0]!;

  /** National digits; `trunk` while the trunk prefix typed is still shown; `intl` holds the digits after "+" while typing one. */
  const [national, setNational] = useState(() => parsePhone(value, list, country)?.national ?? "");
  const [trunk, setTrunk] = useState(false);
  const [intl, setIntl] = useState<string | null>(null);
  const e164 = (c: PhoneCountry, n: string) => (n ? `+${c.dial}${n}` : "");
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (value !== e164(country, national)) {
      const p = parsePhone(value, list, country);
      setNational(p?.national ?? "");
      setTrunk(false);
      setIntl(null);
      if (p && p.country.code !== country.code && countryProp === undefined) setOwnCountry(p.country.code);
    }
  }

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  /** Highlighted row; CURRENT means "the selected country's row", set when the list opens. */
  const [activeRaw, setActive] = useState(-1);
  const [announce, setAnnounce] = useState("");
  const base = useId();
  const inputId = id ?? `${base}-tel`;
  const listId = `${base}-list`;
  const optId = (i: number) => `${base}-opt-${i}`;
  const input = useRef<HTMLInputElement | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const listEl = useRef<HTMLDivElement>(null);
  /** Digits (and "+") left of the caret to restore after the text is reformatted. */
  const caret = useRef<number | null>(null);
  const { triggerRef, floatingRef, style, portalHost, ready, closing } = useFloating<HTMLDivElement, HTMLDivElement>({ open, side: "auto", align: "start", offset: 6, matchWidth: true });

  /* What the field shows. */
  const shown = intl !== null ? `+${intl.length > country.dial.length && intl.startsWith(country.dial) ? `${country.dial} ${formatNational(intl.slice(country.dial.length), patternFor(country, intl.slice(country.dial.length)))}` : intl}` : `${trunk && country.trunk ? `${country.trunk}${country.trunk.startsWith("0") ? "" : " "}` : ""}${formatNational(national, patternFor(country, national))}`;

  useLayoutEffect(() => {
    const el = input.current;
    const want = caret.current;
    if (!el || want === null || document.activeElement !== el) return;
    caret.current = null;
    let pos = 0;
    for (let count = 0; pos < shown.length && count < want; pos++) if (/[\d+]/.test(shown[pos]!)) count++;
    el.setSelectionRange(pos, pos);
  });

  const emit = (c: PhoneCountry, n: string) => {
    const v = e164(c, n);
    if (valueProp === undefined) setOwn(v);
    setSeen(v);
    if (v !== value) onValueChange?.(v, { country: c.code, national: n, complete: isCompleteNumber(n, c) });
  };

  const changeCountry = (c: PhoneCountry, spoken: boolean) => {
    if (c.code === country.code) return;
    if (countryProp === undefined) setOwnCountry(c.code);
    onCountryChange?.(c.code);
    if (spoken) setAnnounce(`Country set to ${nameOf(c)}, +${c.dial}`);
  };

  /** Read the field's text: international when it starts with "+" or "00", else national for the selected country. */
  const read = (raw: string, caretAt: number | null) => {
    let t = raw.trimStart();
    if (t.startsWith("00")) t = `+${t.slice(2)}`;
    if (caretAt !== null) caret.current = [...raw.slice(0, caretAt)].filter((ch) => /[\d+]/.test(ch)).length;
    if (t.startsWith("+")) {
      const digits = t.replace(/\D/g, "").slice(0, MAX_E164);
      const hit = detectCountry(digits, list, country);
      setIntl(digits);
      setTrunk(false);
      if (!hit) {
        setNational("");
        return emit(country, "");
      }
      const n = digits.slice(hit.dial.length);
      changeCountry(hit, true);
      setNational(n);
      return emit(hit, n);
    }
    setIntl(null);
    let digits = t.replace(/\D/g, "");
    const tr = country.trunk;
    const hasTrunk = !!tr && digits.startsWith(tr);
    if (hasTrunk) digits = digits.slice(tr.length);
    digits = digits.slice(0, MAX_E164 - country.dial.length);
    setTrunk(hasTrunk);
    setNational(digits);
    emit(country, digits);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if (e.key === "ArrowDown" && e.altKey) {
      e.preventDefault();
      return openList();
    }
    if (readOnly || (e.key !== "Backspace" && e.key !== "Delete")) return;
    const start = el.selectionStart ?? 0;
    if (start !== el.selectionEnd) return;
    const back = e.key === "Backspace";
    const text = el.value;
    // Next to a separator the browser would delete the separator and nothing would change: remove the digit beyond it.
    const near = back ? text[start - 1] : text[start];
    if (near === undefined || /[\d+]/.test(near)) return;
    let j = back ? start - 1 : start;
    while (j >= 0 && j < text.length && !/[\d+]/.test(text[j]!)) j += back ? -1 : 1;
    if (j < 0 || j >= text.length) return;
    e.preventDefault();
    read(text.slice(0, j) + text.slice(j + 1), back ? j : start);
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const text = e.clipboardData.getData("text").trim();
    if (!text) return;
    e.preventDefault();
    const el = e.currentTarget;
    const s = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? s;
    // A whole number pasted over everything (or into an empty field) replaces it, international or not.
    const whole = s === 0 && end === el.value.length;
    const next = whole ? text : el.value.slice(0, s) + text + el.value.slice(end);
    read(next, whole ? next.length : s + text.length);
  };

  /**
   * An international number this field cannot take: its calling code belongs to a region left out of `countries`, or
   * to no region at all. The text stays (so nothing typed is lost) and the field says why.
   */
  const intlProblem = (() => {
    if (intl === null || !intl || detectCountry(intl, list, country)) return null;
    const other = detectCountry(intl, PHONE_COUNTRIES);
    if (other) return `+${other.dial} (${regionNames?.of(other.code) ?? other.code}) is not one of the countries here`;
    return intl.length >= 4 ? `+${intl.slice(0, 4)} is not a country code` : null;
  })();

  const onBlur = () => {
    // A number that could not be placed keeps its international text, flagged, instead of vanishing.
    if (!intlProblem) setIntl(null);
    setTrunk(false);
  };

  /* ── Country list ── */

  const rows = useMemo(() => {
    const all: Row[] = list.map((c) => ({ c, name: names.get(c.code) ?? c.code })).sort((a, b) => a.name.localeCompare(b.name, locale));
    const q = fold(query.trim());
    if (q) {
      const dial = q.replace(/^\+/, "");
      return {
        groups: [
          {
            label: undefined as string | undefined,
            rows: all.filter((r) => fold(r.name).includes(q) || r.c.code.toLowerCase() === q || (/^\d+$/.test(dial) && r.c.dial.startsWith(dial))),
          },
        ],
      };
    }
    const pref = (preferredCountries ?? []).map((p) => all.find((r) => r.c.code === p.toUpperCase())).filter((r): r is Row => !!r);
    if (!pref.length) return { groups: [{ label: undefined as string | undefined, rows: all }] };
    return {
      groups: [
        { label: "Suggested" as string | undefined, rows: pref },
        { label: "All countries" as string | undefined, rows: all.filter((r) => !pref.includes(r)) },
      ],
    };
  }, [list, names, query, preferredCountries, locale]);
  const flat = useMemo(() => rows.groups.flatMap((g) => g.rows), [rows]);

  const active = activeRaw === CURRENT ? Math.max(0, flat.findIndex((r) => r.c.code === country.code)) : Math.min(activeRaw, flat.length - 1);

  const openList = () => {
    if (disabled || readOnly) return;
    setQuery("");
    setActive(CURRENT);
    setOpen(true);
  };
  useEffect(() => {
    if (ready) search.current?.focus({ preventScroll: true });
  }, [ready]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (floatingRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, floatingRef, triggerRef]);
  const hi = useGlide(listEl, open && ready && active >= 0 ? optId(active) : null, flat);

  const choose = (i: number) => {
    const r = flat[i];
    if (!r) return;
    changeCountry(r.c, false);
    setIntl(null);
    setTrunk(false);
    const n = national.slice(0, MAX_E164 - r.c.dial.length);
    setNational(n);
    emit(r.c, n);
    setOpen(false);
    input.current?.focus();
  };

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const n = flat.length;
    const move = (i: number) => {
      e.preventDefault();
      if (n) setActive(Math.min(n - 1, Math.max(0, i)));
    };
    switch (e.key) {
      case "ArrowDown":
        return move(active + 1);
      case "ArrowUp":
        return move(active - 1);
      case "PageDown":
        return move(active + 8);
      case "PageUp":
        return move(active - 8);
      case "Enter":
        e.preventDefault();
        return choose(active);
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        return button.current?.focus();
      case "Tab":
        e.preventDefault();
        setOpen(false);
        return (e.shiftKey ? button.current : input.current)?.focus();
    }
  };

  const bad = invalid || ariaInvalid === true || ariaInvalid === "true" || !!intlProblem;
  const problemId = `${base}-problem`;
  const sample = placeholder ?? formatNational("1234567890123".slice(0, patternLength(country.pattern) || 10), country.pattern);
  const s = SIZE[size];
  const countryName = nameOf(country);
  let index = 0;

  return (
    <>
      <div ref={triggerRef} data-slot="phone-input" className={cn(frame, s.frame, className)}>
        <button
          ref={button}
          type="button"
          disabled={disabled}
          aria-label={`Country: ${countryName} +${country.dial}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-disabled={readOnly || undefined}
          onClick={() => (open ? setOpen(false) : openList())}
          onKeyDown={(e) => {
            if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault();
              openList();
            }
          }}
          className={cn(
            "relative flex h-full flex-none cursor-pointer items-center outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/70 focus-visible:bg-muted disabled:cursor-not-allowed aria-expanded:bg-muted aria-disabled:cursor-default aria-disabled:hover:bg-transparent",
            "after:absolute after:inset-y-1.5 after:right-0 after:w-px after:bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)]",
            s.button,
          )}
        >
          {flags ? (
            <span aria-hidden className="text-[1.05em] leading-none">
              {flagOf(country.code)}
            </span>
          ) : (
            <span aria-hidden className="text-[0.85em] font-medium text-muted-foreground">
              {country.code}
            </span>
          )}
          <span aria-hidden className="tabular-nums">
            +{country.dial}
          </span>
          {!readOnly && <Chevron />}
        </button>
        <input
          ref={(el) => {
            input.current = el;
            if (typeof ref === "function") ref(el);
            else if (ref) (ref as { current: HTMLInputElement | null }).current = el;
          }}
          id={inputId}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={[describedBy, intlProblem ? problemId : undefined].filter(Boolean).join(" ") || undefined}
          aria-invalid={bad || undefined}
          aria-required={ariaRequired === true || ariaRequired === "true" || undefined}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={sample}
          value={shown}
          onChange={(e) => read(e.target.value, e.target.selectionStart)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBlur={onBlur}
          className={cn("h-full w-full min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed", s.input)}
        />
        <span id={problemId} aria-live="polite" title={intlProblem ?? undefined} className={cn("min-w-0 max-w-[55%] flex-none truncate text-[12.5px] text-red-600 dark:text-red-400", intlProblem && "pr-2.5")}>
          {intlProblem ?? ""}
        </span>
        {name && <input type="hidden" name={name} value={value} />}
        <span aria-live="polite" className="sr-only">
          {announce}
        </span>
      </div>
      {portalHost &&
        createPortal(
          <div
            ref={floatingRef}
            role="dialog"
            aria-label="Choose a country"
            data-state={closing ? "closed" : "open"}
            style={style}
            className={cn("z-[60] flex min-w-[17rem] flex-col overflow-hidden", FLOAT_SURFACE, FLOAT_FADE)}
          >
            <div className="flex flex-none items-center gap-2 border-b px-3">
              <SearchGlyph />
              <input
                ref={search}
                role="combobox"
                aria-label="Search countries"
                aria-expanded
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={ready && active >= 0 ? optId(active) : undefined}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(e.target.value.trim() ? 0 : CURRENT);
                }}
                onKeyDown={onSearchKey}
                placeholder="Country or code"
                autoComplete="off"
                spellCheck={false}
                className="h-9 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-[13px]"
              />
            </div>
            <div
              ref={listEl}
              id={listId}
              role="listbox"
              aria-label="Countries"
              onPointerLeave={() => setActive(-1)}
              className="relative max-h-64 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1"
            >
              <GlideHighlight hi={hi} />
              {flat.length === 0 && <div className="px-2.5 py-6 text-center text-[12.5px] text-muted-foreground">No country matches</div>}
              {rows.groups.map((g, gi) => {
                const headId = g.label ? `${base}-g-${gi}` : undefined;
                return (
                  <div key={g.label ?? "all"} role={g.label ? "group" : undefined} aria-labelledby={headId}>
                    {gi > 0 && <div aria-hidden className="mx-1.5 my-1 h-px bg-border" />}
                    {g.label && (
                      <div id={headId} className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-muted-foreground">
                        {g.label}
                      </div>
                    )}
                    {g.rows.map((r) => {
                      const i = index++;
                      const on = r.c.code === country.code;
                      return (
                        <div
                          key={r.c.code}
                          id={optId(i)}
                          role="option"
                          aria-selected={on}
                          onPointerMove={() => active !== i && setActive(i)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => choose(i)}
                          className="relative flex min-h-8 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 leading-5 select-none"
                        >
                          {flags ? (
                            <span aria-hidden className="w-5 flex-none text-center text-[15px] leading-none">
                              {flagOf(r.c.code)}
                            </span>
                          ) : (
                            <span aria-hidden className="w-6 flex-none text-[11.5px] font-medium text-muted-foreground">
                              {r.c.code}
                            </span>
                          )}
                          <span className="min-w-0 flex-1 truncate">{r.name}</span>
                          <span className="flex-none text-[12.5px] text-muted-foreground tabular-nums">+{r.c.dial}</span>
                          <span className={cn("flex-none", !on && "invisible")}>
                            <MenuCheck />
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <span aria-live="polite" className="sr-only">
              {query ? (flat.length === 1 ? "1 country" : `${flat.length} countries`) : ""}
            </span>
          </div>,
          portalHost,
        )}
    </>
  );
}

export default PhoneInput;
