"use client";
/**
 * Delivery Tracker: one order on its way. A small drawn route map with the courier's marker, the minutes left rolling
 * beside the arrival time, a segmented stage bar, the courier with Message (quick replies and a short thread) and a
 * masked Call, the updates newest first, and the order itself behind a disclosure.
 *
 * Each time the shipping provider reports in, pass a new `status` snapshot: the marker glides along the route to the new spot
 * on a spring, the minutes roll, new updates fold in and the change is announced once. Messages go through
 * `onMessage` (its resolved string is shown as the courier's reply) and calls through `onCall`; without them only the
 * sample order has the buttons, simulated. Replies that settle after unmount are dropped; the call timer only runs during a call.
 */

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { createSpring, Fold, MotionStyle, Odometer, RowShell, SwapText, useMotionList, type SpringHandle } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Input } from "../input";
import { pathOf, routeUpTo, SAMPLE_COURIER, SAMPLE_ORDER, SAMPLE_QUICK_REPLIES, SAMPLE_ROUTE, SAMPLE_STAGES, SAMPLE_TIMELINE, type DeliveryCourier, type DeliveryOrder, type DeliveryStage, type DeliveryStatus, type Point } from "./delivery-tracker-data";

export type { DeliveryCourier, DeliveryItem, DeliveryOrder, DeliveryStage, DeliveryStatus, DeliveryUpdate, Point } from "./delivery-tracker-data";
export { SAMPLE_TIMELINE } from "./delivery-tracker-data";

export interface DeliveryTrackerProps {
  /** The latest snapshot. Pass a new object on every webhook update; the card animates from the previous one. */
  status?: DeliveryStatus;
  stages?: DeliveryStage[];
  order?: DeliveryOrder;
  /** null hides the courier row (before one is assigned). */
  courier?: DeliveryCourier | null;
  /** The route in map units of a 320 × 128 map, merchant first. */
  route?: Point[];
  /** The mark where the route starts: SVG shapes in a box of 18 around 0 0, in currentColor. Default a fork and knife. */
  startGlyph?: ReactNode;
  /** One-press replies in the message panel. */
  quickReplies?: string[];
  /** Sends a message. Resolve with the courier's reply to show it, or with nothing. Reject to mark it unsent. Without it your own order has no Message button. */
  onMessage?: (text: string, signal: AbortSignal) => Promise<string | void>;
  /** Starts a masked call and resolves once connected. Rejecting shows that the courier did not answer. Without it your own order has no Call button. */
  onCall?: (signal: AbortSignal) => Promise<void>;
  /** Called when a call ends, with its length in seconds. */
  onHangUp?: (seconds: number) => void;
  className?: string;
}

type Msg = { id: string; from: "you" | "courier"; text: string; failed?: boolean };
type CallState = "idle" | "connecting" | "live" | "ended" | "failed";

/** A second press within this window of a label swap on the call button (Call → Cancel → End) is one double click. */
const SWAP_GUARD_MS = 500;

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ChatGlyph = () => (
  <svg {...S}>
    <path d="M2.75 4.25c0-.83.67-1.5 1.5-1.5h7.5c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5H7L4.25 13v-2.25h0c-.83 0-1.5-.67-1.5-1.5Z" />
  </svg>
);
const PhoneGlyph = () => (
  <svg {...S}>
    <path d="M5.6 2.75H4.1c-.75 0-1.35.62-1.3 1.37.32 4.9 4.2 8.78 9.1 9.1.75.05 1.37-.55 1.37-1.3V10.4l-2.5-1.05-1.15 1.15a7.1 7.1 0 0 1-3.1-3.1L7.65 6.25 6.6 3.75Z" />
  </svg>
);
const HangUpGlyph = () => (
  <svg {...S}>
    <path d="M2.25 9.6c3.3-2.8 8.2-2.8 11.5 0l-.9 1.6-2.35-.55-.3-1.6a6.2 6.2 0 0 0-4.4 0l-.3 1.6-2.35.55Z" />
  </svg>
);
const Check = ({ className = "size-3.5" }: { className?: string }) => (
  <svg {...S} className={className}>
    <path d="m3.5 8.25 2.75 2.75 6.25-6.5" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}>
    <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
  </svg>
);
const PinGlyph = () => (
  <svg {...S} className="size-4 shrink-0">
    <path d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.9 8 14 8 14Z" />
    <circle cx="8" cy="6.5" r="1.5" />
  </svg>
);
const SendGlyph = () => (
  <svg {...S}>
    <path d="M13.25 2.75 7 9M13.25 2.75l-4 10.5-2.25-4.25-4.25-2.25Z" />
  </svg>
);

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** The simulated courier's answers when no `onMessage` is wired. */
function simulatedReply(text: string): string {
  if (/door|leave/i.test(text)) return "Noted, I'll leave it there and send a photo.";
  if (/bell|ring/i.test(text)) return "Okay, two rings when I'm outside.";
  if (/down|coming/i.test(text)) return "Great, I'll wait at the entrance.";
  return "Thanks, I'll read it at the next light.";
}

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

