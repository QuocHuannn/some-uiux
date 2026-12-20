/** The payment story as a pure function of time: which chip is where, what each stop says, what is lit. */

export type PaymentStop = "customer" | "gateway" | "network" | "issuer" | "merchant";
export type PaymentTone = "idle" | "busy" | "ok" | "bad";

export interface PaymentStoryInput {
  amount: string;
  net: string;
  fee: string;
  /** Formatted authorisation time, e.g. "0.74 s". */
  authTime: string;
  approved: boolean;
  declineReason: string;
}

/** Step lengths in ms at speed 1. The last step ends on a short rest so the loop does not snap. */
export function paymentDurations(approved: boolean): number[] {
  return [1400, 2000, 1800, 2000, 2400, approved ? 4400 : 2600];
}

export interface PaymentFrame {
  /** Moving chip: which rail, how far along it (0–1), its text and tone; null when hidden. */
  chip: { rail: "auth" | "reply" | "settle"; t: number; text: string; tone: "amount" | "ok" | "bad"; opacity: number; scale: number } | null;
  status: Record<PaymentStop, { text: string; tone: PaymentTone }>;
  /** Lit share (0–1) of the request rail, the reply rail (from the issuer back) and the settlement rail. */
  lit: { auth: number; reply: number; settle: number };
  /** Authorisation time shown in the header, 0–1 of the total; 1 once the answer arrived. */
  clock: number;
  /** Payout counted into the balance, 0–1. */
  payout: number;
  /** The stop doing the work. */
  active: PaymentStop | null;
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const span = (e: number, from: number, to: number) => clamp01((e - from) / (to - from));

/** Settlement rail stops: the network waypoint, the gateway waypoint and the account, as shares of the rail. */
export interface SettleMarks {
  network: number;
  gateway: number;
}

export function paymentFrame(at: number, starts: readonly number[], d: PaymentStoryInput, marks: SettleMarks): PaymentFrame {
  let i = 0;
  while (i + 1 < starts.length && at >= starts[i + 1]!) i += 1;
  const e = at - (starts[i] ?? 0);
  const idle = { text: "Idle", tone: "idle" as PaymentTone };
  const status: PaymentFrame["status"] = {
    customer: { text: "Ready to pay", tone: "idle" },
    gateway: { ...idle },
    network: { ...idle },
    issuer: { ...idle },
    merchant: { text: "Next payout pending", tone: "idle" },
  };
  const lit = { auth: 0, reply: 0, settle: 0 };
  let chip: PaymentFrame["chip"] = null;
  let clock = 0;
  let payout = 0;
  let active: PaymentStop | null = null;
  const authStart = starts[1] ?? 0;
  const authEnd = (starts[4] ?? 0) + 1800;
  clock = clamp01((at - authStart) / (authEnd - authStart));

  // Request: the amount moves one stop per step, from the customer to the issuer.
  if (i <= 3) {
    status.customer = { text: `Paying ${d.amount}`, tone: "busy" };
    const from = Math.max(0, i - 1) / 3;
    const to = i / 3;
    const travel = i === 0 ? 1 : ease(span(e, 0, 700));
    const t = from + (to - from) * travel;
    lit.auth = t;
    chip = { rail: "auth", t, text: d.amount, tone: "amount", opacity: i === 0 ? span(e, 0, 260) : 1, scale: i === 0 ? 0.8 + 0.2 * ease(span(e, 0, 260)) : 1 };
    if (i >= 1) {
      const work = e >= 700;
      status.gateway = i === 1 ? (work ? (e >= 1400 ? { text: "Risk: low", tone: "ok" } : { text: "Scoring risk", tone: "busy" }) : idle) : { text: "Risk: low", tone: "ok" };
    }
    if (i >= 2) status.network = i === 2 ? (e >= 700 ? (e >= 1300 ? { text: "Forwarded", tone: "ok" } : { text: "Finding issuer", tone: "busy" }) : idle) : { text: "Forwarded", tone: "ok" };
    if (i === 3) status.issuer = e >= 700 ? (e >= 1500 ? (d.approved ? { text: "Authorised", tone: "ok" } : { text: "Declined", tone: "bad" }) : { text: "Checking account", tone: "busy" }) : idle;
    active = (["customer", "gateway", "network", "issuer"] as const)[i];
    return { chip, status, lit, clock, payout, active };
  }

  status.gateway = { text: "Risk: low", tone: "ok" };
  status.network = { text: "Forwarded", tone: "ok" };
  status.issuer = d.approved ? { text: "Authorised", tone: "ok" } : { text: "Declined", tone: "bad" };
  lit.auth = 1;

  // Reply: the answer runs back along the same rail.
  if (i === 4) {
    const t = ease(span(e, 0, 1800));
    lit.reply = t;
    status.customer = t >= 1 ? (d.approved ? { text: `Paid in ${d.authTime}`, tone: "ok" } : { text: "Card declined", tone: "bad" }) : { text: "Waiting for answer", tone: "busy" };
    chip = { rail: "reply", t, text: d.approved ? "Authorised" : "Declined", tone: d.approved ? "ok" : "bad", opacity: 1 - span(e, 2000, 2300), scale: 1 };
    active = t >= 1 ? "customer" : "issuer";
    return { chip, status, lit, clock, payout, active };
  }

  lit.reply = 1;
  status.customer = d.approved ? { text: `Paid in ${d.authTime}`, tone: "ok" } : { text: "Card declined", tone: "bad" };

  if (!d.approved) {
    status.gateway = { text: "Asks for retry", tone: "idle" };
    status.merchant = { text: "Nothing to settle", tone: "idle" };
    active = "merchant";
    return { chip, status, lit, clock, payout, active };
  }

  // Payout: the money follows at settlement and loses the fee at the gateway.
  const leg1 = ease(span(e, 300, 1500));
  const leg2 = ease(span(e, 2200, 3300));
  const t = leg1 * marks.gateway + leg2 * (1 - marks.gateway);
  lit.settle = t;
  const fee = e >= 1700;
  status.issuer = e >= 300 ? { text: "Funds sent", tone: "ok" } : status.issuer;
  status.network = t >= marks.network ? { text: "Funds passed on", tone: "ok" } : e >= 300 ? { text: "Clearing", tone: "busy" } : status.network;
  status.gateway = fee ? { text: `Fee ${d.fee}`, tone: "ok" } : t >= marks.gateway - 0.001 && e >= 1500 ? { text: "Taking fee", tone: "busy" } : status.gateway;
  payout = ease(span(e, 3300, 4000));
  status.merchant = payout > 0 ? { text: `+${d.net} paid out`, tone: "ok" } : e >= 300 ? { text: "Payout on its way", tone: "busy" } : status.merchant;
  chip = { rail: "settle", t, text: fee ? d.net : d.amount, tone: "amount", opacity: span(e, 0, 260) * (1 - span(e, 3300, 3560)), scale: 0.8 + 0.2 * ease(span(e, 0, 260)) };
  active = e < 1500 ? "network" : e < 2200 ? "gateway" : "merchant";
  return { chip, status, lit, clock, payout, active };
}
