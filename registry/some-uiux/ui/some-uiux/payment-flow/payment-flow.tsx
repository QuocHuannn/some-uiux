"use client";
/** @registry name="payment-flow" type="ui" title="Payment Flow" description="An explainer for card payments: the amount rides a rail from the customer through the gateway and card network to the issuer, the answer runs back, and at settlement the money follows into the merchant account minus the fee." */

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, CreditCard, Landmark, Network, ShieldCheck, Store, X } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { useStory } from "@/components/ui/some-uiux/illustration-story/use-story";
import { StepScrubber, type ScrubberStep } from "@/components/ui/some-uiux/illustration-story/step-scrubber";
import { paymentDurations, paymentFrame, type PaymentStop } from "./payment-flow-plan";

export interface PaymentFlowNode {
  /** One or two words. */
  label?: string;
  /** A short second line, e.g. "Fraud check". Hidden on narrow cards. */
  meta?: string;
  icon?: ReactNode;
}

export interface PaymentFlowProps {
  /** The charge. */
  amount?: number;
  /** What the gateway keeps at settlement; the merchant receives amount minus fee. */
  fee?: number;
  /** Merchant balance before this payout. */
  balance?: number;
  /** ISO currency code. */
  currency?: string;
  /** Locale for money. Pass a fixed one, or server and client output can differ. */
  locale?: string;
  /** "declined" ends the story at the issuer and nothing settles. */
  outcome?: "approved" | "declined";
  /** Why the issuer declined, in the caption and description. */
  declineReason?: string;
  /** Authorisation time the header counts to, in ms. */
  authorizationMs?: number;
  /** Overrides per stop. */
  nodes?: Partial<Record<PaymentStop, PaymentFlowNode>>;
  /** Heading. */
  title?: string;
  /** Key for the two rails; null hides it. */
  legend?: { authorization: string; settlement: string } | null;
  /** Pace multiplier; 0 holds the frame. */
  speed?: number;
  /** Holds the story where it is. */
  paused?: boolean;
  /** Starts once half the card is on screen. With reduced motion it shows the settled payout and waits. */
  autoPlay?: boolean;
  /** Starts over after the payout. */
  loop?: boolean;
  /** Shows the step scrubber and caption. */
  controls?: boolean;
  /** Accessible description of the drawing; built from the amounts and stops when left out. */
  label?: string;
  className?: string;
  /** --su-payment-accent sets the moving amount and lit rails (default --chart-1). */
  style?: CSSProperties;
}

const STOPS: PaymentStop[] = ["customer", "gateway", "network", "issuer"];
const DEFAULT_NODES: Record<PaymentStop, Required<PaymentFlowNode>> = {
  customer: { label: "Customer", meta: "Online checkout", icon: <CreditCard /> },
  gateway: { label: "Gateway", meta: "Fraud check", icon: <ShieldCheck /> },
  network: { label: "Card network", meta: "Card scheme", icon: <Network /> },
  issuer: { label: "Issuer", meta: "Customer's bank", icon: <Landmark /> },
  merchant: { label: "Merchant account", meta: "Balance", icon: <Store /> },
};

interface Geo {
  w: number;
  h: number;
  /** Ports under the four top cards, on the request rail. */
  ports: { x: number; y: number }[];
  /** Settlement rail: issuer port, down, left, down into the account. */
  settle: { x: number; y: number }[];
}

