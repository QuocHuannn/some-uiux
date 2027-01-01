"use client";
/** @registry name="money-input" type="ui" title="Money Input" description="A large currency amount field: digits group as you type without moving the caret, missing cents wait as faint ghosts, long amounts scale to fit, quick-add chips and arrow keys roll the digits, and a currency menu converts the amount. The value is in minor units." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/money-input/money-input.tsx via https://uiarc.dev/r/money-input.json (fetched 2026-12-15).

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, OdometerLeave, SPRING, SwapText, createSpring, odometerFrames, odometerPlan, prefersReducedMotion, type OdometerSlot, type SpringHandle } from "@/lib/some-uiux/motion";
import { SURFACE } from "../field-class";
import { FLOAT_FADE, FLOAT_SURFACE, useFloating } from "../use-floating";
import {
  convertDraft,
  currencyInfo,
  displayOf,
  fromMinor,
  ghostOf,
  localeSymbols,
  parsePasted,
  positionAfter,
  sanitize,
  settleDraft,
  significantBefore,
  toMinor,
  type CurrencyInfo,
} from "./money-input-utils";

export { convertDraft, currencyInfo, displayOf, fromMinor, ghostOf, localeSymbols, parsePasted, positionAfter, sanitize, settleDraft, toMinor, type CurrencyInfo } from "./money-input-utils";

export interface MoneyInputDetails {
  currency: string;
  /** The amount in major units: 12.5 for $12.50. */
  major: number | null;
  /** The amount as currency text: "$12.50". */
  formatted: string;
}

export interface MoneyInputProps {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  /** Amount in minor units (cents for USD, yen for JPY). null is empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: MoneyInputDetails) => void;
  /** ISO 4217 code, e.g. "USD". */
  currency?: string;
  defaultCurrency?: string;
  onCurrencyChange?: (currency: string) => void;
  /** Codes in the currency menu. One code hides the menu. */
  currencies?: string[];
  /** Lowest amount in minor units, checked when the field is left. */
  min?: number;
  /** Highest amount in minor units. Typing past it is refused with a nudge. */
  max?: number;
  /** Quick-add chips in major units. An empty array hides them. */
  quickAdd?: number[];
  /** Arrow keys move by this many minor units. Default one major unit; Shift ten times as far. */
  step?: number;
  /** Formatting locale. Fixed by default, so server and client print the same digits. */
  locale?: string;
  description?: string;
  /** Replaces the built-in range message. */
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  /** Adds a hidden input carrying the amount in minor units. */
  name?: string;
  id?: string;
  className?: string;
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void;
  ref?: Ref<HTMLInputElement>;
}

