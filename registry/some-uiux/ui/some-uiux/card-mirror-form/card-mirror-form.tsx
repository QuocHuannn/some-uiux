"use client";

/**
 * CardMirrorForm: a card payment form (the kit's CardInput, asking for the name too) with a drawn card that mirrors
 * every keystroke. Digits drop into their printed slots and regroup when the brand changes, the card's material and
 * ink change with the brand, four viewfinder corners glide to the printed field that matches the focused input, and
 * the card turns over for a three-digit security code (a four-digit one is printed on the front). The card is a
 * picture of the form: hidden from assistive tech, and pressing a printed field just moves the caret to that field's input.
 * All card motion is CSS transitions and keyframes on transform and opacity; reduced motion swaps states at once.
 */

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useFlip } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { CardInput, type CardInputHandle, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { cardInputDetails, detectBrand, digitsOnly, formatCardNumber, formatExpiry, type CardBrand, type CardBrandSpec } from "@/components/ui/some-uiux/card-input/card-input-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type CardMirrorField = "number" | "expiry" | "cvc" | "name";

/** What onSubmit receives once every field checks out. */
export interface CardMirrorSubmit {
  /** Digits only. Hand it to your payment provider's tokeniser, never to your own server. */
  number: string;
  name: string;
  month: number;
  year: number;
  cvc: string;
  brand: CardBrand;
  last4: string;
}

/** A card to type in with `fill`: the same text a person would type (spaces and slashes are optional). */
export interface CardMirrorSample {
  number: string;
  expiry: string;
  cvc: string;
  name: string;
}

export interface CardMirrorFormHandle {
  /** Plays a sample card into the fields one keystroke after another, focusing each field in turn so the card shows every effect. A key or a press in the form stops it; the promise settles when it ends. */
  fill: (card: CardMirrorSample) => Promise<void>;
  /** Clears the fields, errors and status and puts focus in the number. */
  reset: () => void;
}

export interface CardMirrorFormProps {
  /** Heading over the fields. Pass "" for none; the form's accessible name becomes "Card payment". Default "Card details". */
  title?: string;
  /** The bank or product name printed on both faces of the card. Default "Debit". */
  issuer?: string;
  /** Text of the pay button, amount included ("Pay €40"). Default "Pay". */
  submitLabel?: string;
  /** Button text and announcement while onSubmit's promise runs. Default "Paying". */
  pendingLabel?: string;
  /** Button text once paid; the announcement adds the brand and last four. Default "Paid". */
  successLabel?: string;
  /** Shown on the card in place of a name while the name field is empty. Default "Full name". */
  namePlaceholder?: string;
  /** Starting text of the fields. */
  defaultValue?: Partial<CardInputValue>;
  /** Gets the checked card. Return a promise for the pending, paid and refused states; a rejection's message shows under the button. */
  onSubmit?: (card: CardMirrorSubmit) => void | Promise<unknown>;
  /** The detected brand changed ("unknown" until the first digits say). */
  onBrandChange?: (brand: CardBrand) => void;
  /** Hides the middle digits on the drawn card behind dots whenever focus is elsewhere; the field still shows them all. Default true. */
  maskNumber?: boolean;
  /** For the expiry check; defaults to now. */
  now?: number;
  /** Extra content under the button, e.g. a terms line. */
  footer?: ReactNode;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<CardMirrorFormHandle>;
}

/** Card stock and ink per brand. Unlisted brands use the plain stock with the brand's letters. */
const MATERIAL: Record<string, { stock: string; ink: string; sub: string }> = {
  unknown: { stock: "linear-gradient(140deg, oklch(0.36 0.012 260), oklch(0.22 0.01 260) 70%)", ink: "oklch(0.97 0 0)", sub: "oklch(0.97 0 0 / 0.62)" },
  visa: { stock: "linear-gradient(140deg, oklch(0.42 0.08 205), oklch(0.25 0.06 225) 72%)", ink: "oklch(0.98 0.01 200)", sub: "oklch(0.98 0.01 200 / 0.66)" },
  mastercard: { stock: "linear-gradient(140deg, oklch(0.4 0.09 345), oklch(0.23 0.06 320) 72%)", ink: "oklch(0.98 0.01 350)", sub: "oklch(0.98 0.01 350 / 0.66)" },
  amex: { stock: "linear-gradient(140deg, oklch(0.92 0.02 150), oklch(0.8 0.03 160) 75%)", ink: "oklch(0.24 0.03 160)", sub: "oklch(0.24 0.03 160 / 0.68)" },
  discover: { stock: "linear-gradient(140deg, oklch(0.62 0.11 55), oklch(0.4 0.09 40) 75%)", ink: "oklch(0.99 0.01 70)", sub: "oklch(0.99 0.01 70 / 0.72)" },
};
const STOCKS = Object.keys(MATERIAL);
const materialOf = (brand: string) => MATERIAL[brand] ?? MATERIAL.unknown!;

const CSS = `
[data-su-cmf] .su-cmf-turn { transition: transform var(--su-dur-glide, 410ms) var(--su-ease-glide, ease-out); }
[data-su-cmf] .su-cmf-stock { transition: opacity 420ms var(--su-ease-out, ease-out); }
[data-su-cmf] .su-cmf-print { transition: color 320ms var(--su-ease-out, ease-out); }
[data-su-cmf] .su-cmf-dot { transition: opacity 160ms ease-out, transform 200ms var(--su-ease-out, ease-out); }
[data-su-cmf] [data-turned="true"] .su-cmf-front, [data-su-cmf] [data-turned="false"] .su-cmf-back { pointer-events: none; }
[data-su-cmf] .su-cmf-corner { transition: transform var(--su-dur-glide, 410ms) var(--su-ease-glide, ease-out), opacity 180ms ease-out; }
@media (prefers-reduced-motion: reduce) {
  [data-su-cmf] *, [data-su-cmf] *::before { animation: none !important; transition: none !important; }
  [data-su-cmf] .su-cmf-turn, [data-su-cmf] .su-cmf-back { transform: none !important; }
  [data-su-cmf] [data-turned="true"] .su-cmf-front, [data-su-cmf] [data-turned="false"] .su-cmf-back { opacity: 0; }
}
`;

const CORNERS = ["tl", "tr", "bl", "br"] as const;

/** Where `el` sits inside `host`, in layout pixels (unaffected by the card's 3D turn). */
function offsetIn(el: HTMLElement, host: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let at: HTMLElement | null = el;
  while (at && at !== host) {
    x += at.offsetLeft;
    y += at.offsetTop;
    at = at.offsetParent instanceof HTMLElement ? at.offsetParent : null;
  }
  return { x, y };
}

/** Four viewfinder corners that glide (transform only) to frame the printed field `target` on this face. */
function Lens({ target }: { target: CardMirrorField | null }) {
  const box = useRef<HTMLSpanElement>(null);
  const place = useRef(() => {});
  // Re-measure after every render: typing changes the printed widths and the brand regroups the number.
  useLayoutEffect(() => {
    place.current = () => {
      const host = box.current?.parentElement;
      if (!host || !box.current) return;
      const el = target ? host.querySelector<HTMLElement>(`[data-print="${target}"]`) : null;
      const pad = Math.max(4, host.offsetWidth * 0.016);
      const at = el ? offsetIn(el, host) : null;
      for (const corner of box.current.children) {
        if (!(corner instanceof HTMLElement)) continue;
        if (!el || !at) {
          corner.style.opacity = "0";
          continue;
        }
        const c = corner.dataset.corner ?? "tl";
        const x = at.x - pad + (c.endsWith("r") ? el.offsetWidth + pad * 2 : 0);
        const y = at.y - pad + (c.startsWith("b") ? el.offsetHeight + pad * 2 : 0);
        corner.style.opacity = "1";
        corner.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    };
    place.current();
  });
  useEffect(() => {
    const host = box.current?.parentElement;
    if (!host || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => place.current());
    ro.observe(host);
    return () => ro.disconnect();
  }, []);
  return (
    <span ref={box} className="contents">
      {CORNERS.map((c) => (
        <span key={c} data-corner={c} className="su-cmf-corner pointer-events-none absolute top-0 left-0 size-0 opacity-0">
          <span
            className={cn(
              "absolute size-[2.6cqw] border-current",
              c === "tl" && "top-0 left-0 rounded-tl-[0.9cqw] border-t-2 border-l-2",
              c === "tr" && "top-0 right-0 rounded-tr-[0.9cqw] border-t-2 border-r-2",
              c === "bl" && "bottom-0 left-0 rounded-bl-[0.9cqw] border-b-2 border-l-2",
              c === "br" && "right-0 bottom-0 rounded-br-[0.9cqw] border-r-2 border-b-2",
            )}
          />
        </span>
      ))}
    </span>
  );
}

function Chip() {
  return (
    <svg viewBox="0 0 40 30" aria-hidden="true" className="h-full w-full">
      <rect x="0.5" y="0.5" width="39" height="29" rx="5" fill="oklch(0.83 0.08 85)" stroke="oklch(0.6 0.08 75)" />
      <path d="M0.5 10h12M0.5 20h12M27.5 10h12M27.5 20h12M12.5 0.5v29M27.5 0.5v29M12.5 15h15" stroke="oklch(0.6 0.08 75)" fill="none" />
    </svg>
  );
}

/** The printed number: one slot per digit, grouped as the brand prints it; groups glide when the brand changes. */
function NumberSlots({ digits, spec, mask }: { digits: string; spec: CardBrandSpec; mask: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  useFlip(row);
  const total = Math.max(Math.min(...spec.lengths.filter((l) => l >= 15), 16), digits.length);
  const starts = new Set<number>();
  let at = 0;
  for (const g of spec.groups) {
    if (at >= total) break;
    starts.add(at);
    at += g;
  }
  if (at < total) starts.add(at);
  return (
    <div ref={row} className="flex font-mono text-[6.1cqw] leading-none tabular-nums" data-print="number">
      {Array.from({ length: total }, (_, i) => {
        const d = digits[i];
        const hidden = mask && d != null && i >= 4 && i < digits.length - 4;
        const ch = d == null ? null : hidden ? "•" : d;
        return (
          <span key={i} data-su-flip={`d${i}`} className={cn("relative grid w-[3.75cqw] place-items-center", starts.has(i) && i > 0 && "ml-[2.4cqw]")}>
            <span className="su-cmf-dot size-[1.1cqw] rounded-full bg-current" style={{ opacity: ch == null ? 0.45 : 0, transform: ch == null ? "none" : "scale(0.3)" }} />
            {ch != null && (
              <span key={ch} className="absolute [animation:su-card-mirror-drop_260ms_var(--su-ease-pop,ease-out)]">
                {ch}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

export function CardMirrorForm({
  title = "Card details",
  issuer = "Debit",
  submitLabel = "Pay",
  pendingLabel = "Paying",
  successLabel = "Paid",
  namePlaceholder = "Full name",
  defaultValue,
  onSubmit,
  onBrandChange,
  maskNumber = true,
  now,
  footer,
  className,
  style,
  ref,
}: CardMirrorFormProps) {
  const id = useId();
  const headingId = `${id}-title`;
  const fieldId = (f: CardMirrorField) => `${id}-card-${f}`;
  const reduced = useReducedMotion();
  const [value, setValue] = useState<CardInputValue>(() => ({ number: formatCardNumber(defaultValue?.number ?? ""), expiry: formatExpiry(defaultValue?.expiry ?? ""), cvc: digitsOnly(defaultValue?.cvc ?? ""), name: defaultValue?.name ?? "" }));
  const [focus, setFocus] = useState<CardMirrorField | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [status, setStatus] = useState<{ kind: "idle" | "pending" | "paid" | "refused"; message?: string }>({ kind: "idle" });
  const [announce, setAnnounce] = useState("");
  const input = useRef<CardInputHandle>(null);
  const [clock, setClock] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is read after mount so server and client render alike
  useEffect(() => setClock(Date.now()), []);

  const spec = detectBrand(value.number);
  const digits = digitsOnly(value.number);
  const material = materialOf(spec.brand);
  const cvcOnBack = spec.cvc !== 4;
  const turned = focus === "cvc" && cvcOnBack;

  // Brand changes: tell the caller, and announce it (only when a person or fill typed it, not on mount).
  const lastBrand = useRef(spec.brand);
  useEffect(() => {
    if (lastBrand.current === spec.brand) return;
    lastBrand.current = spec.brand;
    onBrandChange?.(spec.brand);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a one-off announcement per brand change
    if (spec.brand !== "unknown") setAnnounce(`${spec.label} detected`);
  }, [spec.brand, spec.label, onBrandChange]);

  // Fill: a timer chain that types the sample. Stopped by any key or press inside the form, a new fill, reset or unmount.
  const fillRun = useRef<{ timer: number; done: () => void } | null>(null);
  const stopFill = useCallback(() => {
    const run = fillRun.current;
    if (!run) return;
    fillRun.current = null;
    window.clearTimeout(run.timer);
    run.done();
  }, []);
  useEffect(() => stopFill, [stopFill]);

  const focusField = (f: CardMirrorField) => document.getElementById(fieldId(f))?.focus();

  const fill = useCallback(
    (card: CardMirrorSample) =>
      new Promise<void>((resolve) => {
        stopFill();
        setStatus({ kind: "idle" });
        setShowErrors(false);
        const target = { number: formatCardNumber(card.number), expiry: formatExpiry(digitsOnly(card.expiry)), cvc: digitsOnly(card.cvc), name: card.name };
        if (reduced) {
          setValue(target);
          document.getElementById(fieldId("name"))?.focus();
          resolve();
          return;
        }
        const steps: { field: CardMirrorField; text: string }[] = [];
        const nd = digitsOnly(card.number);
        for (let i = 1; i <= nd.length; i++) steps.push({ field: "number", text: formatCardNumber(nd.slice(0, i)) });
        const ed = digitsOnly(card.expiry);
        for (let i = 1; i <= ed.length; i++) steps.push({ field: "expiry", text: formatExpiry(ed.slice(0, i)) });
        for (let i = 1; i <= target.cvc.length; i++) steps.push({ field: "cvc", text: target.cvc.slice(0, i) });
        for (let i = 1; i <= card.name.length; i++) steps.push({ field: "name", text: card.name.slice(0, i) });
        setValue({ number: "", expiry: "", cvc: "", name: "" });
        const run = { timer: 0, done: resolve };
        fillRun.current = run;
        let i = 0;
        let field: CardMirrorField | null = null;
        const tick = () => {
          if (fillRun.current !== run) return;
          const step = steps[i++];
          if (!step) {
            fillRun.current = null;
            resolve();
            return;
          }
          if (step.field !== field) {
            field = step.field;
            document.getElementById(fieldId(step.field))?.focus({ preventScroll: true });
          }
          setValue((v) => ({ ...v, [step.field]: step.text }));
          // A beat between fields, quicker within one.
          const next = steps[i];
          run.timer = window.setTimeout(tick, next && next.field !== step.field ? 360 : step.field === "name" ? 45 : 70);
        };
        run.timer = window.setTimeout(tick, 120);
      }),
    // fieldId only depends on the stable useId value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduced, stopFill],
  );

  const reset = useCallback(() => {
    stopFill();
    setValue({ number: "", expiry: "", cvc: "", name: "" });
    setShowErrors(false);
    setStatus({ kind: "idle" });
    setAnnounce("");
    document.getElementById(fieldId("number"))?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopFill]);

  useImperativeHandle(ref, () => ({ fill, reset }), [fill, reset]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    stopFill();
    if (status.kind === "pending" || status.kind === "paid") return;
    const details = cardInputDetails(value, { now: now ?? clock ?? Date.now(), askName: true });
    if (!details.complete || !details.expiry) {
      setShowErrors(true);
      setStatus({ kind: "idle" });
      // After the render that shows the errors, so the first invalid field is focused with its message attached.
      requestAnimationFrame(() => input.current?.focus());
      return;
    }
    const card: CardMirrorSubmit = { number: details.digits, name: (value.name ?? "").trim(), month: details.expiry.month, year: details.expiry.year, cvc: value.cvc, brand: details.brand.brand, last4: details.last4 };
    setStatus({ kind: "pending" });
    setAnnounce(pendingLabel);
    try {
      await onSubmit?.(card);
      setStatus({ kind: "paid" });
      setAnnounce(`${successLabel}, ${details.brand.brand === "unknown" ? "card" : details.brand.label} ending ${details.last4}`);
    } catch (err) {
      setStatus({ kind: "refused", message: err instanceof Error && err.message ? err.message : "The payment did not go through. Try another card." });
      setAnnounce("");
    }
  };

  const onChange = (next: CardInputValue) => {
    setValue(next);
    if (status.kind !== "idle" && status.kind !== "pending") setStatus({ kind: "idle" });
  };

  // Focus tracking: which input has focus decides the lens and the turn.
  const fieldOf = (el: EventTarget | null): CardMirrorField | null => {
    const tid = el instanceof HTMLElement ? el.id : "";
    for (const f of ["number", "expiry", "cvc", "name"] as const) if (tid === fieldId(f)) return f;
    return null;
  };

  const cvcDigits = value.cvc;
  const expiryText = value.expiry.replace(/\s/g, "");
  const nameText = (value.name ?? "").trim();
  const print = (f: CardMirrorField) => ({
    "data-print": f,
    onClick: () => focusField(f),
  });
  const pending = status.kind === "pending";

  return (
    <div data-slot="card-mirror-form" data-su-cmf="" className={cn("@container w-full min-w-0", className)} style={style}>
      <style href="su-card-mirror-form" precedence="default">
        {CSS}
      </style>
      <div className="grid items-center gap-x-10 gap-y-8 @[720px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        {/* The card: a picture of the form for sighted people. */}
        {/* Pressing a printed field must not blur the input first (the card would turn away and back). */}
        <div aria-hidden="true" onMouseDown={(e) => e.preventDefault()} className="mx-auto w-full max-w-[420px] min-w-[240px] [perspective:1400px]">
          <div data-turned={turned} className="su-cmf-turn relative aspect-[1.586] w-full [transform-style:preserve-3d]" style={{ transform: turned ? "rotateY(180deg)" : undefined }}>
            {/* Front */}
            <div

              className="su-cmf-front @container absolute inset-0 overflow-hidden rounded-[4.6cqw] shadow-[0_1px_2px_rgb(0_0_0/0.12),0_22px_44px_-22px_rgb(0_0_0/0.55)] [backface-visibility:hidden]"
            >
              <Stock brand={spec.brand} />
              <div className="su-cmf-print absolute inset-0 select-none" style={{ color: material.ink }}>
                <span className="absolute top-[7%] left-[7%] max-w-[60%] truncate text-[4.6cqw] font-semibold tracking-tight">{issuer}</span>
                <span className="absolute top-[6.5%] right-[7%] grid h-[8cqw] items-center">
                  {spec.brand !== "unknown" && (
                    <span key={spec.brand} className="rounded-[1.2cqw] border border-current/35 px-[1.8cqw] py-[0.6cqw] font-mono text-[3.4cqw] font-bold tracking-[0.12em] [animation:su-card-mirror-logo_420ms_var(--su-ease-pop,ease-out)]">
                      {spec.short}
                    </span>
                  )}
                </span>
                <span className="absolute top-[31%] left-[7%] h-[13.5cqw] w-[17cqw]">
                  <Chip />
                </span>
                <svg viewBox="0 0 16 16" className="absolute top-[34%] left-[27%] size-[6.5cqw]" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" style={{ color: material.sub }}>
                  <path d="M5 4.5a5 5 0 0 1 0 7M8 3a7.5 7.5 0 0 1 0 10M11 1.5a10 10 0 0 1 0 13" />
                </svg>
                {!cvcOnBack && (
                  <span {...print("cvc")} className="absolute top-[36%] right-[7%] cursor-pointer text-right">
                    <span className="block text-[2.5cqw] tracking-wide uppercase" style={{ color: material.sub }}>
                      Code
                    </span>
                    <span className="font-mono text-[4.2cqw] tabular-nums">{cvcDigits.padEnd(4, "·")}</span>
                  </span>
                )}
                <div className="absolute top-[58%] left-[7%] cursor-pointer" onClick={() => focusField("number")}>
                  <NumberSlots digits={digits} spec={spec} mask={maskNumber && focus !== "number"} />
                </div>
                <span {...print("name")} className="absolute bottom-[8%] left-[7%] max-w-[58%] cursor-pointer">
                  <span className="block text-[2.5cqw] tracking-wide uppercase" style={{ color: material.sub }}>
                    Name
                  </span>
                  <span className="block truncate text-[4cqw] font-medium tracking-wide uppercase" style={{ color: nameText ? undefined : material.sub }}>
                    {nameText || namePlaceholder}
                  </span>
                </span>
                <span {...print("expiry")} className="absolute right-[7%] bottom-[8%] cursor-pointer text-right">
                  <span className="block text-[2.5cqw] tracking-wide uppercase" style={{ color: material.sub }}>
                    Expiry
                  </span>
                  <span className="block font-mono text-[4cqw] tabular-nums" style={{ color: expiryText ? undefined : material.sub }}>
                    {expiryText || "MM/YY"}
                  </span>
                </span>
                <Lens target={focus && (focus !== "cvc" || !cvcOnBack) ? focus : null} />
              </div>
            </div>
            {/* Back */}
            <div className="su-cmf-back @container absolute inset-0 overflow-hidden rounded-[4.6cqw] shadow-[0_1px_2px_rgb(0_0_0/0.12),0_22px_44px_-22px_rgb(0_0_0/0.55)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <Stock brand={spec.brand} />
              <div className="su-cmf-print absolute inset-0 select-none" style={{ color: material.ink }}>
                <span className="absolute inset-x-0 top-[11%] h-[19%] bg-[oklch(0.16_0_0)]" />
                <div className="absolute top-[47%] right-[7%] left-[7%] flex items-center gap-[2.5cqw]">
                  <span className="h-[10cqw] flex-1 rounded-[1cqw] bg-[repeating-linear-gradient(-12deg,oklch(0.96_0_0)_0_1.2cqw,oklch(0.9_0.01_90)_1.2cqw_2.4cqw)]" />
                  <span {...print("cvc")} className="grid h-[10cqw] min-w-[15cqw] cursor-pointer place-items-center rounded-[1cqw] bg-[oklch(0.98_0_0)] px-[2cqw] font-mono text-[4.4cqw] text-[oklch(0.2_0_0)] tabular-nums italic">
                    {cvcDigits.padEnd(3, "·")}
                  </span>
                </div>
                <span className="absolute top-[36%] right-[7%] text-[2.5cqw] tracking-wide uppercase" style={{ color: material.sub }}>
                  Security code
                </span>
                <span className="absolute bottom-[9%] left-[7%] text-[3.6cqw] font-semibold">{issuer}</span>
                <span className="absolute right-[7%] bottom-[9%] max-w-[50%] text-right text-[2.4cqw] leading-snug" style={{ color: material.sub }}>
                  If found, please return to any branch.
                </span>
                <Lens target={focus === "cvc" && cvcOnBack ? "cvc" : null} />
              </div>
            </div>
          </div>
        </div>

        {/* The form */}
        <form
          noValidate
          aria-labelledby={title ? headingId : undefined}
          aria-label={title ? undefined : "Card payment"}
          onSubmit={submit}
          onFocusCapture={(e) => setFocus(fieldOf(e.target))}
          onBlurCapture={(e) => {
            const to = fieldOf(e.relatedTarget);
            setFocus(to);
          }}
          onKeyDownCapture={stopFill}
          onPointerDownCapture={stopFill}
          className="flex w-full min-w-0 flex-col gap-4"
        >
          {title && (
            <h3 id={headingId} className="text-[17px] font-semibold tracking-tight">
              {title}
            </h3>
          )}
          <CardInput ref={input} id={`${id}-card`} askName value={value} onChange={onChange} showErrors={showErrors} now={now ?? clock ?? undefined} label={title || "Card payment"} />
          <Button type="submit" size="lg" loading={pending} className="w-full">
            {pending ? pendingLabel : status.kind === "paid" ? successLabel : submitLabel}
          </Button>
          {status.kind === "refused" && (
            <p role="alert" className="-mt-1 text-[13px] text-destructive">
              {status.message}
            </p>
          )}
          {footer}
          <span role="status" aria-live="polite" className="sr-only">
            {announce}
          </span>
        </form>
      </div>
    </div>
  );
}

/** Every brand's stock stacked; the current one fades in over the last, with a light sweep across. */
function Stock({ brand }: { brand: string }) {
  const current = MATERIAL[brand] ? brand : "unknown";
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {STOCKS.map((b) => (
        <span key={b} className="su-cmf-stock absolute inset-0" style={{ background: MATERIAL[b]!.stock, opacity: b === current ? 1 : 0 }} />
      ))}
      <span key={current} className="absolute inset-y-0 left-0 w-[40%] -translate-x-[120%] bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.22),transparent)] [animation:su-card-mirror-sweep_700ms_var(--su-ease-out,ease-out)]" />
      <span className="absolute inset-0 bg-[radial-gradient(120%_90%_at_85%_0%,rgb(255_255_255/0.16),transparent_55%)]" />
    </span>
  );
}

export default CardMirrorForm;
