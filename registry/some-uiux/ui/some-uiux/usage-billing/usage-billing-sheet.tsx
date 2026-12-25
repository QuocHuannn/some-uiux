"use client";
/** @registry part-of="usage-billing" */
/**
 * The upgrade confirmation. It grows out of the plan card (one transform from the card's box to its own), shows what
 * every limit becomes and what is charged today, traps Tab, closes on Escape unless a payment is running, and folds
 * back into the card when it closes.
 */
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { amountOf, prorate, type BillingCard, type BillingCycle, type BillingPlan, type UsageMeter } from "./usage-billing-data";

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function UpgradeSheet({
  closing,
  root,
  anchor,
  current,
  next,
  meters,
  cycle,
  card,
  locale,
  format,
  simulated,
  onPay,
  onCancel,
  onClosed,
}: {
  /** Set to fold the sheet back into the card; onClosed fires once it is gone. */
  closing: boolean;
  root: RefObject<HTMLElement | null>;
  anchor: RefObject<HTMLElement | null>;
  current: BillingPlan;
  next: BillingPlan;
  meters: UsageMeter[];
  cycle: BillingCycle;
  card?: BillingCard;
  locale: string;
  format: (n: number) => string;
  simulated: boolean;
  /** Runs the payment. Resolve to switch plans; reject with the decline message. */
  onPay: () => Promise<void>;
  onCancel: () => void;
  onClosed: () => void;
}) {
  const uid = useId();
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [top, setTop] = useState(12);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bill = prorate(current, next, cycle);

  // The transform that puts the sheet exactly over the plan card, measured from both boxes.
  const fromCard = () => {
    const p = panel.current?.getBoundingClientRect();
    const a = anchor.current?.getBoundingClientRect();
    if (!p || !a || p.width === 0 || p.height === 0) return null;
    return `translate(${a.left - p.left}px, ${a.top - p.top}px) scale(${a.width / p.width}, ${a.height / p.height})`;
  };

  // Place it level with the plan card, inside the block with a 12px margin, then grow it out of the card.
  useLayoutEffect(() => {
    const r = root.current;
    const a = anchor.current;
    const p = panel.current;
    if (!r || !a || !p) return;
    const rb = r.getBoundingClientRect();
    const want = a.getBoundingClientRect().top - rb.top - 12;
    const placed = Math.max(12, Math.min(want, rb.height - p.offsetHeight - 12));
    setTop(placed);
    heading.current?.focus({ preventScroll: true });
    p.scrollIntoView?.({ block: "nearest" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const p = panel.current;
    if (!p || typeof p.animate !== "function") return;
    const reduced = reduceMotion();
    const from = reduced ? null : fromCard();
    const grow = from
      ? p.animate([{ transform: from, opacity: 0.6 }, { transform: "none", opacity: 1 }], { duration: MOTION.glide, easing: EASE.glide })
      : p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out });
    const fade = body.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, delay: from ? 140 : 0, easing: EASE.out, fill: "backwards" });
    const dim = scrim.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out });
    return () => (grow.cancel(), fade?.cancel(), dim?.cancel());
    // Plays once on open; `top` is set before the first paint.
  }, [top]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fold back into the card, then let the parent unmount it.
  useLayoutEffect(() => {
    if (!closing) return;
    const p = panel.current;
    if (!p || typeof p.animate !== "function") return onClosed();
    const reduced = reduceMotion();
    const to = reduced ? null : fromCard();
    body.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.fast, easing: EASE.out, fill: "forwards" });
    scrim.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.slow, easing: EASE.out, fill: "forwards" });
    const fold = to
      ? p.animate([{ transform: "none", opacity: 1 }, { transform: to, opacity: 0 }], { duration: MOTION.slow, easing: EASE.inOut, fill: "forwards" })
      : p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.fast, easing: EASE.out, fill: "forwards" });
    fold.onfinish = () => onClosed();
    return () => void (fold.onfinish = null);
  }, [closing]); // eslint-disable-line react-hooks/exhaustive-deps

  const pay = async () => {
    if (paying || closing) return;
    setPaying(true);
    setError(null);
    try {
      await onPay();
    } catch (e) {
      setPaying(false);
      setError(e instanceof Error && e.message ? e.message : "The payment did not go through. Try another card.");
    }
  };

  // Tab stays inside; Escape closes unless the payment is running.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && !paying) {
      e.stopPropagation();
      return onCancel();
    }
    if (e.key !== "Tab") return;
    const items = [...(panel.current?.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])') ?? [])].filter((el) => !el.hasAttribute("disabled"));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === heading.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <div ref={scrim} aria-hidden="true" onClick={() => !paying && onCancel()} className="absolute inset-0 z-10 rounded-[inherit] bg-background/70 backdrop-blur-[1px]" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        onKeyDown={onKeyDown}
        // A click on the sheet's text keeps focus on the control that had it, so Escape keeps working.
        onMouseDown={(e) => {
          if (!(e.target as HTMLElement).closest("button, a, input")) e.preventDefault();
        }}
        style={{ top }}
        className="absolute inset-x-3 z-20 mx-auto max-w-[440px] origin-top-left rounded-2xl border border-border bg-popover text-popover-foreground shadow-[0_24px_60px_-20px_rgb(0_0_0/0.35)]"
      >
        <div ref={body} className="p-4 @[520px]:p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 ref={heading} id={`${uid}-title`} tabIndex={-1} className="text-[15px] font-semibold outline-none">
              Move to {next.name}
            </h3>
            <button
              type="button"
              onClick={() => !paying && onCancel()}
              aria-label="Close"
              aria-disabled={paying || undefined}
              className={cn("-mt-1 -mr-1 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50", focusRing)}
            >
              <X className="size-4" />
            </button>
          </div>

          <table className="mt-3 w-full text-[13px]">
            <caption className="sr-only">Limits on {current.name} and on {next.name}</caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">Meter</th>
                <th scope="col">{current.name}</th>
                <th scope="col">{next.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {meters.map((m) => (
                <tr key={m.id}>
                  <th scope="row" className="py-1.5 pr-2 text-left font-normal">
                    {m.name}
                  </th>
                  <td className="py-1.5 text-right whitespace-nowrap text-muted-foreground tabular-nums">{amountOf(current.limits[m.id] ?? 0, m, locale)}</td>
                  <td className="w-6 py-1.5 text-center text-muted-foreground" aria-hidden="true">
                    <ArrowRight className="inline size-3.5" />
                  </td>
                  <td className="py-1.5 text-right font-medium whitespace-nowrap tabular-nums">{amountOf(next.limits[m.id] ?? 0, m, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {next.perks.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`Also on ${next.name}`}>
              {next.perks.map((perk) => (
                <li key={perk} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[12px]">
                  <Plus aria-hidden="true" className="size-3" />
                  {perk}
                </li>
              ))}
            </ul>
          )}

          <dl className="mt-4 grid gap-1 border-t border-border pt-3 text-[13px] tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">
                {next.name} for the {bill.daysLeft} days left
              </dt>
              <dd>{format(bill.nextPart)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Credit for unused {current.name} days</dt>
              <dd>−{format(bill.credit)}</dd>
            </div>
            <div className="mt-1 flex justify-between gap-3 text-[14px] font-semibold">
              <dt>To pay now</dt>
              <dd>{format(bill.due)}</dd>
            </div>
          </dl>
          <p className="mt-1.5 text-[12px] text-muted-foreground">
            After that, {format(next.price)} every month{card && ` on ${card.label} ending ${card.last4}`}.
          </p>

          {error && (
            <p role="alert" className="mt-3 rounded-lg bg-red-600/8 px-2.5 py-2 text-[12.5px] text-red-700 dark:bg-red-400/10 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="mt-4 flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => !paying && onCancel()} aria-disabled={paying || undefined} className="aria-disabled:pointer-events-none aria-disabled:opacity-50">
              Not now
            </Button>
            <Button size="sm" loading={paying} onClick={() => void pay()}>
              Confirm {format(bill.due)}
            </Button>
          </div>
          {simulated && <p className="mt-2 text-right text-[11.5px] text-muted-foreground">Demo only: no card is charged.</p>}
        </div>
      </div>
    </>
  );
}