const NO_STATUS: DeliveryStatus = { stage: 0, headline: "Waiting for the first update", route: 0, updates: [] };

export function DeliveryTracker(props: DeliveryTrackerProps) {
  // The sample order shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { status: SAMPLE_TIMELINE[3]!, stages: SAMPLE_STAGES, order: SAMPLE_ORDER, courier: SAMPLE_COURIER, route: SAMPLE_ROUTE, quickReplies: SAMPLE_QUICK_REPLIES });
  return <DeliveryTrackerView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function DeliveryTrackerView({ data, sample }: { data: DeliveryTrackerProps; sample: boolean }) {
  const {
    status = NO_STATUS,
    stages = NONE,
    order,
    courier,
    route = NONE,
    startGlyph,
    quickReplies = NONE,
    onMessage,
    onCall,
    onHangUp,
    className,
  } = data;
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();

  const last = Math.max(0, stages.length - 1);
  const stage = Math.min(Math.max(0, status.stage), last);
  const delivered = stages.length > 0 && !!data.status && stage === last;
  // Without a way to reach the courier there is nothing to press; only the sample pretends.
  const canMessage = sample || !!onMessage;
  const canCall = sample || !!onCall;
  const live = !delivered && inView && visible && !reduced;
  const courierFirst = courier ? firstName(courier.name) : "";

  /* ── Announcements: once per new snapshot, never on first render ── */
  const [say, setSay] = useState("");
  const seen = useRef(status);
  useEffect(() => {
    if (seen.current === status) return;
    const prev = seen.current;
    seen.current = status;
    if (prev.headline === status.headline && prev.eta === status.eta && prev.stage === status.stage) return;
    setSay(status.eta ? `${status.headline}. Arrives about ${status.eta}, in ${status.minutesAway ?? "a few"} minutes.` : `${status.headline}.`);
  }, [status]);

  /* ── Route marker: one spring on the route fraction, written straight to the SVG ── */
  const marker = useRef<SVGGElement>(null);
  const walked = useRef<SVGPathElement>(null);
  // The latest route, read by the spring's paint callback; an inline array per render must not restart the glide.
  const routeRef = useRef(route);
  const spring = useRef<SpringHandle | null>(null);
  const routeKey = pathOf(route);
  useEffect(() => {
    routeRef.current = route;
    // Repaint at once on a new route; a re-render with the same points changes nothing.
    if (spring.current) spring.current.jump(spring.current.value);
  }, [routeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = createSpring(status.route, {
      onUpdate: (t) => {
        const pts = routeUpTo(routeRef.current, t);
        const at = pts[pts.length - 1];
        if (at) marker.current?.setAttribute("transform", `translate(${at[0]} ${at[1]})`);
        walked.current?.setAttribute("d", pathOf(pts));
      },
    });
    spring.current = s;
    return () => s.stop();
    // Made once; later snapshots retarget it below.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    spring.current?.set(status.route);
  }, [status.route]);
  // The first paint only: after mount the spring owns these attributes, so a re-render never snaps the marker.
  const [mountRoute] = useState(status.route);
  const startPts = routeUpTo(route, mountRoute);
  const startAt = startPts[startPts.length - 1] ?? [0, 0];
  const home = route[route.length - 1] ?? [0, 0];
  const shop = route[0] ?? [0, 0];

  /* ── Order disclosure ── */
  const [orderOpen, setOrderOpen] = useState(false);

  /* ── Messages ── */
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(0);
  const chatBtn = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const thread = useRef<HTMLOListElement>(null);
  const chatOpenRef = useRef(false);
  const controllers = useRef(new Set<AbortController>());
  const nextId = useRef(0);
  useEffect(() => {
    const set = controllers.current;
    return () => set.forEach((c) => c.abort());
  }, []);
  useEffect(() => {
    chatOpenRef.current = chatOpen;
  }, [chatOpen]);
  useEffect(() => {
    const el = thread.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, typing, chatOpen]);

  const openChat = (open: boolean) => {
    setChatOpen(open);
    if (open) {
      setUnread(0);
      // A touch keyboard should not pop up on its own; on a fine pointer the field takes focus.
      if (typeof matchMedia === "function" && !matchMedia("(pointer: coarse)").matches) requestAnimationFrame(() => field.current?.focus());
    } else chatBtn.current?.focus();
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || !courier) return;
    const id = `m${nextId.current++}`;
    setMsgs((m) => [...m, { id, from: "you", text }]);
    setDraft("");
    setTyping(true);
    const ctl = new AbortController();
    controllers.current.add(ctl);
    try {
      const reply = onMessage ? await onMessage(text, ctl.signal) : (await wait(1400, ctl.signal), simulatedReply(text));
      if (ctl.signal.aborted) return;
      if (reply) {
        setMsgs((m) => [...m, { id: `m${nextId.current++}`, from: "courier", text: reply }]);
        if (!chatOpenRef.current) {
          setUnread((n) => n + 1);
          setSay(`New message from ${firstName(courier.name)}.`);
        }
      }
    } catch {
      if (ctl.signal.aborted) return;
      setMsgs((m) => m.map((x) => (x.id === id ? { ...x, failed: true } : x)));
      setSay("Your message wasn't sent.");
    } finally {
      controllers.current.delete(ctl);
      if (!ctl.signal.aborted) setTyping(controllers.current.size > 0);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };
  const onPanelKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !chatOpen) return;
    e.stopPropagation();
    openChat(false);
  };

  /* ── Call ── */
  const [call, setCall] = useState<CallState>("idle");
  const [secs, setSecs] = useState(0);
  const [callSay, setCallSay] = useState("");
  const callCtl = useRef<AbortController | null>(null);
  const swapAt = useRef(-Infinity);
  const secsRef = useRef(0);
  useEffect(() => () => callCtl.current?.abort(), []);
  useEffect(() => {
    if (call !== "live") return;
    const t = setInterval(() => {
      secsRef.current += 1;
      setSecs(secsRef.current);
    }, 1000);
    return () => clearInterval(t);
  }, [call]);

  const pressCall = async (e: MouseEvent<HTMLButtonElement>) => {
    if (e.timeStamp - swapAt.current < SWAP_GUARD_MS) return;
    swapAt.current = e.timeStamp;
    if (call === "connecting") {
      callCtl.current?.abort();
      setCall("idle");
      setCallSay("Call cancelled.");
      return;
    }
    if (call === "live") {
      callCtl.current?.abort();
      setCall("ended");
      setCallSay(`Call ended after ${clock(secsRef.current)}.`);
      onHangUp?.(secsRef.current);
      return;
    }
    const ctl = new AbortController();
    callCtl.current = ctl;
    secsRef.current = 0;
    setSecs(0);
    setCall("connecting");
    setCallSay(`Calling ${courierFirst}.`);
    try {
      await (onCall ? onCall(ctl.signal) : wait(1600, ctl.signal));
      if (ctl.signal.aborted) return;
      setCall("live");
      setCallSay(`Connected to ${courierFirst}.`);
    } catch {
      if (ctl.signal.aborted) return;
      setCall("failed");
      setCallSay(`${courierFirst} didn't answer.`);
    }
  };
  const callLabel = call === "connecting" ? "Cancel call" : call === "live" ? "End call" : call === "idle" ? "Call" : "Call again";
  const callLine =
    call === "connecting" ? `Calling ${courierFirst}…` : call === "live" ? `On a call · ${clock(secs)}` : call === "ended" ? `Call ended · ${clock(secs)}` : call === "failed" ? `${courierFirst} didn't answer` : "Your number stays hidden";

  const updates = useMotionList(status.updates, (u) => u.id);
  const itemCount = order?.items.reduce((n, i) => n + i.qty, 0) ?? 0;
  const pct = Math.round(Math.min(1, Math.max(0, status.route)) * 100);

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-h`}
      data-live={live || undefined}
      className={cn("@container w-full max-w-[560px] overflow-hidden rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <div className="flex flex-col gap-4 p-4 @md:p-5">
        {(order || data.status) && <div className="flex items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
          <span className="min-w-0 truncate">{order && `Order #${order.id} · ${order.merchant}`}</span>
          {!data.status ? null : delivered ? (
            <span className={cn("inline-flex shrink-0 items-center gap-1 font-medium", STATE_TEXT.finished)}>
              <Check /> Delivered
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-foreground">
              <span aria-hidden="true" className="relative inline-flex size-2">
                <span className="absolute inset-0 rounded-full bg-primary opacity-60 [animation:su-delivery-tracker-ping_1.8s_var(--su-ease-out)_infinite] [animation-play-state:paused] in-data-live:[animation-play-state:running] motion-reduce:hidden" />
                <span className="relative size-2 rounded-full bg-primary" />
              </span>
              Live
            </span>
          )}
        </div>}

        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="min-w-0 flex-1 basis-56">
            <h2 id={`${uid}-h`} className="font-heading text-lg leading-6 font-semibold tracking-tight break-words">
              <SwapText value={status.headline}>{status.headline}</SwapText>
            </h2>
            {status.detail && <p className="mt-0.5 text-[13.5px] leading-5 text-muted-foreground break-words">{status.detail}</p>}
          </div>
          {status.eta && status.minutesAway !== undefined ? (
            <div className="shrink-0 text-left @md:text-right">
              <p className="text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
                <Odometer value={status.minutesAway} /> <span className="text-base font-medium text-muted-foreground">min</span>
              </p>
              <p className="text-[12.5px] text-muted-foreground">
                Arrives about <span className="tabular-nums text-foreground">{status.eta}</span>
              </p>
            </div>
          ) : delivered && status.updates[0] ? (
            <p className="shrink-0 text-[13.5px] text-muted-foreground">
              Arrived at <span className="tabular-nums text-foreground">{status.updates[0].at}</span>
            </p>
          ) : null}
        </div>

        {/* Map: decoration with one sentence for screen readers. */}
        {route.length > 0 && <div className="overflow-hidden rounded-[10px] bg-muted/60 shadow-[inset_0_0_0_1px_var(--border)]">
          <svg
            viewBox="0 0 320 128"
            role="img"
            aria-label={`Route${order ? ` from ${order.merchant} to ${order.address}` : ""}${delivered ? ": delivered." : data.status ? `: ${courierFirst || "the courier"} is about ${pct}% of the way.` : ""}`}
            className="block h-auto w-full"
          >
            {/* River and streets */}
            <path d="M0 18 C 70 30, 120 4, 180 20 S 280 34, 320 16 L320 30 C 280 46, 220 30, 180 34 S 70 44, 0 32 Z" className="fill-primary/10" />
            <g className="stroke-foreground/8" strokeWidth="6" strokeLinecap="round" fill="none">
              <path d="M10 98H310M96 8V120M206 8V120M10 62H310M150 42V120M260 78V120M40 98V120" />
            </g>
            <path d={pathOf(route)} fill="none" className="stroke-muted-foreground/45" strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" strokeLinejoin="round" />
            <path ref={walked} d={pathOf(startPts)} fill="none" className="stroke-primary" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {/* Merchant and home pins */}
            <g transform={`translate(${shop[0]} ${shop[1]})`}>
              <rect x="-9" y="-9" width="18" height="18" rx="5" className="fill-card stroke-border" />
              {startGlyph ?? <path d="M-3.5 -4.5v4M-1.5 -4.5v4M-3.5 -0.5h2M-2.5 -0.5v5M2.5 -4.5c1.4 0 1.6 2.4 1.6 3.6S3 1 2.5 1v3.5" className="stroke-foreground" strokeWidth="1.1" fill="none" strokeLinecap="round" />}
            </g>
            <g transform={`translate(${home[0]} ${home[1]})`}>
              <rect x="-9" y="-9" width="18" height="18" rx="5" className={cn(delivered ? "fill-primary stroke-primary" : "fill-card stroke-border")} />
              <path d="M-4 0.5 0 -3.5 4 0.5M-2.75 -0.5v4.5h5.5v-4.5" className={delivered ? "stroke-primary-foreground" : "stroke-foreground"} strokeWidth="1.1" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Courier marker: always mounted so the spring keeps one node; hidden before pickup (route 0, the merchant pin stays readable) and after delivery. */}
            <g ref={marker} transform={`translate(${startAt[0]} ${startAt[1]})`} className={delivered || status.route <= 0 ? "hidden" : undefined}>
              <circle r="11" className="fill-primary/25 [transform-box:fill-box] origin-center [animation:su-delivery-tracker-ping_1.8s_var(--su-ease-out)_infinite] [animation-play-state:paused] in-data-live:[animation-play-state:running] motion-reduce:hidden" />
              <circle r="6.5" className="fill-primary stroke-card" strokeWidth="2.5" />
            </g>
          </svg>
        </div>}

        {stages.length > 0 && <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}>
          {stages.map((s, i) => {
            const done = i <= stage;
            return (
              <li key={s.id} aria-current={i === stage ? "step" : undefined} className="min-w-0">
                <span className="block h-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn("block h-full origin-left rounded-full bg-primary transition-transform duration-[420ms] ease-(--su-ease-out) motion-reduce:transition-none", done ? "scale-x-100" : "scale-x-0")}
                    style={{ transitionDelay: done ? `${Math.max(0, i - (stage - 1)) * 80}ms` : undefined }}
                  />
                </span>
                <span className={cn("mt-1.5 block truncate text-[11.5px] leading-4", i === stage ? "font-medium text-foreground" : "text-muted-foreground", i !== stage && "@max-md:sr-only")}>
                  {s.label}
                  <span className="sr-only">{i < stage ? ", done" : i === stage ? ", current" : ""}</span>
                </span>
              </li>
            );
          })}
        </ol>}
      </div>

      {courier && (
        <div className="border-t border-border px-4 py-3 @md:px-5" onKeyDown={onPanelKey}>
          <div className="flex flex-wrap items-center gap-3">
            <Avatar label={courier.name} src={courier.avatar} size="md" shape="circle" decorative />
            <div className="min-w-0 flex-1 basis-32">
              <p className="truncate text-sm font-medium">{courier.name}</p>
              <p className="truncate text-[12.5px] text-muted-foreground">
                {courier.vehicle}
                {canCall && " · "}
                {canCall && <span aria-hidden="true">{callLine}</span>}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {canMessage && <span className="relative inline-flex">
                <Button
                  ref={chatBtn}
                  size="sm"
                  variant="secondary"
                  icon={<ChatGlyph />}
                  aria-expanded={chatOpen}
                  aria-controls={`${uid}-chat`}
                  aria-label={unread ? `Message ${courierFirst}, ${unread} new` : `Message ${courierFirst}`}
                  onClick={() => openChat(!chatOpen)}
                >
                  Message
                </Button>
                {unread > 0 && (
                  <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 grid min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10.5px] leading-4.5 font-semibold text-primary-foreground tabular-nums [animation:su-m-pop_200ms_var(--su-ease-out)] motion-reduce:animate-none">
                    {unread}
                  </span>
                )}
              </span>}
              {canCall && <Button
                size="sm"
                variant={call === "live" || call === "connecting" ? "destructive" : "secondary"}
                icon={call === "live" || call === "connecting" ? <HangUpGlyph /> : <PhoneGlyph />}
                aria-label={call === "idle" || call === "ended" || call === "failed" ? `${callLabel}, ${courierFirst}` : callLabel}
                onClick={pressCall}
                className="min-w-[6.5rem]"
              >
                {callLabel}
              </Button>}
            </div>
          </div>
          <p className="sr-only" aria-live="polite">
            {callSay}
          </p>

          {/* -mx-1 / px-1 pb-1: the fold clips its content, so focus rings need this room inside it. */}
          <Fold open={chatOpen} ms={180} className="-mx-1">
            <div id={`${uid}-chat`} role="region" aria-label={`Messages with ${courierFirst}`} className="px-1 pt-3 pb-1">
              <div className="rounded-[10px] bg-muted/50 p-2.5 shadow-[inset_0_0_0_1px_var(--border)]">
                <ol ref={thread} role="log" aria-label={`Thread with ${courierFirst}`} className="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
                  {msgs.length === 0 && !typing && <li className="px-1 py-1.5 text-[12.5px] text-muted-foreground">Send {courierFirst} a note about the drop-off. Replies show up here.</li>}
                  {msgs.map((m) => (
                    <li key={m.id} className={cn("flex", m.from === "you" ? "justify-end" : "justify-start")}>
                      <span
                        className={cn(
                          "max-w-[85%] rounded-[12px] px-2.5 py-1.5 text-[13px] leading-[18px] break-words [animation:su-delivery-tracker-in_220ms_var(--su-ease-out)] motion-reduce:animate-none",
                          m.from === "you" ? "rounded-br-[4px] bg-primary text-primary-foreground" : "rounded-bl-[4px] bg-card shadow-[0_0_0_1px_var(--border)]",
                        )}
                      >
                        <span className="sr-only">{m.from === "you" ? "You: " : `${courierFirst}: `}</span>
                        {m.text}
                        {m.failed && <span className={cn("mt-0.5 block text-[11.5px]", "text-primary-foreground/80")}>Not sent</span>}
                      </span>
                    </li>
                  ))}
                  {typing && (
                    <li className="flex justify-start">
                      <span role="status" aria-label={`${courierFirst} is typing`} className="inline-flex items-center gap-1 rounded-[12px] rounded-bl-[4px] bg-card px-2.5 py-2 shadow-[0_0_0_1px_var(--border)]">
                        {[0, 1, 2].map((d) => (
                          <span key={d} className="size-1.5 rounded-full bg-muted-foreground/70 [animation:su-delivery-tracker-dot_1s_ease-in-out_infinite] motion-reduce:animate-none" style={{ animationDelay: `${d * 140}ms` }} />
                        ))}
                      </span>
                    </li>
                  )}
                </ol>
              </div>
              {quickReplies.length > 0 && <div role="group" aria-label="Quick replies" className="mt-2 flex flex-wrap gap-1.5">
                {quickReplies.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void send(q)}
                    className={cn("max-w-full rounded-full bg-card px-2.5 py-1 text-left text-[12.5px] leading-4 break-words shadow-[0_0_0_1px_var(--border)] transition-colors hover:bg-muted pointer-coarse:py-2", focusRing)}
                  >
                    {q}
                  </button>
                ))}
              </div>}
              <form onSubmit={submit} className="mt-2 flex items-center gap-2">
                <Input ref={field} size="md" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Message ${courierFirst}`} aria-label={`Message to ${courierFirst}`} maxLength={240} className="min-w-0 flex-1" />
                <Button type="submit" size="md" icon={<SendGlyph />} aria-label="Send message" aria-disabled={!draft.trim() || undefined} />
              </form>
            </div>
          </Fold>
        </div>
      )}

      {updates.length > 0 && <div className="border-t border-border px-4 py-4 @md:px-5">
        <h3 className="text-[13px] font-medium">History</h3>
        <ol className="mt-2.5">
          {updates.map((row, i) => {
            const u = row.item;
            const newest = i === 0 && !row.exiting;
            return (
              <RowShell key={row.key} row={row} innerClassName="relative grid grid-cols-[3rem_14px_minmax(0,1fr)] gap-x-2 pb-3">
                <span className="text-[12.5px] leading-5 text-muted-foreground tabular-nums">{u.at}</span>
                <span aria-hidden="true" className="relative flex justify-center pt-[7px]">
                  <span className={cn("relative z-10 size-[7px] rounded-full", newest ? "bg-primary" : "bg-card shadow-[inset_0_0_0_1.5px_var(--muted-foreground)]")} />
                  {i < updates.length - 1 && <span className="absolute top-[17px] -bottom-3 w-px bg-border" />}
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-[13.5px] leading-5 break-words", newest ? "font-medium" : "text-foreground/90")}>{u.title}</span>
                  {u.note && <span className="block text-[12.5px] leading-[18px] text-muted-foreground break-words">{u.note}</span>}
                </span>
              </RowShell>
            );
          })}
        </ol>
      </div>}

      {order && <div className="border-t border-border">
        <button
          type="button"
          aria-expanded={orderOpen}
          aria-controls={`${uid}-order`}
          onClick={() => setOrderOpen((o) => !o)}
          className={cn("flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] transition-colors hover:bg-muted/50 @md:px-5", focusRing, "focus-visible:-outline-offset-2")}
        >
          <span className="min-w-0 truncate">
            <span className="font-medium">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
            <span className="text-muted-foreground"> · {order.total}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
            {orderOpen ? "Hide order" : "Show order"}
            <Chevron open={orderOpen} />
          </span>
        </button>
        <Fold open={orderOpen}>
          <div id={`${uid}-order`} className="px-4 pb-4 @md:px-5">
            <ul className="flex flex-col gap-2">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-start gap-3 text-[13px] leading-5">
                  <span className="grid h-5 min-w-7 place-items-center rounded-[6px] bg-muted px-1 text-[11.5px] font-medium tabular-nums">{it.qty}×</span>
                  <span className="min-w-0">
                    <span className="block break-words">{it.name}</span>
                    {it.note && <span className="block text-[12.5px] text-muted-foreground break-words">{it.note}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-start gap-2 border-t border-border pt-3 text-[13px] text-muted-foreground">
              <PinGlyph />
              <span className="min-w-0 break-words">{order.address}</span>
            </p>
          </div>
        </Fold>
      </div>}

      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </section>
  );
}