/** Lengths along a polyline, for even travel and dash offsets. */
function measure(pts: { x: number; y: number }[]) {
  const acc = [0];
  for (let i = 1; i < pts.length; i += 1) acc.push(acc[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  return acc;
}

function pointOn(pts: { x: number; y: number }[], acc: number[], t: number) {
  const total = acc[acc.length - 1] ?? 0;
  const d = Math.min(1, Math.max(0, t)) * total;
  let i = 1;
  while (i < acc.length - 1 && acc[i]! < d) i += 1;
  const a = pts[i - 1]!;
  const b = pts[i] ?? a;
  const seg = acc[i]! - acc[i - 1]!;
  const k = seg > 0 ? (d - acc[i - 1]!) / seg : 0;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

const pathOf = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

/** Sets a text node or attribute only when it changed. */
function setText(el: Element | null | undefined, v: string) {
  if (el && el.textContent !== v) el.textContent = v;
}
function setAttr(el: Element | null | undefined, k: string, v: string) {
  if (el && el.getAttribute(k) !== v) el.setAttribute(k, v);
}

export function PaymentFlow({
  amount = 18.4,
  fee = 0.53,
  balance = 2316.75,
  currency = "EUR",
  locale = "en-IE",
  outcome = "approved",
  declineReason = "insufficient funds",
  authorizationMs = 740,
  nodes,
  title = "Card payment",
  legend = { authorization: "Authorisation, in seconds", settlement: "Settlement, a day or two later" },
  speed = 1,
  paused = false,
  autoPlay = true,
  loop = true,
  controls = true,
  label,
  className,
  style,
}: PaymentFlowProps) {
  const approved = outcome !== "declined";
  const money = useMemo(() => new Intl.NumberFormat(locale, { style: "currency", currency }), [locale, currency]);
  const net = Math.max(0, amount - fee);
  const authTime = `${(authorizationMs / 1000).toFixed(2)}\u00a0s`;
  const text = useMemo(() => ({ amount: money.format(amount), net: money.format(net), fee: money.format(fee), authTime, approved, declineReason }), [money, amount, net, fee, authTime, approved, declineReason]);
  const node = (k: PaymentStop) => ({ ...DEFAULT_NODES[k], ...nodes?.[k] });
  // In running text the default names read lowercase ("the gateway"); your own names are kept as written.
  const inText = (k: PaymentStop) => (nodes?.[k]?.label ? nodes[k]!.label! : DEFAULT_NODES[k].label.toLowerCase());
  const names = { customer: inText("customer"), gateway: inText("gateway"), network: inText("network"), issuer: inText("issuer"), merchant: inText("merchant") };

  const steps: ScrubberStep[] = [
    { label: "Checkout", text: `The ${names.customer} pays ${text.amount} online with a card.` },
    { label: node("gateway").label, text: "The gateway scores the payment for fraud, then passes it on." },
    { label: node("network").label, text: "The card network looks up which bank issued the card." },
    { label: node("issuer").label, text: approved ? "The issuer checks the account and authorises the amount." : `The issuer checks the account and declines: ${declineReason}.` },
    { label: "Reply", text: approved ? `The answer runs back; checkout confirms in ${authTime}.` : "The decline runs back, and checkout asks for another card." },
    { label: approved ? "Payout" : "No payout", text: approved ? `At settlement the money follows, minus a ${text.fee} fee.` : "No money moves, so there is nothing to settle." },
  ];
  const description =
    label ??
    (approved
      ? `${title}. A ${text.amount} card payment goes from the ${names.customer} to the ${names.gateway}, which checks it for fraud, over the ${names.network} to the ${names.issuer}, which authorises it. The answer is back in ${authTime}. At settlement the money travels the other way, the gateway keeps ${text.fee} and ${text.net} reaches the ${names.merchant}.`
      : `${title}. A ${text.amount} card payment goes from the ${names.customer} through the ${names.gateway} and ${names.network} to the ${names.issuer}, which declines it: ${declineReason}. The decline runs back and no money settles.`);

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  /** Cards and status lines by stop, collected once the stage mounts. */
  const els = useRef<{ card: Partial<Record<PaymentStop, HTMLElement>>; status: Partial<Record<PaymentStop, HTMLElement>> }>({ card: {}, status: {} });
  const chip = useRef<HTMLSpanElement>(null);
  const chipText = useRef<HTMLSpanElement>(null);
  const litAuth = useRef<SVGPathElement>(null);
  const litReply = useRef<SVGPathElement>(null);
  const litSettle = useRef<SVGPathElement>(null);
  const clockText = useRef<HTMLSpanElement>(null);
  const balanceText = useRef<HTMLSpanElement>(null);
  const [geo, setGeo] = useState<Geo | null>(null);

  // Rails are laid out in pixels from the measured cards.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    for (const c of el.querySelectorAll<HTMLElement>("[data-stop]")) {
      const k = c.dataset.stop as PaymentStop;
      els.current.card[k] = c;
      const st = c.querySelector<HTMLElement>("[data-status]");
      if (st) els.current.status[k] = st;
    }
    const read = () => {
      const box = el.getBoundingClientRect();
      const tops = STOPS.map((k) => els.current.card[k]?.getBoundingClientRect());
      const m = els.current.card.merchant?.getBoundingClientRect();
      if (tops.some((r) => !r) || !m) return;
      const y = Math.max(...tops.map((r) => r!.bottom)) - box.top + 16;
      const ports = tops.map((r) => ({ x: r!.left + r!.width / 2 - box.left, y }));
      const ys = m.top - box.top - 18;
      const p0 = ports[0]!;
      const p3 = ports[3]!;
      const settle = [p3, { x: p3.x, y: ys }, { x: p0.x, y: ys }, { x: p0.x, y: m.top - box.top }];
      setGeo((g) => (g && g.w === box.width && g.h === box.height && g.ports.every((p, i) => p.x === ports[i]!.x && p.y === ports[i]!.y) && g.settle[3]!.y === settle[3]!.y ? g : { w: box.width, h: box.height, ports, settle }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rails = useMemo(() => {
    if (!geo) return null;
    const auth = geo.ports;
    const reply = [...geo.ports].reverse();
    const authAcc = measure(auth);
    const settleAcc = measure(geo.settle);
    const settleTotal = settleAcc[settleAcc.length - 1] || 1;
    // Waypoints sit where the rail passes under the network and the gateway.
    const yRail = geo.settle[1]!.y;
    const along = (x: number) => (settleAcc[1]! + geo.settle[1]!.x - x) / settleTotal;
    const marks = { network: along(geo.ports[2]!.x), gateway: along(geo.ports[1]!.x) };
    return { auth, reply, authAcc, replyAcc: measure(reply), settle: geo.settle, settleAcc, marks, yRail };
  }, [geo]);

  const durations = useMemo(() => paymentDurations(approved), [approved]);
  const starts = useMemo(() => {
    const out: number[] = [];
    for (let i = 0, t = 0; i < durations.length; t += durations[i]!, i += 1) out.push(t);
    return out;
  }, [durations]);

  const draw = useCallback(
    (at: number) => {
      const marks = rails?.marks ?? { network: 0.3, gateway: 0.55 };
      const f = paymentFrame(at, starts, text, marks);
      for (const k of [...STOPS, "merchant"] as PaymentStop[]) {
        const el = els.current.status[k];
        const s = f.status[k];
        setText(el?.lastElementChild, s.text);
        setAttr(el, "data-tone", s.tone);
      }
      setText(clockText.current, f.clock <= 0 ? "Waiting" : f.clock < 1 ? `Authorising ${((authorizationMs * f.clock) / 1000).toFixed(2)}\u00a0s` : approved ? `Authorised in ${authTime}` : `Declined in ${authTime}`);
      setText(balanceText.current, money.format(balance + net * f.payout));
      for (const k of [...STOPS, "merchant"] as PaymentStop[]) setAttr(els.current.card[k], "data-on", String(f.active === k));
      if (!rails) return;
      for (const [el, v] of [[litAuth.current, f.lit.auth], [litReply.current, f.lit.reply], [litSettle.current, f.lit.settle]] as const) setAttr(el, "stroke-dashoffset", (1 - v).toFixed(4));
      const c = chip.current;
      if (!c) return;
      if (!f.chip) {
        c.style.opacity = "0";
        return;
      }
      const p = f.chip.rail === "auth" ? pointOn(rails.auth, rails.authAcc, f.chip.t) : f.chip.rail === "reply" ? pointOn(rails.reply, rails.replyAcc, f.chip.t) : pointOn(rails.settle, rails.settleAcc, f.chip.t);
      c.style.opacity = f.chip.opacity.toFixed(3);
      c.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%) scale(${f.chip.scale.toFixed(3)})`;
      setAttr(c, "data-tone", f.chip.tone);
      setText(chipText.current, f.chip.text);
    },
    [rails, starts, text, authorizationMs, approved, authTime, money, balance, net],
  );

  const story = useStory({ root, durations, draw, speed, paused, autoPlay, loop });

  /** A stop. Narrow top cards stack the icon over a two-line name; the account card always reads in a row. */
  const card = (k: PaymentStop, extra?: ReactNode) => {
    const n = node(k);
    const row = Boolean(extra);
    return (
      <div
        key={k}
        data-stop={k}
        className="relative flex min-w-0 flex-col gap-1.5 rounded-[10px] bg-card p-2 shadow-[0_0_0_1px_var(--border)] transition-shadow duration-(--su-dur-slow) data-[on=true]:shadow-[0_0_0_1.5px_var(--su-payment-accent)] @min-[600px]:p-3 motion-reduce:transition-none"
      >
        <span className={cn("flex min-w-0 gap-2", row ? "items-center" : "flex-col items-start gap-1.5 @min-[600px]:flex-row @min-[600px]:items-center @min-[600px]:gap-2")}>
          <span aria-hidden="true" className="flex size-6 flex-none items-center justify-center rounded-[7px] bg-muted text-muted-foreground [&_svg]:size-3.5">
            {n.icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className={cn("block text-[12px] leading-4 font-medium @min-[440px]:text-[12.5px] @min-[600px]:truncate @min-[600px]:text-[13px]", row ? "truncate" : "line-clamp-2 min-h-8 hyphens-auto [overflow-wrap:break-word] @min-[600px]:min-h-0")}>{n.label}</span>
            <span className="hidden truncate text-[11.5px] leading-4 text-muted-foreground @min-[600px]:block">{n.meta}</span>
          </span>
          {extra}
        </span>
        <span
          data-status=""
          data-tone="idle"
          className={cn("group/st flex items-start gap-1.5 text-[11px] leading-4 @min-[440px]:text-[11.5px] @min-[600px]:min-h-4", row ? "min-h-4" : "min-h-8")}
        >
          <span className="mt-[5px] hidden size-1.5 flex-none rounded-full @min-[440px]:block bg-muted-foreground/50 transition-colors duration-(--su-dur) group-data-[tone=bad]/st:bg-destructive group-data-[tone=busy]/st:bg-(--su-payment-accent) group-data-[tone=ok]/st:bg-emerald-600 dark:group-data-[tone=ok]/st:bg-emerald-400" />
          <span className="line-clamp-2 min-w-0 text-foreground group-data-[tone=bad]/st:text-red-600 group-data-[tone=idle]/st:text-muted-foreground group-data-[tone=ok]/st:text-emerald-700 dark:group-data-[tone=bad]/st:text-red-400 dark:group-data-[tone=ok]/st:text-emerald-400" />
        </span>
      </div>
    );
  };

  return (
    <div
      ref={root}
      role="group"
      aria-label={title}
      data-su-ill="payment-flow"
      data-live={story.live}
      style={{ "--su-payment-accent": "var(--chart-1)", "--su-story-accent": "var(--su-payment-accent)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[760px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <div className="p-4 @min-[480px]:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[15px] font-semibold">{title}</h3>
          <span ref={clockText} aria-hidden="true" className="text-[12.5px] text-muted-foreground tabular-nums" />
        </div>

        <div ref={stage} role="img" aria-label={description} className="relative mt-4">
          <div className="grid grid-cols-4 gap-1.5 @min-[440px]:gap-2 @min-[600px]:gap-4">
            {STOPS.map((k) => card(k))}
          </div>
          {/* Room for the two rails */}
          <div className="h-[68px]" />
          <div className="grid grid-cols-4 gap-1.5 @min-[440px]:gap-2 @min-[600px]:gap-4">
            <div className="col-span-4 @min-[440px]:col-span-2">
              {card(
                "merchant",
                <span ref={balanceText} className="flex-none text-[15px] leading-5 font-semibold tabular-nums" />,
              )}
            </div>
            {legend && (
              <div aria-hidden="true" className="col-span-4 flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-[12px] leading-4 text-muted-foreground @min-[440px]:col-span-2 @min-[440px]:flex-col @min-[440px]:justify-center @min-[440px]:pt-0 @min-[440px]:pl-2">
                <span className="flex items-center gap-2">
                  <svg width="18" height="2" className="flex-none overflow-visible">
                    <line x1="0" x2="18" y1="1" y2="1" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                  {legend.authorization}
                </span>
                <span className="flex items-center gap-2">
                  <svg width="18" height="2" className="flex-none overflow-visible">
                    <line x1="0" x2="18" y1="1" y2="1" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 4" />
                  </svg>
                  {legend.settlement}
                </span>
              </div>
            )}
          </div>

          {geo && rails && (
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width={geo.w} height={geo.h}>
              {/* stems from each card down to the request rail */}
              {geo.ports.map((p, i) => (
                <line key={i} x1={p.x} x2={p.x} y1={p.y - 16} y2={p.y} stroke="var(--border)" strokeWidth={1.5} />
              ))}
              <path d={pathOf(rails.auth)} fill="none" stroke="var(--border)" strokeWidth={1.5} />
              <path d={pathOf(rails.settle)} fill="none" stroke="var(--border)" strokeWidth={1.5} strokeDasharray="3 4" />
              <path ref={litAuth} d={pathOf(rails.auth)} fill="none" stroke="var(--su-payment-accent)" strokeWidth={2} pathLength={1} strokeDasharray="1" strokeDashoffset="1" strokeLinecap="round" />
              <path ref={litReply} d={pathOf(rails.reply)} fill="none" className={approved ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-destructive"} strokeWidth={2} pathLength={1} strokeDasharray="1" strokeDashoffset="1" strokeLinecap="round" />
              <path ref={litSettle} d={pathOf(rails.settle)} fill="none" stroke="var(--su-payment-accent)" strokeWidth={2} pathLength={1} strokeDasharray="1" strokeDashoffset="1" strokeLinecap="round" />
              {geo.ports.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={3.5} className="fill-card stroke-muted-foreground" strokeWidth={1.5} />
              ))}
              {[geo.ports[2]!, geo.ports[1]!].map((p, i) => (
                <circle key={i} cx={p.x} cy={rails.yRail} r={3} className="fill-card stroke-muted-foreground" strokeWidth={1.5} />
              ))}
            </svg>
          )}
          <span ref={chip} aria-hidden="true" data-tone="amount" className="group/chip pointer-events-none absolute top-0 left-0 flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-[11.5px] leading-4 font-semibold whitespace-nowrap tabular-nums opacity-0 shadow-[0_0_0_1.5px_var(--su-payment-accent),0_2px_6px_-2px_color-mix(in_oklab,var(--foreground)_25%,transparent)] data-[tone=bad]:shadow-[0_0_0_1.5px_var(--destructive)] data-[tone=ok]:shadow-[0_0_0_1.5px_var(--color-emerald-600)]">
            <span className="hidden text-emerald-700 group-data-[tone=ok]/chip:inline-flex dark:text-emerald-400 [&_svg]:size-3">
              <Check />
            </span>
            <span className="hidden text-red-600 group-data-[tone=bad]/chip:inline-flex dark:text-red-400 [&_svg]:size-3">
              <X />
            </span>
            <span ref={chipText} />
          </span>
        </div>
      </div>
      {controls && (
        <div className="border-t border-border px-4 py-3 @min-[480px]:px-6">
          <StepScrubber
            steps={steps}
            step={story.step}
            playing={story.playing}
            onToggle={story.toggle}
            onStep={story.go}
            labels={{ play: "Play", pause: "Pause", group: "Payment steps" }}
            stepName={(i, n, l) => `Step ${i + 1} of ${n}: ${l}`}
          />
        </div>
      )}
    </div>
  );
}
