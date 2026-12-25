"use client";
/**
 * Seat Manager: the seats part of a team billing page. A row of avatars and a seat meter show who holds a seat
 * (members, pending invites) against the seats paid for; a stepper changes the paid count while the charge for today
 * (prorated by the days left) and the next invoice roll to their new values; a confirm step names the amount before
 * anything is charged. Pending invites can be sent again or withdrawn with an undo window, and a full workspace says
 * so with a one-press Add a seat.
 *
 * Footer phases: idle → confirm → saving → done | error. Requests take an AbortSignal and are aborted on unmount;
 * the timers are cleared too, and an invite whose undo window is still open is withdrawn at once. With no handlers the card plays a short loop (add a seat,
 * pay, resend the invite, start over) while it is on screen in a visible tab; any press, key or focus inside the card
 * ends the loop for good, and the loop never announces anything.
 */

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, mergeRows, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, RowShell, SwapText, useMotionList } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Spinner } from "../spinner";
import { ShimmerText } from "../text-animation/shimmer-text";
import { money, quoteSeats, SAMPLE_INVITES, SAMPLE_MEMBERS, SAMPLE_PERIOD, SAMPLE_PLAN, SAMPLE_TODAY, shortDate, type BillingPeriod, type SeatInvite, type SeatMember, type SeatPlan, type SeatQuote } from "./seat-manager-data";

export type { BillingPeriod, SeatInvite, SeatMember, SeatPlan, SeatQuote } from "./seat-manager-data";
export { quoteSeats } from "./seat-manager-data";

export type SeatPhase = "idle" | "confirm" | "saving" | "done" | "error";

export interface SeatManagerProps {
  workspace?: string;
  plan?: SeatPlan;
  /** Seats paid for now. After a successful change the card keeps the new count. */
  purchased?: number;
  /** People holding a seat; avatars appear for up to four of them. */
  members?: SeatMember[];
  /** Total people when `members` is only the few you want as avatars. */
  memberCount?: number;
  /** Pending invites; each holds a seat until accepted or withdrawn. */
  invites?: SeatInvite[];
  period?: BillingPeriod;
  /**
   * The day proration counts from. Pass it from the server so both renders agree. Omitted with the sample period it is
   * the sample day; omitted with your own period it is the browser's local day (the server render counts from the
   * period start until hydration).
   */
  today?: string | Date;
  /** The card on file, named in the footer. null hides it. */
  card?: { label?: string; last4: string } | null;
  /** Where the receipt goes, named once a change lands. */
  receiptEmail?: string;
  /** Applies a change. Reject with an Error whose message is a full sentence; it is shown with Try again. */
  onUpdateSeats?: (quote: SeatQuote, signal: AbortSignal) => Promise<void>;
  onResendInvite?: (invite: SeatInvite, signal: AbortSignal) => Promise<void>;
  /** Fires once Undo expires, or when the card goes away before that. A rejected promise restores the invite row. */
  onRevokeInvite?: (invite: SeatInvite, signal: AbortSignal) => Promise<void>;
  /** Seconds Undo stays after withdrawing an invite. Default 4. */
  undoSeconds?: number;
  onQuoteChange?: (quote: SeatQuote) => void;
  onSeatsChange?: (seats: number, quote: SeatQuote) => void;
  onPhaseChange?: (phase: SeatPhase) => void;
  /** The looping demo. Default: on for the sample when no handler is passed (never under reduced motion). */
  autoPlay?: boolean;
  className?: string;
}

