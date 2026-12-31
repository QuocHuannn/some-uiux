"use client";
/** @registry name="receipt-printer" type="ui" title="Receipt Printer" description="A pay button that prints the receipt. Paper waits in the slot along its top edge; once the payment is through, the receipt feeds up line by line over the order it replaces. Pull it to tear it off along the teeth, or press the button under it, then copy, print or download it. Totals are added up here and announced at once." */
/* Adapted from sumithprabhu/antics (MIT, Copyright (c) 2026 antics contributors) packages/antics/src/components/receipt-printer-roll/index.tsx at eaecc2e.
   Rewritten for some-uiux: the paper feeds upward out of the button and stops at every printed line, the tear starts at the
   corner that is pulled, and the item takes the payment itself (pending, refused, tried again), adds up the money and keeps
   the receipt as text. */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing, layoutScale, writeClipboard } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Spinner } from "../spinner";
import { bars, downloadText, lineTotal, printText, readReceipt, receiptFormat, type ReceiptAdjustment, type ReceiptData, type ReceiptDetail, type ReceiptLine } from "./receipt-text";

export type { ReceiptAdjustment, ReceiptData, ReceiptDetail, ReceiptLine } from "./receipt-text";
export type ReceiptPrinterStatus = "idle" | "paying" | "paid" | "failed";
export type ReceiptKeep = "copy" | "print" | "download";

export interface ReceiptPrinterLabels {
  pay: (total: string) => string;
  paying: string;
  paid: (total: string) => string;
  retry: (total: string) => string;
  /** The line under the button when a payment fails without a reason of its own. */
  failed: string;
  receipt: string;
  subtotal: string;
  total: string;
  tear: string;
  copy: string;
  print: string;
  download: string;
  copied: string;
  printed: string;
  downloaded: string;
  keepFailed: string;
}

export interface ReceiptPrinterProps {
  /** Printed at the head of the paper; it already shows while the paper waits in the slot. */
  merchant: string;
  /** What is being paid for. Amounts are in the smallest unit of the currency. */
  lines: readonly ReceiptLine[];
  /** Delivery, tax, a discount (negative), in order. The total is worked out from these and the lines. */
  adjustments?: readonly ReceiptAdjustment[];
  /** Rows under the merchant: order number, date, table. Write dates yourself, so server and browser agree. */
  details?: readonly ReceiptDetail[];
  /** Last line of the receipt. */
  note?: string;
  /** Printed under a row of bars, for looks: it does not scan. */
  code?: string;
  /** ISO 4217. Default "USD". */
  currency?: string;
  /** BCP 47. Default "en-US". */
  locale?: string;
  /** What the receipt comes to lie over: the order. It fades and is inert once paid. */
  children?: ReactNode;
  /** Under the button before paying: the card in use, the terms. */
  footer?: ReactNode;
  /** Takes the payment. Return false or a reason to refuse; throwing refuses too. A promise keeps the button waiting. */
  onPay?: () => unknown;
  /** Controlled state. Leave it out and the button runs `onPay` itself. */
  status?: ReceiptPrinterStatus;
  /** First state when not controlled: "paid" shows the receipt already printed. */
  defaultStatus?: ReceiptPrinterStatus;
  /** Called with each state the button goes through by itself. */
  onStatusChange?: (status: ReceiptPrinterStatus) => void;
  /** Why it failed, with `status="failed"`. */
  error?: string;
  /** The receipt was torn off. */
  onTear?: (receipt: ReceiptData) => void;
  /** Buttons for the torn receipt, in order. Default copy, print, download. */
  keep?: readonly ReceiptKeep[];
  /** Keeps the receipt your way (a PDF, an email). Without it: the clipboard, the print dialog, a text file. Throw to say it failed. */
  onKeep?: (how: ReceiptKeep, receipt: ReceiptData) => unknown;
  /** Keep room for the whole receipt from the start, so nothing moves when it prints. Default true. */
  reserve?: boolean;
  disabled?: boolean;
  labels?: Partial<ReceiptPrinterLabels>;
  className?: string;
  /** `--su-paper` and `--su-paper-ink` change the paper. */
  style?: CSSProperties;
}