type Source = "type" | "chip" | "key" | "external";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-3.5 text-muted-foreground transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", open && "rotate-180")}>
    <path d="m4.5 6 3.5 3.5 3.5-3.5" />
  </svg>
);
const Check = () => (
  <svg {...S} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

/** One place of the amount: the digits on the way stacked in a column that slides, clipped to one line. */
function Wheel({ slot, turn, ghost }: { slot: OdometerSlot; turn: number; ghost: boolean }) {
  const strip = useRef<HTMLSpanElement>(null);
  const n = slot.path.length;
  const shown = slot.dir === 1 ? slot.path : [...slot.path].reverse();
  const end = n > 1 && slot.dir === 1 ? `translateY(${(-(n - 1) / n) * 100}%)` : "translateY(0)";
  useLayoutEffect(() => {
    const el = strip.current;
    if (!el || n < 2 || prefersReducedMotion() || typeof el.animate !== "function") return;
    const a = el.animate(odometerFrames(n, slot.dir), { duration: 420, delay: slot.delay, easing: "linear", fill: "backwards" });
    a.finished?.catch(() => {});
    return () => a.cancel();
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps
  const tone = cn("transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", ghost && "text-muted-foreground/45");
  if (n < 2) return <span className={tone}>{slot.char}</span>;
  return (
    <span className={cn("relative inline-block overflow-hidden align-bottom", tone)}>
      <span className="invisible">{slot.char}</span>
      <span ref={strip} className="absolute inset-x-0 top-0 flex flex-col" style={{ transform: end }}>
        {shown.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </span>
    </span>
  );
}

/**
 * The painted amount. The input above it only draws the caret and selection, so settled, rolling and typed amounts
 * share one position. Typing cuts straight to the result (the caret is never behind); chips and keys roll the digits
 * that changed, one place after another from the right.
 */
function Glyphs({ text, ghostFrom, animate, dir }: { text: string; ghostFrom: number; animate: boolean; dir: 1 | -1 }) {
  const [last, setLast] = useState(() => ({ text, turn: 0, slots: odometerPlan(text, text, 1) }));
  let shown = last;
  if (last.text !== text) {
    shown = { text, turn: last.turn + 1, slots: animate ? odometerPlan(last.text, text, dir) : odometerPlan(text, text, dir) };
    setLast(shown);
  }
  let i = 0;
  return (
    <>
      {shown.slots.map((s) => {
        if (s.leave) return <OdometerLeave key={s.key} slot={s} turn={shown.turn} />;
        const ghost = i++ >= ghostFrom;
        return <Wheel key={s.key} slot={s} turn={shown.turn} ghost={ghost} />;
      })}
    </>
  );
}

/**
 * A currency amount field. Digits group as they are typed without moving the caret, the missing cents wait as faint
 * ghosts so the amount never changes width when it settles, long amounts scale down to fit instead of scrolling, and
 * quick-add chips and arrow keys roll the digits. The value comes out in minor units: $12.50 is 1250.
 */
export function MoneyInput({
  label,
  hideLabel = false,
  value,
  defaultValue = null,
  onValueChange,
  currency: currencyProp,
  defaultCurrency = "USD",
  onCurrencyChange,
  currencies = ["USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "INR"],
  min,
  max,
  quickAdd = [10, 50, 100],
  step: stepProp,
  locale = "en-US",
  description,
  error,
  disabled = false,
  readOnly = false,
  name,
  id,
  className,
  onBlur,
  ref,
}: MoneyInputProps) {
  const uid = useId();
  const inputId = id ?? `${uid}-amount`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const rangeId = `${inputId}-range`;
  const canEdit = !disabled && !readOnly;

  const [innerCurrency, setInnerCurrency] = useState(defaultCurrency);
  const code = currencyProp ?? innerCurrency;
  const info = useMemo(() => currencyInfo(code, locale), [code, locale]);
  const symbols = useMemo(() => localeSymbols(locale), [locale]);
  const step = stepProp && stepProp > 0 ? stepProp : 10 ** info.digits;

  const [draft, setDraft] = useState(() => fromMinor(value !== undefined ? value : defaultValue, info.digits));
  const minor = toMinor(draft, info.digits);

  // A new value from outside replaces the draft (adjusted during render, so there is no frame of the old amount).
  const [seenValue, setSeenValue] = useState(value);
  const [source, setSource] = useState<Source>("external");
  const [dir, setDir] = useState<1 | -1>(1);
  if (value !== seenValue) {
    setSeenValue(value);
    if (value !== undefined && value !== minor) {
      setDraft(fromMinor(value, info.digits));
      setSource("external");
      setDir((value ?? 0) >= (minor ?? 0) ? 1 : -1);
    }
  }

  const [focused, setFocused] = useState(false);
  // Raw text while an IME composes. Rewriting the value mid-composition breaks it, so the text is read once it is committed.
  const [composing, setComposing] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [limitFlash, setLimitFlash] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [, rerender] = useReducer((n: number) => n + 1, 0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const pendingCaret = useRef<number | null>(null);
  const latest = useRef({ minor, draft });
  useLayoutEffect(() => {
    latest.current = { minor, draft };
  });

  const money = useCallback((amount: number | null) => (amount === null ? "" : info.full.format(amount / 10 ** info.digits)), [info]);
  const display = displayOf(draft, symbols);
  const ghost = ghostOf(draft, info.digits, symbols);

  /* ── Scale to fit and the refusal kick, written to one transform ── */
  const wrapRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const scale = useRef<SpringHandle | null>(null);
  const kick = useRef<SpringHandle | null>(null);
  useLayoutEffect(() => {
    const paint = () => {
      const g = groupRef.current;
      if (g) g.style.transform = `translateX(${kick.current?.value ?? 0}px) scale(${scale.current?.value ?? 1})`;
    };
    scale.current ??= createSpring(1, { config: SPRING.glide, onUpdate: paint });
    // A refusal kick is a little slower than interface springs, so the strain reads.
    kick.current ??= createSpring(0, { config: { stiffness: 220, damping: 30 }, onUpdate: paint });
    const wrap = wrapRef.current;
    const group = groupRef.current;
    if (!wrap || !group || typeof ResizeObserver === "undefined") return;
    let first = true;
    const fit = () => {
      const natural = group.offsetWidth;
      const room = wrap.clientWidth;
      const next = natural > 0 && room > 0 ? Math.min(1, room / natural) : 1;
      if (first) scale.current?.jump(next);
      else scale.current?.set(next);
      first = false;
    };
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    ro.observe(group);
    return () => {
      ro.disconnect();
      scale.current?.stop();
      kick.current?.stop();
    };
  }, []);

  const flashTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);
  function refuse(toward: 1 | -1, limit: number) {
    kick.current?.set(0, { velocity: toward * 160 });
    setLimitFlash(true);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setLimitFlash(false), 1400);
    setAnnouncement(`${toward > 0 ? "Maximum" : "Minimum"} is ${money(limit)}`);
  }

  function emit(nextMinor: number | null, nextInfo: CurrencyInfo = info) {
    const major = nextMinor === null ? null : nextMinor / 10 ** nextInfo.digits;
    onValueChange?.(nextMinor, { currency: nextInfo.code, major, formatted: major === null ? "" : nextInfo.full.format(major) });
  }

  function setAmount(nextDraft: string, nextSource: Source) {
    const nextMinor = toMinor(nextDraft, info.digits);
    setDir((nextMinor ?? 0) >= (latest.current.minor ?? 0) ? 1 : -1);
    setSource(nextSource);
    setDraft(nextDraft);
    const changed = nextMinor !== latest.current.minor;
    latest.current = { minor: nextMinor, draft: nextDraft };
    if (changed) emit(nextMinor);
    if (nextSource !== "type") setAnnouncement(money(nextMinor));
  }

  /* ── Typing ── */
  function applyRaw(raw: string, caret: number) {
    const result = sanitize(raw, caret, info.digits, symbols);
    // A refused keystroke keeps the caret where it was: one significant character before where the browser left it.
    if (!result) {
      pendingCaret.current = Math.max(0, significantBefore(raw, caret, symbols.decimal) - 1);
      rerender();
      return;
    }
    const nextMinor = toMinor(result.draft, info.digits);
    if (max !== undefined && nextMinor !== null && nextMinor > max) {
      pendingCaret.current = Math.max(0, result.before - 1);
      refuse(1, max);
      rerender();
      return;
    }
    pendingCaret.current = result.before;
    setAmount(result.draft, "type");
  }

  useLayoutEffect(() => {
    const input = inputRef.current;
    const count = pendingCaret.current;
    pendingCaret.current = null;
    if (!input || count === null || document.activeElement !== input) return;
    const at = positionAfter(input.value, count, symbols.decimal);
    input.setSelectionRange(at, at);
  });

  function nudge(amount: number, nextSource: Source) {
    if (!canEdit) return;
    const from = latest.current.minor ?? 0;
    const floor = min ?? 0;
    const ceiling = max ?? Number.MAX_SAFE_INTEGER;
    let next = from + amount;
    if (next > ceiling) {
      refuse(1, ceiling);
      if (from >= ceiling) return;
      next = ceiling;
    }
    if (next < floor) {
      if (from <= floor && latest.current.minor !== null) {
        refuse(-1, floor);
        return;
      }
      next = floor;
    }
    pendingCaret.current = Number.MAX_SAFE_INTEGER;
    setAmount(fromMinor(next, info.digits), nextSource);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || composing !== null) return;
    const input = e.currentTarget;
    const moves: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    const move = moves[e.key];
    if (move !== undefined) {
      e.preventDefault();
      nudge(move * step * (e.shiftKey && Math.abs(move) === 1 ? 10 : 1), "key");
      return;
    }
    if (!canEdit) return;
    if (e.key === "Enter") {
      setDraft(settleDraft(draft, info.digits));
      pendingCaret.current = Number.MAX_SAFE_INTEGER;
      return;
    }
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    if (start !== end || e.metaKey || e.ctrlKey || e.altKey) return;
    // Deleting a group mark deletes the digit before it instead of doing nothing.
    if (e.key === "Backspace" && start > 1 && input.value[start - 1] === symbols.group) {
      e.preventDefault();
      applyRaw(input.value.slice(0, start - 2) + input.value.slice(start - 1), start - 2);
    }
    if (e.key === "Delete" && input.value[start] === symbols.group) {
      e.preventDefault();
      applyRaw(input.value.slice(0, start + 1) + input.value.slice(start + 2), start);
    }
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    if (!canEdit) return;
    const pasted = parsePasted(e.clipboardData.getData("text"), info.digits);
    e.preventDefault();
    if (!pasted) return;
    const input = e.currentTarget;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    const inserted = pasted.replace(".", symbols.decimal);
    const all = (start === 0 && end === input.value.length) || !input.value;
    const raw = all ? inserted : input.value.slice(0, start) + inserted + input.value.slice(end);
    applyRaw(raw, all ? raw.length : start + inserted.length);
  }

  /* ── Currency menu ── */
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(code);
  const listRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // The menu hangs from the whole field, 8px under it, not from the button inside it.
  const { floatingRef, style, portalHost, ready, closing } = useFloating<HTMLDivElement, HTMLDivElement>({ open: menuOpen, side: "bottom", align: "end", offset: 8, anchor: () => controlRef.current });
  const options = useMemo(() => currencies.map((c) => currencyInfo(c, locale)), [currencies, locale]);
  const canSwitch = options.length > 1;
  const optionId = (c: string) => `${uid}-cur-${c}`;

  const openMenu = () => {
    if (!canEdit) return;
    setActiveCode(code);
    setMenuOpen(true);
  };
  const closeMenu = useCallback(
    (focusButton: boolean) => {
      setMenuOpen(false);
      if (focusButton) triggerRef.current?.focus({ preventScroll: true });
    },
    [triggerRef],
  );
  useLayoutEffect(() => {
    if (ready) listRef.current?.focus({ preventScroll: true });
  }, [ready]);
  useEffect(() => {
    if (!menuOpen) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!floatingRef.current?.contains(t) && !triggerRef.current?.contains(t)) closeMenu(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [closeMenu, floatingRef, menuOpen, triggerRef]);
  useLayoutEffect(() => {
    if (!menuOpen) return;
    listRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(optionId(activeCode))}"]`)?.scrollIntoView?.({ block: "nearest" });
  });

  function chooseCurrency(next: CurrencyInfo) {
    closeMenu(true);
    if (next.code === code) return;
    const nextDraft = focused ? convertDraft(draft, next.digits) : settleDraft(convertDraft(draft, next.digits), next.digits);
    const nextMinor = toMinor(nextDraft, next.digits);
    if (currencyProp === undefined) setInnerCurrency(next.code);
    onCurrencyChange?.(next.code);
    setSource("external");
    setDraft(nextDraft);
    latest.current = { minor: nextMinor, draft: nextDraft };
    emit(nextMinor, next);
    setAnnouncement(`${next.name}${nextMinor === null ? "" : `, ${next.full.format(nextMinor / 10 ** next.digits)}`}`);
  }

  const typeahead = useRef({ buffer: "", at: 0 });
  function onMenuKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const at = options.findIndex((o) => o.code === activeCode);
    const go = (i: number) => {
      e.preventDefault();
      setActiveCode(options[Math.max(0, Math.min(options.length - 1, i))]?.code ?? activeCode);
    };
    switch (e.key) {
      case "ArrowDown":
        return go(at + 1);
      case "ArrowUp":
        return go(at - 1);
      case "Home":
        return go(0);
      case "End":
        return go(options.length - 1);
      case "Enter":
      case " ": {
        e.preventDefault();
        const o = options[at];
        if (o) chooseCurrency(o);
        return;
      }
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        return closeMenu(true);
      case "Tab":
        // The menu lives at the end of <body>: a default Tab from here would leave the page, so focus goes back to the button.
        e.preventDefault();
        return closeMenu(true);
    }
    if (e.key.length === 1 && /\w/.test(e.key)) {
      // The event's own time stamp: type-ahead keys within 600ms build one search.
      const now = e.timeStamp;
      const t = typeahead.current;
      t.buffer = now - t.at > 600 ? e.key.toLowerCase() : t.buffer + e.key.toLowerCase();
      t.at = now;
      const hit = options.find((o) => o.code.toLowerCase().startsWith(t.buffer) || o.name.toLowerCase().startsWith(t.buffer));
      if (hit) {
        e.preventDefault();
        setActiveCode(hit.code);
      }
    }
  }

  /* ── Messages ── */
  const range = min !== undefined && max !== undefined ? `${money(min)} to ${money(max)}` : max !== undefined ? `Up to ${money(max)}` : min !== undefined ? `At least ${money(min)}` : "";
  const belowMin = minor !== null && min !== undefined && minor < min;
  const aboveMax = minor !== null && max !== undefined && minor > max;
  const builtIn = touched && !focused && (belowMin || aboveMax) ? (belowMin ? `The minimum is ${money(min ?? 0)}` : `The maximum is ${money(max ?? 0)}`) : undefined;
  const message = error ?? builtIn;
  const invalid = !!message;
  const describedBy = [range ? rangeId : null, description ? hintId : null, message ? errorId : null].filter(Boolean).join(" ") || undefined;
  const chips = quickAdd.filter((a) => a > 0);
  const atMax = max !== undefined && (minor ?? 0) >= max;

  const symbol = (
    <span aria-hidden="true" className={cn("whitespace-pre text-muted-foreground", info.position === "prefix" ? "mr-[0.06em]" : "ml-[0.18em]")}>
      <SwapText value={info.symbol}>{info.symbol}</SwapText>
    </span>
  );

  return (
    <div data-slot="money-input" data-disabled={disabled || undefined} className={cn("grid min-w-0", className)}>
      <MotionStyle />
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : "mb-1.5 justify-self-start text-[13px] font-medium"}>
        {label}
      </label>

      <div
        ref={controlRef}
        className={cn(
          "relative flex h-16 min-w-0 items-center gap-2 rounded-[12px] ps-4 pe-2 max-[420px]:h-14 max-[420px]:ps-3.5",
          SURFACE,
          "has-[input:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          invalid && "shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)] has-[input:focus-visible]:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
          disabled && "opacity-50",
        )}
      >
        <div
          ref={wrapRef}
          className={cn("relative flex h-full min-w-0 flex-1 items-center overflow-hidden", disabled ? "cursor-not-allowed" : "cursor-text")}
          onMouseDown={(e) => {
            if (e.target !== inputRef.current) e.preventDefault();
          }}
          onClick={(e) => {
            const input = inputRef.current;
            if (disabled || !input || e.target === input) return;
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
          }}
        >
          {/* An amount reads from the left on right-to-left pages too; it only stands at the other side. */}
          <div ref={groupRef} dir="ltr" className="inline-flex flex-none origin-left rtl:origin-right items-baseline text-[28px] leading-[1.2] font-medium tracking-[-0.01em] whitespace-nowrap tabular-nums [font-kerning:none] max-[420px]:text-[24px]">
            {info.position === "prefix" && symbol}
            <span className="relative inline-flex">
              <span aria-hidden="true" className={cn("inline-flex", composing !== null && "invisible")}>
                <Glyphs text={display + ghost} ghostFrom={display.length} animate={source !== "type"} dir={dir} />
              </span>
              <input
                ref={(el) => {
                  inputRef.current = el;
                  if (typeof ref === "function") ref(el);
                  else if (ref) (ref as { current: HTMLInputElement | null }).current = el;
                }}
                id={inputId}
                type="text"
                role="spinbutton"
                inputMode={info.digits ? "decimal" : "numeric"}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={composing ?? display}
                disabled={disabled}
                readOnly={readOnly}
                aria-readonly={readOnly || undefined}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                aria-valuenow={minor === null ? undefined : minor / 10 ** info.digits}
                aria-valuetext={minor === null ? "Empty" : money(minor)}
                aria-valuemin={min === undefined ? undefined : min / 10 ** info.digits}
                aria-valuemax={max === undefined ? undefined : max / 10 ** info.digits}
                onChange={(e) => {
                  if (!canEdit) return;
                  if (composing !== null || (e.nativeEvent as InputEvent).isComposing) setComposing(e.currentTarget.value);
                  else applyRaw(e.currentTarget.value, e.currentTarget.selectionStart ?? e.currentTarget.value.length);
                }}
                onCompositionStart={(e) => {
                  if (canEdit) setComposing(e.currentTarget.value);
                }}
                onCompositionEnd={(e) => {
                  setComposing(null);
                  if (canEdit) applyRaw(e.currentTarget.value, e.currentTarget.selectionStart ?? e.currentTarget.value.length);
                }}
                onKeyDown={onKeyDown}
                onPaste={onPaste}
                onFocus={() => setFocused(true)}
                onBlur={(e) => {
                  setFocused(false);
                  setTouched(true);
                  if (draft) setDraft(settleDraft(draft, info.digits));
                  onBlur?.(e);
                }}
                // Only the caret and the selection show; the mirror under it paints the digits.
                className={cn(
                  "absolute inset-y-0 left-0 z-[1] w-[calc(100%+0.5em)] bg-transparent p-0 caret-foreground outline-none",
                  // While an IME composes, the input paints its own text (with the IME underline) over the hidden mirror.
                  composing !== null ? "text-foreground" : "text-transparent",
                  "selection:bg-[color-mix(in_srgb,var(--foreground)_16%,transparent)] selection:text-transparent disabled:cursor-not-allowed",
                )}
                style={{ font: "inherit", letterSpacing: "inherit", fontKerning: "none" }}
              />
            </span>
            {info.position === "suffix" && symbol}
          </div>
        </div>

        {canSwitch ? (
          <button
            ref={triggerRef}
            type="button"
            disabled={!canEdit}
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? `${uid}-currencies` : undefined}
            aria-label={`Currency, ${info.name}`}
            onClick={() => (menuOpen ? closeMenu(true) : openMenu())}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                openMenu();
              }
            }}
            className={cn(
              "inline-flex h-9 flex-none cursor-pointer items-center gap-1 rounded-full pr-2 pl-3 text-[13px] font-medium tabular-nums",
              "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted active:bg-muted aria-expanded:bg-muted motion-reduce:transition-none",
              "disabled:cursor-not-allowed disabled:hover:bg-transparent",
              focusRing,
            )}
          >
            {code}
            <Chevron open={menuOpen} />
          </button>
        ) : (
          <span className="flex-none px-2.5 text-[13px] font-medium text-muted-foreground">{code}</span>
        )}
      </div>

      {(chips.length > 0 || range) && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-2.5">
          {chips.length > 0 && (
            <div role="group" aria-label="Quick add" className="flex flex-wrap gap-1.5">
              {chips.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  disabled={!canEdit}
                  aria-disabled={atMax || undefined}
                  aria-controls={inputId}
                  aria-label={`Add ${info.whole.format(amount)}`}
                  onClick={() => nudge(amount * 10 ** info.digits, "chip")}
                  className={cn(
                    "h-7 cursor-pointer rounded-full px-3 text-[12px] font-medium text-muted-foreground tabular-nums shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)] [touch-action:manipulation] pointer-coarse:h-9",
                    "transition-[background-color,color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground active:scale-[.96] motion-reduce:transition-none motion-reduce:active:scale-100",
                    "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-muted-foreground aria-disabled:opacity-45",
                    focusRing,
                  )}
                >
                  +{info.whole.format(amount)}
                </button>
              ))}
            </div>
          )}
          {range && (
            <span
              id={rangeId}
              className={cn(
                "text-[12px] tabular-nums transition-colors ease-(--su-ease-out) motion-reduce:transition-none",
                limitFlash ? "text-amber-700 duration-0 dark:text-amber-400" : "text-muted-foreground duration-(--su-dur)",
              )}
            >
              {range}
            </span>
          )}
        </div>
      )}

      <Fold open={!!(message || description)}>
        <p id={message ? errorId : hintId} role={message ? "alert" : undefined} className={cn("pt-2 text-[12px] leading-[1.45]", message ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          <SwapText value={message ?? description}>{message ?? description}</SwapText>
        </p>
      </Fold>

      {name && <input type="hidden" name={name} value={minor ?? ""} disabled={disabled} />}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>

      {portalHost &&
        createPortal(
          <div
            ref={floatingRef}
            data-state={closing ? "closed" : "open"}
            style={style}
            className={cn("z-[60] w-64 max-w-[calc(100vw-2rem)] overflow-hidden p-1", FLOAT_SURFACE, FLOAT_FADE)}
          >
            <div
              ref={listRef}
              id={`${uid}-currencies`}
              role="listbox"
              tabIndex={-1}
              aria-label="Currency"
              aria-activedescendant={optionId(activeCode)}
              onKeyDown={onMenuKeyDown}
              className="grid max-h-72 gap-px overflow-y-auto overscroll-contain outline-none"
            >
              {options.map((o) => (
                <div
                  key={o.code}
                  id={optionId(o.code)}
                  role="option"
                  aria-selected={o.code === code}
                  data-active={o.code === activeCode || undefined}
                  onPointerMove={(e) => {
                    if (e.pointerType === "mouse" && o.code !== activeCode) setActiveCode(o.code);
                  }}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => chooseCurrency(o)}
                  className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 select-none data-active:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]"
                >
                  <span aria-hidden="true" className="w-8 flex-none truncate text-center text-muted-foreground">
                    {o.symbol}
                  </span>
                  <span className="w-9 flex-none font-medium tabular-nums">{o.code}</span>
                  <span className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">{o.name}</span>
                  <span className={cn("flex-none", o.code !== code && "invisible")}>
                    <Check />
                  </span>
                </div>
              ))}
            </div>
          </div>,
          portalHost,
        )}
    </div>
  );
}

export default MoneyInput;