type InviteRow = SeatInvite & { status?: "sending" | "sent" | "withdrawn" };
type Kind = "member" | "invite" | "open" | "adding" | "removing";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Minus = () => (
  <svg {...S} className="size-4">
    <path d="M3.5 8h9" />
  </svg>
);
const Plus = () => (
  <svg {...S} className="size-4">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const CheckCircle = ({ className = "size-4" }: { className?: string }) => (
  <svg {...S} className={className}>
    <circle cx="8" cy="8" r="6" />
    <path d="m5.5 8.25 1.75 1.75 3.25-3.5" />
  </svg>
);
const Alert = ({ className = "size-4" }: { className?: string }) => (
  <svg {...S} className={className}>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.25M8 10.75v.25" />
  </svg>
);
const Mail = () => (
  <svg {...S} className="size-4">
    <rect x="2" y="3.5" width="12" height="9" rx="1.75" />
    <path d="m2.5 4.5 5.5 4 5.5-4" />
  </svg>
);
const CardGlyph = () => (
  <svg {...S} className="size-4">
    <rect x="1.75" y="3.5" width="12.5" height="9" rx="1.75" />
    <path d="M1.75 6.5h12.5M4.25 10h2.5" />
  </svg>
);

const KIND_CELL: Record<Kind, string> = {
  member: "bg-foreground/80",
  invite: "bg-foreground/30",
  open: "shadow-[inset_0_0_0_1px_var(--border)]",
  adding: "bg-primary/15 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_70%,transparent)] origin-left animate-[su-seat-manager-grow_240ms_var(--su-ease-out)_both] motion-reduce:animate-none",
  removing: "bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--destructive)_35%,transparent)_0_2px,transparent_2px_5px)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--destructive)_55%,transparent)]",
};
const KIND_SWATCH: Record<Kind, string> = {
  member: "bg-foreground/80",
  invite: "bg-foreground/30",
  open: "shadow-[inset_0_0_0_1px_var(--border)]",
  adding: "bg-primary/15 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_70%,transparent)]",
  removing: "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--destructive)_55%,transparent)]",
};
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** A second press within this window of a control swap (Review → Pay, Withdraw ↔ Undo) is the same double click. */
const SWAP_GUARD_MS = 500;
const noSubscribe = () => () => {};
/** The browser's local calendar day as ISO; a string, so the snapshot stays equal all day. */
const localIsoDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const noDay = () => null;

const NO_PLAN: SeatPlan = { name: "", seatPrice: 0 };
const NO_PERIOD: BillingPeriod = { start: "2026-01-01", end: "2026-02-01" };

export function SeatManager(props: SeatManagerProps) {
  // The sample workspace shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { workspace: "Fernhill Labs", plan: SAMPLE_PLAN, purchased: 8, members: SAMPLE_MEMBERS, memberCount: undefined, invites: SAMPLE_INVITES, period: SAMPLE_PERIOD, card: { last4: "0019" }, receiptEmail: "billing@fernhill.example" });
  return <Manager key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function Manager({ data, sample }: { data: SeatManagerProps; sample: boolean }) {
  const {
    workspace,
    plan = NO_PLAN,
    purchased: initialPurchased = 0,
    members = NONE,
    memberCount,
    invites: initialInvites = NONE,
    period = NO_PERIOD,
    today: todayProp,
    card,
    receiptEmail,
    onUpdateSeats,
    onResendInvite,
    onRevokeInvite,
    undoSeconds = 4,
    onQuoteChange,
    onSeatsChange,
    onPhaseChange,
    autoPlay,
    className,
  } = data;
  const uid = useId();
  const currency = plan.currency ?? "USD";
  const limit = plan.seatLimit ?? 50;
  const people = memberCount ?? members.length;
  // What cannot be known without a prop is not shown: seats without a count, prices without a plan and its dates.
  const hasSeats = data.purchased !== undefined;
  const counted = memberCount !== undefined || !!data.members;
  const priced = !!data.plan && !!data.period;

  const [purchased, setPurchased] = useState(initialPurchased);
  const [target, setTarget] = useState(initialPurchased);
  const [invites, setInvites] = useState<InviteRow[]>(initialInvites);
  const [phase, setPhaseState] = useState<SeatPhase>("idle");
  // Read by the hold-to-repeat interval, which outlives the render that started it.
  const phaseRef = useRef<SeatPhase>("idle");
  // When the confirm step opened and when an invite row last swapped Withdraw/Undo: a double press must not land on
  // the control that just took the same spot (Pay, Undo, Withdraw).
  const confirmAt = useRef(0);
  const swapAt = useRef(0);
  const localDay = useSyncExternalStore(noSubscribe, localIsoDay, noDay);
  const today = todayProp ?? (period === SAMPLE_PERIOD ? SAMPLE_TODAY : (localDay ?? period.start));
  const [error, setError] = useState("");
  const [hint, setHint] = useState<"min" | "max" | "same" | null>(null);
  const [say, setSay] = useState("");
  const [playing, setPlaying] = useState(true);
  const [step, setStep] = useState(0);

  const root = useRef<HTMLElement>(null);
  const spin = useRef<HTMLDivElement>(null);
  const updateBtn = useRef<HTMLButtonElement>(null);
  const payBtn = useRef<HTMLButtonElement>(null);
  const invitesHeading = useRef<HTMLHeadingElement>(null);
  const actionBtns = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef<string | null>(null);
  const controllers = useRef(new Set<AbortController>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const repeat = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const targetRef = useRef(target);
  // A subscription or invites that come after mount, or change outside, replace the ones here.
  const [given, setGiven] = useState({ purchased: initialPurchased, invites: initialInvites });
  if (given.purchased !== initialPurchased || given.invites !== initialInvites) {
    setGiven({ purchased: initialPurchased, invites: initialInvites });
    if (given.purchased !== initialPurchased) {
      setPurchased(initialPurchased);
      if (target === purchased) setTarget(initialPurchased);
    }
    // An invite that is being sent or withdrawn here stays so, or its Undo would go away under a timer that still runs.
    if (JSON.stringify(given.invites) !== JSON.stringify(initialInvites)) setInvites(mergeRows<InviteRow>(invites, given.invites, initialInvites, (mine, next) => ({ ...next, status: mine.status })));
  }
  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const simulated = !onUpdateSeats && !onResendInvite && !onRevokeInvite;
  const loop = (autoPlay ?? (sample && simulated)) && playing && !reduced;

  const liveInvites = invites.filter((i) => i.status !== "withdrawn");
  const held = people + liveInvites.length;
  const minSeats = Math.max(1, held);
  const quote = quoteSeats(purchased, target, plan, period, today);
  const open = Math.max(0, purchased - held);
  const renews = shortDate(quote.renewsOn);
  const atRenewal = data.period ? `on ${renews}` : "at the next renewal";
  const per = plan.interval === "year" ? "yr" : "mo";

  // Callbacks fire from the effects below, so a parent that stores them never updates during this render.
  const quoteKey = `${quote.from}-${quote.to}`;
  const lastQuote = useRef(quoteKey);
  useEffect(() => {
    if (lastQuote.current === quoteKey) return;
    lastQuote.current = quoteKey;
    onQuoteChange?.(quote);
    // quote is derived from quoteKey's inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey]);
  const setPhase = useCallback(
    (next: SeatPhase) => {
      phaseRef.current = next;
      setPhaseState(next);
      onPhaseChange?.(next);
    },
    [onPhaseChange],
  );

  // Focus goes to a named control after the render that mounts it, and only while focus is already inside the card.
  useEffect(() => {
    const key = pendingFocus.current;
    if (!key) return;
    pendingFocus.current = null;
    if (!root.current?.contains(document.activeElement) && document.activeElement !== document.body) return;
    const el = key === "update" ? updateBtn.current : key === "pay" || key === "retry" ? payBtn.current : key === "spin" ? spin.current : key === "invites" ? invitesHeading.current : actionBtns.current.get(key);
    el?.focus();
  });

  /** Invites that will be withdrawn when their undo window closes. */
  const waiting = useRef(new Map<string, InviteRow>());
  const revoke = useRef(onRevokeInvite);
  useEffect(() => {
    revoke.current = onRevokeInvite;
  });
  useEffect(() => {
    const all = controllers.current;
    const ts = timers.current;
    const withdrawn = waiting.current;
    const rep = repeat.current;
    return () => {
      all.forEach((c) => c.abort());
      ts.forEach(clearTimeout);
      // The person was told these are withdrawn; a card that goes away does not give the seats back.
      withdrawn.forEach(async (invite) => {
        try {
          await revoke.current?.(invite, new AbortController().signal);
          setInvites((now) => now.filter((i) => i.id !== invite.id));
        } catch {
          setInvites((now) => now.map((i) => (i.id === invite.id ? { ...i, status: undefined } : i)));
        }
      });
      withdrawn.clear();
      clearTimeout(rep.t);
      clearInterval(rep.i);
    };
  }, []);

  // A stand-in delay for the simulated requests, cleared with the other timers on unmount.
  const sleep = (key: string, ms: number) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    timers.current.set(key, setTimeout(resolve, ms));
    return promise;
  };

  const controller = () => {
    const c = new AbortController();
    controllers.current.add(c);
    return c;
  };

  const changeTo = (next: number, { auto = false } = {}) => {
    const clamped = Math.min(limit, Math.max(minSeats, next));
    if (next < minSeats) setHint("min");
    else if (next > limit) setHint("max");
    else setHint(null);
    if (clamped === targetRef.current) return;
    targetRef.current = clamped;
    setTarget(clamped);
    const now = phaseRef.current;
    if (now === "confirm" || now === "done" || now === "error") setPhase("idle");
    if (!auto && now === "confirm") pendingFocus.current = null;
  };

  const stopRepeat = () => {
    clearTimeout(repeat.current.t);
    clearInterval(repeat.current.i);
  };
  const startRepeat = (dir: 1 | -1) => {
    stopRepeat();
    changeTo(targetRef.current + dir);
    repeat.current.t = setTimeout(() => {
      repeat.current.i = setInterval(() => changeTo(targetRef.current + dir), 70);
    }, 380);
  };

  const spinKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (delta !== undefined) {
      e.preventDefault();
      changeTo(targetRef.current + delta);
    } else if (e.key === "Home") {
      e.preventDefault();
      changeTo(minSeats);
    } else if (e.key === "End") {
      e.preventDefault();
      changeTo(limit);
    }
  };

  const review = ({ auto = false } = {}) => {
    if (phase === "saving") return;
    if (targetRef.current === purchased) {
      setHint("same");
      return;
    }
    setHint(null);
    setPhase("confirm");
    if (!auto) pendingFocus.current = "pay";
  };

  const back = () => {
    setPhase("idle");
    pendingFocus.current = "update";
  };

  const pay = async ({ auto = false } = {}) => {
    if (phase === "saving") return;
    const q = quoteSeats(purchased, targetRef.current, plan, period, today);
    setPhase("saving");
    if (!auto) setSay(q.change > 0 ? `${priced ? `Paying ${money(q.chargeToday, currency)} for` : "Adding"} ${plural(q.change, "seat", "seats")}.` : `Removing ${plural(-q.change, "seat", "seats")}.`);
    const c = controller();
    try {
      if (onUpdateSeats) await onUpdateSeats(q, c.signal);
      else await sleep("pay", 1200);
      if (c.signal.aborted) return;
      setPurchased(q.to);
      setPhase("done");
      onSeatsChange?.(q.to, q);
      if (!auto) {
        setSay(`You now pay for ${plural(q.to, "seat", "seats")}.${simulated ? " Demo only: no card was charged." : ""}`);
        pendingFocus.current = "update";
      }
    } catch (e) {
      if (c.signal.aborted) return;
      setError(e instanceof Error && e.message ? e.message : "The change did not go through. Nothing was charged.");
      setPhase("error");
      if (!auto) {
        setSay("The seat change failed.");
        pendingFocus.current = "retry";
      }
    } finally {
      controllers.current.delete(c);
    }
  };

  const patchInvite = (id: string, next: Partial<InviteRow> | null) => setInvites((all) => (next ? all.map((i) => (i.id === id ? { ...i, ...next } : i)) : all.filter((i) => i.id !== id)));

  const resend = async (invite: InviteRow, { auto = false } = {}) => {
    if (invite.status === "sending") return;
    patchInvite(invite.id, { status: "sending" });
    const c = controller();
    try {
      if (onResendInvite) await onResendInvite(invite, c.signal);
      else await sleep(`send-${invite.id}`, 700);
      if (c.signal.aborted) return;
      patchInvite(invite.id, { status: "sent" });
      if (!auto) setSay(`Invite sent again to ${invite.email}.${simulated ? " Demo only: no email went out." : ""}`);
      timers.current.set(`sent-${invite.id}`, setTimeout(() => setInvites((all) => all.map((i) => (i.id === invite.id && i.status === "sent" ? { ...i, status: undefined } : i))), 2400));
    } catch (e) {
      if (c.signal.aborted) return;
      patchInvite(invite.id, { status: undefined });
      setSay(e instanceof Error && e.message ? e.message : `Could not send the invite to ${invite.email} again.`);
    } finally {
      controllers.current.delete(c);
    }
  };

  const withdraw = (invite: InviteRow) => {
    clearTimeout(timers.current.get(`sent-${invite.id}`));
    patchInvite(invite.id, { status: "withdrawn" });
    setSay(`Invite to ${invite.email} withdrawn. One seat is free. Undo is available for ${undoSeconds} seconds.`);
    pendingFocus.current = `undo-${invite.id}`;
    waiting.current.set(invite.id, invite);
    timers.current.set(
      `undo-${invite.id}`,
      setTimeout(async () => {
        timers.current.delete(`undo-${invite.id}`);
        waiting.current.delete(invite.id);
        const focusWasHere = actionBtns.current.get(`undo-${invite.id}`) === document.activeElement;
        try {
          // Not among the controllers that leaving aborts: the person was told it is withdrawn.
          if (onRevokeInvite) await onRevokeInvite(invite, new AbortController().signal);
          patchInvite(invite.id, null);
          if (focusWasHere) pendingFocus.current = "invites";
        } catch (e) {
          patchInvite(invite.id, { status: undefined });
          setSay(e instanceof Error && e.message ? e.message : `The invite to ${invite.email} could not be withdrawn, so it is back.`);
        }
      }, undoSeconds * 1000),
    );
  };

  const undo = (invite: InviteRow) => {
    clearTimeout(timers.current.get(`undo-${invite.id}`));
    timers.current.delete(`undo-${invite.id}`);
    waiting.current.delete(invite.id);
    // The seat it held comes back; if the stepper went below what is now held, it follows.
    const needed = people + liveInvites.length + 1;
    if (targetRef.current < needed) {
      targetRef.current = needed;
      setTarget(needed);
    }
    patchInvite(invite.id, { status: undefined });
    setSay(`Invite to ${invite.email} restored.`);
    pendingFocus.current = `withdraw-${invite.id}`;
  };

  const addSeat = ({ auto = false } = {}) => {
    changeTo(purchased + 1, { auto });
    if (!auto) pendingFocus.current = "spin";
  };

  // The demo loop. Each step waits, acts like a person would, then hands over to the next; it holds while the card is
  // off screen or the tab is hidden.
  const reset = () => {
    targetRef.current = initialPurchased;
    setPurchased(initialPurchased);
    setTarget(initialPurchased);
    setInvites(initialInvites);
    setPhase("idle");
    setHint(null);
  };
  const script: [number, () => void][] = [
    [1500, () => addSeat({ auto: true })],
    [1300, () => review({ auto: true })],
    [1500, () => void pay({ auto: true })],
    [3000, () => (invites[0] ? void resend(invites[0], { auto: true }) : undefined)],
    [3200, reset],
  ];
  const stepRef = useRef(script);
  useEffect(() => {
    stepRef.current = script;
  });
  useEffect(() => {
    if (!loop || !inView || !visible) return;
    const [ms] = stepRef.current[step] ?? [1000];
    const t = setTimeout(() => {
      stepRef.current[step]?.[1]();
      setStep((s) => (s + 1) % stepRef.current.length);
    }, ms);
    return () => clearTimeout(t);
  }, [loop, inView, visible, step]);
  const takeOver = () => {
    if (playing) setPlaying(false);
  };

  // Seat cells. One per seat up to 40; past that one segment per kind, sized by its count.
  const cells: Kind[] = [];
  const total = Math.max(purchased, target);
  for (let i = 0; i < total; i++) cells.push(i < people ? "member" : i < held ? "invite" : i < purchased ? (i >= target ? "removing" : "open") : "adding");
  const counts = cells.reduce<Record<Kind, number>>((acc, k) => ((acc[k] += 1), acc), { member: 0, invite: 0, open: 0, adding: 0, removing: 0 });
  const grouped = total > 40;
  const meterLabel = [
    `${Math.min(held, purchased)} of ${plural(purchased, "seat", "seats")} taken`,
    plural(people, "person", "people"),
    plural(liveInvites.length, "invite", "invites"),
    `${open} free`,
    counts.adding ? `${counts.adding} being added` : "",
    counts.removing ? `${counts.removing} being removed` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const notice: { tone: "ok" | "warn"; text: string; action?: ReactNode } =
    hint === "min"
      ? { tone: "warn", text: `${plural(people, "person", "people")} and ${plural(liveInvites.length, "invite", "invites")} hold ${held} seats. Withdraw an invite to go lower.` }
      : hint === "max"
        ? { tone: "warn", text: `${plan.name ? `The ${plan.name} plan` : "This plan"} stops at ${limit} seats.` }
        : hint === "same"
          ? { tone: "warn", text: "Change the seat count first, then review it." }
          : target > purchased
            ? { tone: "ok", text: `${plural(target - purchased, "seat", "seats")} to add, ready as soon as they are paid.` }
            : target < purchased
              ? { tone: "ok", text: `${plural(purchased - target, "seat", "seats")} come off the invoice ${atRenewal}.` }
              : open > 0
                ? { tone: "ok", text: `${plural(open, "seat is", "seats are")} free for new invites.` }
                : {
                    tone: "warn",
                    text: purchased >= limit ? `Every seat is taken and the ${plan.name} plan is at its ${limit}.` : "Every seat is taken. Add one before you invite anyone else.",
                    action:
                      purchased < limit ? (
                        <Button type="button" size="xs" variant="secondary" icon={<Plus />} onClick={() => addSeat()} className="flex-none">
                          Add a seat
                        </Button>
                      ) : undefined,
                  };

  const rows = useMotionList(invites, (i) => i.id, 240);
  const shownAvatars = members.slice(0, 4);
  const extra = people - shownAvatars.length;
  const changed = target !== purchased;
  const cardText = card ? `${card.label ?? "Card"} ending ${card.last4}` : "";

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      onPointerDownCapture={takeOver}
      onKeyDownCapture={takeOver}
      onKeyDown={(e) => {
        // Escape anywhere in the card leaves the confirm or error step without paying.
        if (e.key === "Escape" && (phase === "confirm" || phase === "error")) {
          e.preventDefault();
          back();
        }
      }}
      onFocusCapture={takeOver}
      className={cn("@container w-full max-w-[560px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <div className="px-4 pb-4 pt-4 @[460px]:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 id={`${uid}-title`} className="text-[15px] font-semibold">
                {hasSeats ? "Paid seats" : "Seats"}
              </h2>
              {plan.name && <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11.5px] font-medium text-muted-foreground">{plan.name}</span>}
            </div>
            {(workspace || data.plan) && <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              {[workspace, data.plan && `billed ${plan.interval === "year" ? "yearly" : "monthly"} at ${money(plan.seatPrice, currency)} for each seat`].filter(Boolean).join(", ").replace(/^billed/, "Billed")}
            </p>}
          </div>
        </div>

        {counted && <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center">
            <div className="flex -space-x-1">
              {shownAvatars.map((m) => (
                <Avatar key={m.id} label={m.name} src={m.avatar} size="md" shape="circle" ring className="[--avatar-ring:var(--card)]" />
              ))}
            </div>
            {extra > 0 ? (
              <span className="ml-1 inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-muted px-2 text-xs font-medium text-muted-foreground">
                <span aria-hidden>+{extra}</span>
                <span className="sr-only">and {extra} more</span>
              </span>
            ) : null}
          </div>
          <p className="text-[13px] text-muted-foreground">
            {hasSeats ? (
              <>
                <span className="font-semibold text-foreground tabular-nums">{Math.min(held, purchased)}</span>
                <span className="tabular-nums"> / {purchased}</span> taken
              </>
            ) : (
              plural(people, "person", "people")
            )}
          </p>
        </div>}

        {hasSeats && counted && <div role="img" aria-label={meterLabel} className="mt-2.5 flex h-5 gap-1">
          {grouped
            ? (Object.keys(counts) as Kind[])
                .filter((k) => counts[k] > 0)
                .map((k) => <span key={k} className={cn("h-full rounded-[4px] transition-[flex-grow] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", KIND_CELL[k], "animate-none")} style={{ flexGrow: counts[k] }} />)
            : cells.map((k, i) => <span key={`${i}-${k === "adding" ? "a" : "s"}`} className={cn("h-full min-w-0 flex-1 rounded-[4px] transition-colors duration-(--su-dur) ease-(--su-ease-out)", KIND_CELL[k])} />)}
        </div>}

        {hasSeats && counted && <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground" aria-hidden>
          {(
            [
              ["member", plural(people, "person", "people")],
              ["invite", plural(liveInvites.length, "invite", "invites")],
              ["open", `${open} free`],
              ...(counts.adding ? [["adding", `${counts.adding} adding`]] : []),
              ...(counts.removing ? [["removing", `${counts.removing} leaving`]] : []),
            ] as [Kind, string][]
          ).map(([k, text]) => (
            <li key={k} className={cn("flex items-center gap-1.5", (k === "adding" || k === "removing") && "hidden @[460px]:flex")}>
              <span className={cn("size-2 rounded-[2px]", KIND_SWATCH[k])} />
              <span className="tabular-nums">{text}</span>
            </li>
          ))}
        </ul>}

        {hasSeats && counted && <div className="mt-3 flex min-h-7 items-center gap-2 text-[12.5px]">
          <span className={cn("flex-none", notice.tone === "ok" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
            {notice.tone === "ok" ? <CheckCircle /> : <Alert />}
          </span>
          <p className="min-w-0 flex-1 text-muted-foreground">
            <SwapText value={notice.text}>{notice.text}</SwapText>
          </p>
          {notice.action}
        </div>}
      </div>

      {hasSeats && <div className="border-t border-border px-4 py-4 @[460px]:px-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p id={`${uid}-seats-label`} className="text-[13.5px] font-medium">
              Seats to pay for
            </p>
            <p className="text-[12px] text-muted-foreground">{purchased} on the current invoice</p>
          </div>
          <div className={cn("flex h-9 flex-none items-center rounded-[10px] p-0.5 shadow-[inset_0_0_0_1px_var(--border)]", phase === "saving" && "opacity-60")}>
            {([-1, 1] as const).map((dir) => {
              const atEdge = dir < 0 ? target <= minSeats : target >= limit;
              const button = (
                <button
                  key={dir}
                  type="button"
                  aria-label={dir < 0 ? "One seat fewer" : "One more seat"}
                  aria-disabled={atEdge || phase === "saving" || undefined}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || phase === "saving") return;
                    startRepeat(dir);
                  }}
                  onPointerUp={stopRepeat}
                  onPointerLeave={stopRepeat}
                  onPointerCancel={stopRepeat}
                  onClick={(e) => {
                    // Pointer presses already stepped on pointerdown; only keyboard clicks (detail 0) step here.
                    if (e.detail !== 0) return;
                    if (phase !== "saving") changeTo(targetRef.current + dir);
                  }}
                  className={cn(
                    "grid size-8 cursor-pointer touch-manipulation select-none place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent",
                    focusRing,
                    dir > 0 && "order-3",
                  )}
                >
                  {dir < 0 ? <Minus /> : <Plus />}
                </button>
              );
              return button;
            })}
            <div
              ref={spin}
              role="spinbutton"
              tabIndex={0}
              aria-labelledby={`${uid}-seats-label`}
              aria-valuenow={target}
              aria-valuemin={minSeats}
              aria-valuemax={limit}
              aria-valuetext={plural(target, "seat", "seats")}
              aria-disabled={phase === "saving" || undefined}
              onKeyDown={(e) => {
                if (phase !== "saving") spinKey(e);
              }}
              className={cn("order-2 grid h-8 min-w-12 place-items-center rounded-[7px] px-1 text-[15px] font-semibold tabular-nums", focusRing)}
            >
              <Odometer value={target} />
            </div>
          </div>
        </div>

        {priced && <dl className="mt-4 grid gap-2 text-[13px]">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="flex min-w-0 items-baseline gap-2">
              <span>Charged today</span>
              <span className="hidden truncate text-[12px] text-muted-foreground @[460px]:inline">
                <SwapText value={quote.change > 0 ? "p" : quote.change < 0 ? "r" : "n"}>{quote.change > 0 ? `${quote.daysLeft} of ${quote.periodDays} days left` : quote.change < 0 ? "Removals wait for renewal" : "Nothing to pay"}</SwapText>
              </span>
            </dt>
            <dd className="flex-none font-medium tabular-nums">
              <Odometer value={quote.chargeToday} format={(n) => money(n, currency)} />
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="flex min-w-0 items-baseline gap-2">
              <span>Next invoice, {renews}</span>
              <span className="hidden truncate text-[12px] text-muted-foreground @[460px]:inline">{changed ? "New total" : "What you pay now"}</span>
            </dt>
            <dd className="flex-none font-medium tabular-nums">
              <Odometer value={quote.nextInvoice} format={(n) => money(n, currency)} />
              <span className="text-muted-foreground">/{per}</span>
            </dd>
          </div>
        </dl>}
      </div>}

      {data.invites && <div className="border-t border-border px-2 pb-2 pt-4 @[460px]:px-3">
        <h3 ref={invitesHeading} tabIndex={-1} className="flex items-baseline gap-2 px-2 text-[13.5px] font-medium outline-none @[460px]:px-2">
          Waiting to join
          <span className="text-[12px] font-normal text-muted-foreground tabular-nums">{liveInvites.length}</span>
        </h3>
        {invites.length === 0 ? <p className="px-2 pb-2 pt-1.5 text-[12.5px] text-muted-foreground">No pending invites.</p> : null}
        <ul className="mt-1.5 grid">
          {rows.map((r) => {
            const inv = r.item;
            const gone = inv.status === "withdrawn";
            return (
              <RowShell key={r.key} row={r} innerClassName="flex min-h-[52px] items-center gap-3 rounded-[10px] px-2 py-1.5">
                <span className="flex-none text-muted-foreground">
                  <Mail />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-[13px]", gone && "text-muted-foreground line-through")}>{inv.email}</p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    <SwapText value={gone}>{gone ? "Invite withdrawn · seat free" : [inv.invitedBy ? `From ${inv.invitedBy}` : "", inv.sent ?? ""].filter(Boolean).join(", ")}</SwapText>
                  </p>
                </div>
                {gone ? (
                  <Button
                    ref={(el) => {
                      if (el) actionBtns.current.set(`undo-${inv.id}`, el);
                      else actionBtns.current.delete(`undo-${inv.id}`);
                    }}
                    type="button"
                    size="xs"
                    variant="ghost"
                    aria-label={`Undo withdrawing the invite to ${inv.email}`}
                    onClick={(e) => {
                      if (e.timeStamp - swapAt.current < SWAP_GUARD_MS) return;
                      swapAt.current = e.timeStamp;
                      undo(inv);
                    }}
                  >
                    Undo
                  </Button>
                ) : (
                  <div className="flex flex-none items-center gap-0.5">
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      aria-label={inv.status === "sent" ? `Invite to ${inv.email} sent again` : `Send the invite to ${inv.email} again`}
                      aria-disabled={inv.status === "sending" || inv.status === "sent" || undefined}
                      onClick={() => {
                        if (!inv.status) void resend(inv);
                      }}
                      icon={inv.status === "sending" ? <Spinner className="size-3.5" label="" /> : inv.status === "sent" ? <CheckCircle className="size-3.5 text-emerald-700 dark:text-emerald-400" /> : undefined}
                      className="min-w-[96px] justify-center"
                    >
                      <SwapText value={inv.status ?? "idle"}>{inv.status === "sent" ? "Sent" : inv.status === "sending" ? "Sending" : "Send again"}</SwapText>
                    </Button>
                    <Button
                      ref={(el) => {
                        if (el) actionBtns.current.set(`withdraw-${inv.id}`, el);
                        else actionBtns.current.delete(`withdraw-${inv.id}`);
                      }}
                      type="button"
                      size="xs"
                      variant="ghost"
                      aria-label={`Withdraw the invite to ${inv.email}`}
                      onClick={(e) => {
                        if (e.timeStamp - swapAt.current < SWAP_GUARD_MS) return;
                        swapAt.current = e.timeStamp;
                        withdraw(inv);
                      }}
                    >
                      Withdraw
                    </Button>
                  </div>
                )}
              </RowShell>
            );
          })}
        </ul>
      </div>}

      {(hasSeats || card) && <footer className="flex min-h-[60px] items-center gap-3 border-t border-border px-4 py-3 @[460px]:px-5">
        <div className="min-w-0 flex-1 text-[12.5px]">
          {phase === "saving" ? (
            <ShimmerText text="Updating seats" className="text-[12.5px]" />
          ) : phase === "confirm" ? (
            <p className="text-foreground">
              {!priced ? (
                quote.change > 0 ? `Pay for ${plural(quote.to, "seat", "seats")} from today.` : `Go down to ${plural(quote.to, "seat", "seats")} ${atRenewal}.`
              ) : quote.change > 0 ? (
                <>
                  Pay <span className="font-semibold tabular-nums">{money(quote.chargeToday, currency)}</span> today, then <span className="tabular-nums">{money(quote.nextInvoice, currency)}</span>/{per} from {renews}.
                </>
              ) : (
                <>
                  Nothing today; <span className="tabular-nums">{money(quote.nextInvoice, currency)}</span>/{per} from {renews}.
                </>
              )}
            </p>
          ) : phase === "done" ? (
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <CheckCircle className="size-4 flex-none text-emerald-700 dark:text-emerald-400" />
              <span className="min-w-0 truncate">
                {plural(purchased, "seat", "seats")} from now on.{receiptEmail && ` Receipt to ${receiptEmail}.`}
              </span>
            </p>
          ) : phase === "error" ? (
            <p role="alert" className="flex items-center gap-1.5 text-red-700 dark:text-red-400">
              <Alert className="size-4 flex-none" />
              <span className="min-w-0">{error}</span>
            </p>
          ) : card ? (
            <p className="flex items-center gap-2 truncate text-muted-foreground">
              <CardGlyph />
              <span className="truncate">{cardText}</span>
            </p>
          ) : null}
        </div>
        {phase === "confirm" || phase === "error" ? (
          <Button type="button" size="sm" variant="ghost" onClick={back}>
            Back
          </Button>
        ) : null}
        {phase === "confirm" || phase === "saving" || phase === "error" ? (
          // One element for Pay, its spinner and Try again, so focus stays on it through a failed attempt and a retry.
          <Button
            ref={payBtn}
            type="button"
            size="sm"
            loading={phase === "saving"}
            onClick={(e) => {
              if (phase === "error" || e.timeStamp - confirmAt.current >= SWAP_GUARD_MS) void pay();
            }}
          >
            {phase === "error" ? "Try again" : quote.change > 0 && priced ? `Pay ${money(quote.chargeToday, currency)}` : "Confirm"}
          </Button>
        ) : hasSeats && (
          <Button
            ref={updateBtn}
            type="button"
            size="sm"
            variant={changed ? "primary" : "secondary"}
            aria-disabled={!changed || undefined}
            onClick={(e) => {
              confirmAt.current = e.timeStamp;
              review();
            }}
          >
            Review change
          </Button>
        )}
      </footer>}

      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </section>
  );
}

export default SeatManager;