const LABELS: ReceiptPrinterLabels = {
  pay: (t) => `Pay ${t}`,
  paying: "Paying",
  paid: (t) => `Paid ${t}`,
  retry: (t) => `Try again, ${t}`,
  failed: "The payment did not go through. Nothing was taken.",
  receipt: "Receipt",
  subtotal: "Subtotal",
  total: "Total",
  tear: "Tear off the receipt",
  copy: "Copy",
  print: "Print",
  download: "Download",
  copied: "Copied",
  printed: "Sent to print",
  downloaded: "Downloaded",
  keepFailed: "That did not work. Try again.",
};
const waits = (v: unknown): v is PromiseLike<unknown> => typeof (v as PromiseLike<unknown> | undefined)?.then === "function";
const KEEP: readonly ReceiptKeep[] = ["copy", "print", "download"];
const NOTHING: never[] = [];

/** How much paper waits in the slot, px: the teeth and the merchant. */
const LIP = 44;
/** Pull this far and it comes off, px. */
const TEAR_AT = 84;
const HAND = { stiffness: 900, damping: 52 };
const LOOSE = { stiffness: 210, damping: 17 };

/** Saw teeth on both ends of the paper. */
const teeth = (edge: "top" | "bottom") => `conic-gradient(from ${edge === "top" ? 135 : -45}deg at ${edge}, #0000, #000 1deg 89deg, #0000 90deg) 50% / 8px 100%`;
const TEETH: CSSProperties = { mask: `${teeth("top")}, ${teeth("bottom")}`, maskComposite: "intersect" };
const LIP_AT = `translateY(calc(100% - ${LIP}px))`;

/** The feed: a jump per printed line, a breath after each, all within about 2.6 s however long the receipt is. */
function feed(paper: HTMLElement): { frames: Keyframe[]; duration: number } {
  const height = paper.offsetHeight;
  const stops = [...paper.querySelectorAll<HTMLElement>("[data-su-line]")].map((el) => el.offsetTop + el.offsetHeight).filter((y) => y > LIP && y < height - 4);
  const at = [...new Set(stops)].sort((a, b) => a - b).concat(height);
  const steps = [{ y: LIP, t: 0 }];
  let t = 0;
  let from = LIP;
  at.forEach((y, i) => {
    t += 34 + (y - from) * 1.5;
    steps.push({ y, t });
    if (i < at.length - 1) {
      t += i === at.length - 2 ? 130 : 48;
      steps.push({ y, t });
    }
    from = y;
  });
  return { frames: steps.map((s) => ({ transform: `translateY(${height - s.y}px)`, offset: s.t / t })), duration: Math.min(2600, t) };
}

export function ReceiptPrinter({ merchant, lines, adjustments = NOTHING, details = NOTHING, note, code, currency = "USD", locale = "en-US", children, footer, onPay, status: statusProp, defaultStatus = "idle", onStatusChange, error, onTear, keep = KEEP, onKeep, reserve = true, disabled, labels: words, className, style }: ReceiptPrinterProps) {
  const labels = { ...LABELS, ...words };
  const [own, setOwn] = useState<{ status: ReceiptPrinterStatus; reason?: string }>({ status: defaultStatus });
  const status = statusProp ?? own.status;
  const paid = status === "paid";
  const [torn, setTorn] = useState(false);
  const [kept, setKept] = useState<{ how: ReceiptKeep; state: "busy" | "done" | "error" } | null>(null);
  const [said, setSaid] = useState("");

  const format = useMemo(() => receiptFormat(currency, locale), [currency, locale]);
  const live = { merchant, lines, adjustments, details, note, code, format };
  // What was paid for is what the receipt shows, also when the basket is emptied right after.
  const [bill, setBill] = useState<typeof live | null>(null);
  const [was, setWas] = useState(status);
  if (was !== status) {
    setWas(status);
    if (status === "paying" || (paid && was !== "paying")) setBill(lines.length ? live : null);
    else if (!paid) setBill(null);
    if (!paid) {
      setTorn(false);
      setKept(null);
      setSaid("");
    }
  }
  const shown = bill ?? live;
  const data = readReceipt(shown, shown.format, { subtotal: labels.subtotal, total: labels.total });
  const empty = shown.lines.length === 0;

  const [first] = useState(paid);
  const paper = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const order = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const printing = useRef<Animation>(null);
  /** One press, one payment: set by the press, taken back once its answer is on screen. */
  const busy = useRef(false);
  /** Counts receipts, so a copy that finishes late says nothing about the next one. */
  const sheet = useRef(0);
  const inside = useRef(false);
  const pull = useRef<{ x: SpringHandle; y: SpringHandle; a: SpringHandle; side: 1 | -1; loose: boolean; timer: number } | null>(null);
  const grip = useRef<{ id: number; x: number; y: number; off: () => void } | null>(null);

  /** Three springs carry the paper: along, up, and its turn about the corner that still holds. */
  const spring = useCallback(
    (from: number, config: typeof HAND) =>
      createSpring(from, {
        config: { ...config, rest: 0.05 },
        onUpdate: () => {
          const el = paper.current;
          const p = pull.current;
          if (!el || !p) return;
          el.style.transformOrigin = p.side === 1 ? "0 100%" : "100% 100%";
          el.style.transform = `translate(${p.x.value.toFixed(2)}px,${p.y.value.toFixed(2)}px) rotate(${p.a.value.toFixed(3)}deg)`;
        },
      }),
    [],
  );
  const springs = () => (pull.current ??= { x: spring(0, HAND), y: spring(0, HAND), a: spring(0, HAND), side: 1, loose: false, timer: 0 });

  /** Lets a torn receipt come to rest beside the slot, on softer springs than the hand's. */
  const lay = (vy = 0) => {
    const p = springs();
    for (const key of ["x", "y", "a"] as const) {
      p[key].stop();
      p[key] = spring(p[key].value, LOOSE);
    }
    p.x.set(p.side * 3);
    p.y.set(-14, { velocity: vy });
    p.a.set(p.side * -1.6);
  };

  const drop = useCallback(() => {
    const p = pull.current;
    if (!p) return;
    clearTimeout(p.timer);
    [p.x, p.y, p.a].forEach((s) => s.stop());
    pull.current = null;
  }, []);

  useEffect(
    () => () => {
      grip.current?.off();
      drop();
      printing.current?.cancel();
    },
    [drop],
  );

  // Out of the slot when it is paid, a fresh lip when it is not.
  const seen = useRef(paid);
  useLayoutEffect(() => {
    const el = paper.current;
    if (!el || seen.current === paid) return;
    seen.current = paid;
    sheet.current++;
    const still = prefersReducedMotion();
    printing.current?.cancel();
    if (paid) {
      el.style.transform = "none";
      if (still) {
        printing.current = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
        return;
      }
      const { frames, duration } = feed(el);
      printing.current = el.animate(frames, { duration });
      return;
    }
    // The old receipt leaves as a copy, while new paper comes up behind it.
    if (!still && ghosts.current) {
      const copy = el.cloneNode(true) as HTMLElement;
      copy.style.position = "absolute";
      copy.style.inset = "auto 0 0";
      ghosts.current.replaceChildren(copy);
      const at = el.style.transform === "none" ? "" : el.style.transform;
      copy.animate([{ transform: `${at} translateY(0)`, opacity: 1 }, { transform: `${at} translateY(-28px)`, opacity: 0 }], { duration: 240, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).onfinish = () => copy.remove();
    }
    grip.current?.off();
    drop();
    el.style.transform = LIP_AT;
    if (!still) printing.current = el.animate([{ transform: "translateY(100%)" }, { transform: LIP_AT }], { duration: 320, delay: 160, fill: "backwards", easing: "cubic-bezier(.22,1,.36,1)" });
  }, [paid, drop]);

  // Refused: the paper jerks in the slot and stays.
  useEffect(() => {
    if (status !== "failed" || prefersReducedMotion()) return;
    const at = (y: number) => ({ transform: `${LIP_AT} translateY(${y}px)` });
    const a = paper.current?.animate([at(0), at(-7), at(4), at(-3), at(0)], { duration: 300, easing: "ease-out" });
    return () => a?.cancel();
  }, [status]);

  useLayoutEffect(() => {
    busy.current = false;
  }, [own]);

  // What had the focus may just have gone, or been locked with the order: go on to the first way of keeping it, or the button.
  useLayoutEffect(() => {
    const at = document.activeElement;
    if (!inside.current || (at !== document.body && !order.current?.contains(at))) return;
    if (at !== document.body && status !== "paying" && status !== "paid") return;
    (foot.current?.querySelector("button") ?? button.current)?.focus({ preventScroll: true });
  }, [status, torn]);

  const cameOff = () => {
    setTorn(true);
    setSaid("");
    onTear?.(data);
  };

  const tear = () => {
    if (!paid || torn || pull.current?.loose) return;
    printing.current?.finish();
    const p = springs();
    grip.current?.off();
    p.side = 1;
    p.loose = true;
    if (prefersReducedMotion()) {
      lay();
    } else {
      p.a.set(-5);
      p.timer = window.setTimeout(() => lay(-420), 130);
    }
    cameOff();
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = paper.current;
    if (!paid || torn || grip.current || e.button !== 0 || !el) return;
    printing.current?.finish();
    const box = el.getBoundingClientRect();
    const k = layoutScale(el.parentElement!);
    const p = springs();
    p.side = e.clientX > box.left + box.width / 2 ? 1 : -1;
    el.setPointerCapture(e.pointerId);
    el.style.cursor = "grabbing";
    const at = { x: e.clientX, y: e.clientY };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = (ev.clientX - at.x) / k.x;
      const dy = (ev.clientY - at.y) / k.y;
      const far = Math.hypot(dx, dy);
      if (!p.loose) {
        // The near corner lifts and the tear runs to the far one.
        p.a.set(-p.side * 7 * Math.tanh(far / 75));
        if (far < TEAR_AT) return;
        p.loose = true;
        cameOff();
      }
      p.x.set(dx);
      p.y.set(dy);
      p.a.set(Math.max(-14, Math.min(14, dx * 0.05 - p.side * 4)));
    };
    const end = () => {
      grip.current?.off();
      if (p.loose) lay();
      else p.a.set(0);
    };
    const up = (ev: PointerEvent) => ev.pointerId === e.pointerId && end();
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      end();
    };
    const off = () => {
      grip.current = null;
      el.style.cursor = "";
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", end);
      window.removeEventListener("keydown", key, true);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", end);
    window.addEventListener("keydown", key, true);
    grip.current = { id: e.pointerId, x: at.x, y: at.y, off };
  };

  const locked = status === "paying" || paid;
  // Off only while it can be pressed: a button that is disabled as it works would drop the focus.
  const blocked = !locked && (disabled || empty);
  const pay = async () => {
    if (locked || blocked || busy.current) return;
    busy.current = true;
    const mine = statusProp === undefined;
    const to = (next: ReceiptPrinterStatus, reason?: string) => {
      setOwn({ status: next, reason });
      onStatusChange?.(next);
    };
    let result: unknown;
    try {
      result = onPay?.();
      if (waits(result)) {
        if (mine) to("paying");
        result = await result;
      }
    } catch (err) {
      result = (err instanceof Error && err.message) || false;
    }
    if (!mine) setOwn((o) => ({ ...o }));
    else if (result === false || typeof result === "string") to("failed", result || undefined);
    else to("paid");
  };

  const keepIt = async (how: ReceiptKeep) => {
    if (kept?.state === "busy") return;
    const of = sheet.current;
    setKept({ how, state: "busy" });
    setSaid("");
    try {
      if (onKeep) await onKeep(how, data);
      else if (how === "copy") await writeClipboard(data.text);
      else if (how === "print") await printText(data.text, `${labels.receipt}, ${data.merchant}`);
      else downloadText(data.text, `${`${labels.receipt} ${shown.code ?? data.merchant}`.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join("-") ?? "receipt"}.txt`);
      if (of !== sheet.current) return;
      setKept({ how, state: "done" });
      setSaid(how === "copy" ? labels.copied : how === "print" ? labels.printed : labels.downloaded);
    } catch (err) {
      if (of !== sheet.current) return;
      setKept({ how, state: "error" });
      setSaid((onKeep && err instanceof Error && err.message) || labels.keepFailed);
    }
  };

  const reason = error ?? own.reason ?? labels.failed;
  const name = status === "paying" ? labels.paying : paid ? labels.paid(data.totalText) : status === "failed" ? labels.retry(data.totalText) : labels.pay(data.totalText);
  const rule = <div className="my-2.5 border-t border-dashed border-current opacity-35" />;
  const row = "flex items-baseline justify-between gap-4";

  return (
    <div data-slot="receipt-printer" data-status={status} data-torn={torn || undefined} onFocus={() => void (inside.current = true)} onBlur={(e) => void (inside.current = e.currentTarget.contains(e.relatedTarget))} className={cn("w-full min-w-0 [--su-paper-ink:var(--foreground)] [--su-paper:color-mix(in_oklab,var(--foreground)_3%,var(--card))] dark:[--su-paper-ink:var(--background)] dark:[--su-paper:color-mix(in_oklab,var(--foreground)_90%,var(--background))]", className)} style={style}>
      <div className="relative z-10 -mb-[9px] grid grid-cols-[minmax(0,1fr)]">
        {children !== undefined && (
          <div ref={order} inert={locked} className={cn("[grid-area:1/1] transition-opacity duration-300 motion-reduce:transition-none", paid && "opacity-0 duration-[1500ms] ease-in")} style={{ paddingBottom: LIP + 6 }}>
            {children}
          </div>
        )}
        {/* Cut off at the slot while it hangs in it, free once it is torn. */}
        <div className={cn("pointer-events-none relative mx-3 self-end [grid-area:1/1] sm:mx-5", !torn && "[clip-path:inset(-80px_-80px_0_-80px)]")} style={{ height: reserve || paid ? undefined : LIP }}>
          <div aria-hidden="true" className={cn("absolute inset-x-0 bottom-0 h-[7px] bg-(--su-paper)", !paid && "hidden")} style={{ mask: teeth("top") }} />
          <div ref={ghosts} aria-hidden="true" inert />
          <div
            ref={paper}
            inert={!paid}
            aria-hidden={!paid || undefined}
            onPointerDown={onPointerDown}
            // The text can be selected once it is torn off, but the pull that tears it must not start a selection.
            onMouseDown={(e) => paid && !torn && e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            className={cn("relative will-change-transform [filter:drop-shadow(0_0_1px_rgb(0_0_0/.4))_drop-shadow(0_2px_5px_rgb(0_0_0/.14))]", !(reserve || paid) && "absolute inset-x-0 bottom-0", torn && "[filter:drop-shadow(0_0_1px_rgb(0_0_0/.4))_drop-shadow(0_10px_16px_rgb(0_0_0/.2))]", paid && !torn && "pointer-events-auto cursor-grab touch-pan-y select-none", torn && "pointer-events-auto")}
            style={{ transform: first ? undefined : LIP_AT }}
          >
            <article aria-label={labels.receipt} className="forced-colors:border-x bg-(--su-paper) px-4 pt-[17px] pb-5 font-mono text-[11.5px] leading-[18px] text-(--su-paper-ink) sm:px-5" style={TEETH}>
              <p data-su-line="" className="truncate text-center font-sans text-[13px] font-semibold tracking-[-0.005em]">
                {data.merchant}
              </p>
              {data.details.length > 0 && (
                <dl className="mt-2.5">
                  {data.details.map((d, i) => (
                    <div key={i} data-su-line="" className={row}>
                      <dt className="min-w-0 break-words opacity-70">{d.label}</dt>
                      <dd className="min-w-0 text-end break-words"><bdi>{d.value}</bdi></dd>
                    </div>
                  ))}
                </dl>
              )}
              {rule}
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
                {data.lines.map((l) => (
                  <li key={l.id} data-su-line="" className={row}>
                    <span className="min-w-0 break-words">
                      {(l.quantity ?? 1) !== 1 && <span className="tabular-nums">{shown.format.count(l.quantity!)} × </span>}
                      <bdi>{l.name}</bdi>
                      {l.detail && <bdi className="block opacity-70">{l.detail}</bdi>}
                    </span>
                    <bdi className="flex-none tabular-nums">{shown.format.money(lineTotal(l))}</bdi>
                  </li>
                ))}
              </ul>
              {rule}
              <dl>
                {data.adjustments.length > 0 && (
                  <>
                    <div data-su-line="" className={row}>
                      <dt>{labels.subtotal}</dt>
                      <dd className="tabular-nums"><bdi>{shown.format.money(data.subtotal)}</bdi></dd>
                    </div>
                    {data.adjustments.map((a) => (
                      <div key={a.id} data-su-line="" className={row}>
                        <dt className="min-w-0 break-words">{a.label}</dt>
                        <dd className="tabular-nums"><bdi>{shown.format.money(a.amount)}</bdi></dd>
                      </div>
                    ))}
                  </>
                )}
                <div data-su-line="" className={cn(row, "mt-1.5 font-sans text-[15px] leading-6 font-semibold")}>
                  <dt>{labels.total}</dt>
                  <dd className="tabular-nums"><bdi>{data.totalText}</bdi></dd>
                </div>
              </dl>
              {shown.code && (
                <div data-su-line="" className="mt-3 text-center">
                  <svg aria-hidden="true" viewBox="0 0 160 22" preserveAspectRatio="none" className="h-7 w-full fill-current" shapeRendering="crispEdges">
                    {bars(shown.code).map((b) => (
                      <rect key={b.x} x={b.x} width={b.w} height="22" />
                    ))}
                  </svg>
                  <span className="text-[10.5px] tracking-[0.16em]">{shown.code}</span>
                </div>
              )}
              {shown.note && (
                <p data-su-line="" className="mt-2 text-center break-words opacity-70">
                  {shown.note}
                </p>
              )}
            </article>
          </div>
        </div>
      </div>

      <button
        ref={button}
        type="button"
        onClick={() => void pay()}
        // A key held down is one press, also when the payment is refused meanwhile.
        onKeyDown={(e) => e.repeat && e.key === "Enter" && e.preventDefault()}
        disabled={blocked}
        aria-disabled={locked || undefined}
        aria-busy={status === "paying" || undefined}
        className={cn(
          "relative flex h-[58px] w-full forced-colors:border items-center justify-center gap-2 rounded-[min(14px,calc(var(--radius,1rem)*99))] px-5 pt-3 text-[15px] font-medium tracking-[-0.005em] tabular-nums select-none",
          "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] shadow-[inset_0_1px_0_rgb(255_255_255/.16),0_1px_2px_rgb(0_0_0/.16),0_6px_14px_-6px_rgb(0_0_0/.3)]",
          "transition-[background-color,opacity] duration-(--su-dur-fast) disabled:cursor-not-allowed disabled:opacity-50",
          locked ? "cursor-default" : "cursor-pointer not-disabled:hover:bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_90%,var(--background))]",
          focusRing,
        )}
      >
        {/* The slot the paper comes out of, and the cutter's teeth along it. */}
        <span aria-hidden="true" className="absolute inset-x-2 top-[6px] h-[6px] rounded-full bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_45%,black)] shadow-[inset_0_1px_2px_rgb(0_0_0/.6),0_1px_0_rgb(255_255_255/.14)] sm:inset-x-3.5" />
        {status === "paying" && <Spinner className="size-4" label="" />}
        {paid && (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        )}
        <span className="truncate">{name}</span>
      </button>

      <div ref={foot} className="mt-2.5 flex min-h-9 flex-wrap items-center justify-center gap-1.5 text-center text-[12.5px] text-muted-foreground pointer-coarse:min-h-11">
        {status === "failed" ? (
          <p className="text-balance text-red-700 dark:text-red-300">{reason}</p>
        ) : !paid ? (
          footer
        ) : !torn ? (
          <Button variant="secondary" onClick={tear}>
            {labels.tear}
          </Button>
        ) : (
          keep.map((how) => (
            <Button key={how} variant="secondary" loading={kept?.how === how && kept.state === "busy"} onClick={() => void keepIt(how)} icon={kept?.how === how && kept.state === "done" ? <Done /> : ICONS[how]}>
              {labels[how]}
            </Button>
          ))
        )}
        {kept?.state === "error" && torn && <p className="w-full text-red-700 dark:text-red-300">{said}</p>}
      </div>
      <p role="status" className="sr-only">
        {status === "paying" ? labels.paying : status === "failed" ? reason : paid ? said || (torn ? "" : labels.paid(data.totalText)) : ""}
      </p>
    </div>
  );
}

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const Done = () => icon("M3.5 8.5l3 3 6-7");
const ICONS: Record<ReceiptKeep, ReactNode> = {
  copy: icon("M6 5.5V4a1.5 1.5 0 0 1 1.5-1.5H12A1.5 1.5 0 0 1 13.5 4v4.5A1.5 1.5 0 0 1 12 10h-1.5M4 6h4.5A1.5 1.5 0 0 1 10 7.5V12a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 12V7.5A1.5 1.5 0 0 1 4 6Z"),
  print: icon("M4.5 6V2.5h7V6M4.5 11.5H3.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1h-1M4.5 9.5h7v4h-7Z"),
  download: icon("M8 2.5v7.5M5 7.5 8 10.5l3-3M3 13.5h10"),
};

export default ReceiptPrinter;
