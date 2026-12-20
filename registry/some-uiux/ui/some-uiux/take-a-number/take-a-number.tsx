"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/take-a-number.tsx and
   packages/ui/src/styles/take-a-number.css @dc3ffb7. */

/**
 * TakeANumber: a queue you join by pulling a paper ticket. A Now Serving sign rolls to each number that is called, the
 * dispenser hands out one ticket at a time, and the ticket in your hand says how many are ahead and roughly how long
 * that is. Your place is simply the number you hold, which is why people trust it.
 *
 * The app owns the numbers: `serving` is the number being called, `ticket` the one you hold (null before you take one),
 * `onTake` asks for a number and `onLeave` gives it back (or throws away a ticket that was called while you were away). The dispenser button never disappears or turns `disabled`
 * under focus: while you hold a live ticket it is aria-disabled and says why; when Give it back removes the ticket's
 * button, focus moves to the dispenser. A polite live region reads each change of place, and once when it is your turn.
 *
 * Changes from the source: one flat component, a wait estimate, async taking with a busy state, giving the ticket back,
 * the called-and-missed state with a fresh ticket, a closed queue, a ticket that tears off and drops with a spring, the
 * Now Serving drums from the kit's odometer, and theme tokens around the fixed red plastic and paper.
 */

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Loader } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Odometer, prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface TakeANumberLabels {
  serving: string;
  take: string;
  takeAgain: string;
  taking: string;
  leave: string;
  discard: string;
  yourNumber: string;
  closed: string;
}

export const TAKE_A_NUMBER_LABELS: TakeANumberLabels = {
  serving: "Now serving",
  take: "Take a number",
  takeAgain: "Take a new number",
  taking: "Printing",
  leave: "Give it back",
  discard: "Throw it away",
  yourNumber: "Your number",
  closed: "The queue is closed",
};

export interface TakeANumberProps {
  /** The number being called now. */
  serving: number;
  /** The number you hold, or null before you take one. */
  ticket: number | null;
  /** Ask for a number. Set `ticket` when it arrives; return a promise to show the dispenser busy meanwhile. */
  onTake?: () => void | Promise<void>;
  /** Give the ticket back. Leave it out to hide the button. */
  onLeave?: () => void;
  /** Accessible name of the queue. */
  label: string;
  /** Average minutes per number, for the "about 12 min" estimate. Leave it out for no estimate. */
  minutesPerTicket?: number;
  /** Digits the sign and the ticket always show (04, 004). Default 2. */
  digits?: number;
  /** Nobody can join: the dispenser is locked and says so. Tickets already out stay valid. */
  closed?: boolean;
  labels?: Partial<TakeANumberLabels>;
  /** Read changes of place out politely. Default true. */
  announce?: boolean;
  className?: string;
  style?: CSSProperties;
}

const RED = { body: "oklch(0.55 0.19 27)", edge: "oklch(0.4 0.15 27)" };
const PAPER = "oklch(0.975 0.012 90)";

export function TakeANumber({ serving, ticket, onTake, onLeave, label, minutesPerTicket, digits = 2, closed = false, labels, announce = true, className, style }: TakeANumberProps) {
  const L = { ...TAKE_A_NUMBER_LABELS, ...labels };
  const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(digits, "0");
  const [busy, setBusy] = useState(false);
  const statusId = useId();
  const take = useRef<HTMLButtonElement>(null);
  const paper = useRef<HTMLDivElement>(null);

  const ahead = ticket === null ? 0 : ticket - serving;
  const phase: "none" | "waiting" | "turn" | "missed" = ticket === null ? "none" : ahead > 0 ? "waiting" : ahead === 0 ? "turn" : "missed";
  const live = phase === "waiting" || phase === "turn";
  const locked = closed || live || busy;
  const minutes = minutesPerTicket && ahead > 0 ? Math.max(1, Math.round(ahead * minutesPerTicket)) : 0;

  const message =
    phase === "none"
      ? closed
        ? `${L.serving} ${serving}. ${L.closed}.`
        : `${L.serving} ${serving}. Take a number to join the queue.`
      : phase === "waiting"
        ? `${L.serving} ${serving}. You are number ${ticket}, ${ahead} ahead of you${minutes ? `, about ${minutes} min` : ""}.`
        : phase === "turn"
          ? `${L.serving} ${serving}. It is your turn.`
          : `Number ${ticket} was called while you were away.${closed ? ` ${L.closed}.` : ""}`;

  // The status line is visible; the live region repeats it only after a change, so the first render stays quiet.
  const [said, setSaid] = useState("");
  const [heard, setHeard] = useState(message);
  if (heard !== message) {
    setHeard(message);
    if (announce) setSaid(message);
  }

  // A new ticket tears off the roll and drops into your hand.
  const lastTicket = useRef(ticket);
  const leaveFocused = useRef(false);
  useEffect(() => {
    if (lastTicket.current === ticket) return;
    const fresh = ticket !== null;
    lastTicket.current = ticket;
    // A ticket taken away by the app while its button had focus: focus goes to the dispenser, not the page.
    if (!fresh && leaveFocused.current && (!document.activeElement || document.activeElement === document.body)) take.current?.focus({ preventScroll: true });
    leaveFocused.current = false;
    const el = paper.current;
    if (!fresh || !el || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate(
      [
        { transform: "translateY(-46px) rotate(-7deg)", opacity: 0 },
        { transform: "translateY(-46px) rotate(-7deg)", opacity: 1, offset: 0.12 },
        { transform: "translateY(5px) rotate(2deg)", opacity: 1, offset: 0.62 },
        { transform: "translateY(-2px) rotate(-0.6deg)", offset: 0.82 },
        { transform: "translateY(0) rotate(0deg)", opacity: 1 },
      ],
      { duration: 560, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" },
    );
  }, [ticket]);

  // Two presses inside one frame must not ask for two tickets.
  const asking = useRef(false);
  const press = () => {
    if (locked || !onTake || asking.current) return;
    let out: void | Promise<void>;
    try {
      out = onTake();
    } catch {
      return;
    }
    if (out && typeof out.then === "function") {
      asking.current = true;
      setBusy(true);
      out
        .finally(() => {
          asking.current = false;
          setBusy(false);
        })
        .catch(() => {});
    }
  };

  const leave = () => {
    // The button goes with the ticket: hand focus to the dispenser first.
    take.current?.focus({ preventScroll: true });
    onLeave?.();
  };

  const takeText = busy ? L.taking : phase === "missed" ? L.takeAgain : L.take;
  const why = closed ? L.closed : live ? `You already hold number ${ticket}.` : undefined;

  return (
    <div role="group" aria-label={label} data-su-take-a-number="" data-phase={phase} className={cn("w-full max-w-sm", className)} style={style}>
      <div className="grid gap-5">
        {/* The sign. */}
        <div className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),inset_0_-2px_0_rgb(0_0_0/0.25),0_10px_22px_-14px_rgb(0_0_0/0.6)]" style={{ background: `linear-gradient(to bottom, color-mix(in oklab, ${RED.body} 85%, white), ${RED.body} 40%, ${RED.edge})` }}>
          <p className="flex flex-col text-[11px] leading-tight font-black tracking-[0.14em] uppercase">
            {L.serving.split(" ").map((w, i) => (
              <span key={i}>{w}</span>
            ))}
          </p>
          <div className="flex items-center gap-3">
            <span className="rounded-md bg-[oklch(0.18_0.01_260)] px-2.5 py-1 font-mono text-4xl leading-none font-bold text-[oklch(0.97_0.01_90)] shadow-[inset_0_3px_6px_rgb(0_0_0/0.7)]">
              <Odometer value={serving} format={pad} />
            </span>
            <span aria-hidden className={cn("size-2.5 rounded-full", phase === "turn" ? "bg-emerald-400 shadow-[0_0_10px_var(--color-emerald-300)] motion-safe:animate-pulse" : "bg-black/35 shadow-[inset_0_1px_2px_rgb(0_0_0/0.5)]")} />
          </div>
        </div>

        {/* The dispenser, and beside it the place where your ticket lands (kept even when empty, so nothing jumps). */}
        <div className="flex items-start justify-center gap-6">
          <div className="flex flex-col items-center">
            <span aria-hidden className="relative z-10 flex h-[72px] w-[92px] items-end justify-center rounded-t-[46px] rounded-b-md pb-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-2px_0_rgb(0_0_0/0.25),0_8px_18px_-10px_rgb(0_0_0/0.6)]" style={{ background: `radial-gradient(120% 90% at 35% 15%, color-mix(in oklab, ${RED.body} 75%, white), ${RED.body} 45%, ${RED.edge})` }}>
              <span className="h-1.5 w-14 rounded-full bg-[oklch(0.16_0.01_260)] shadow-[inset_0_1px_2px_rgb(0_0_0/0.8)]" />
            </span>
            {/* The next ticket, hanging from the slot. */}
            <span aria-hidden className={cn("-mt-2 h-5 w-11 rounded-b-[3px] shadow-[0_2px_3px_rgb(0_0_0/0.15)] transition-opacity duration-(--su-dur-slow)", closed && "opacity-0")} style={{ background: PAPER }} />
            <button
              ref={take}
              type="button"
              onClick={press}
              aria-disabled={locked || undefined}
              aria-busy={busy || undefined}
              aria-describedby={why ? `${statusId}-why` : statusId}
              className={cn(
                "mt-3 inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-[13px] font-medium shadow-[0_1px_0_rgb(255_255_255/0.6)_inset,0_1px_2px_rgb(0_0_0/0.1),0_2px_0_color-mix(in_oklab,var(--foreground)_10%,transparent)]",
                "transition-[transform,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                locked ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer hover:bg-muted/50 active:translate-y-px active:shadow-[inset_0_2px_3px_rgb(0_0_0/0.15)]",
                focusRing,
              )}
            >
              {busy && <Loader aria-hidden className="size-3.5 motion-safe:animate-spin" />}
              {takeText}
            </button>
            {why && (
              <span id={`${statusId}-why`} className="sr-only">
                {why}
              </span>
            )}
          </div>

          <div className="mt-8 grid w-[116px] shrink-0">
          {ticket === null ? (
            <span aria-hidden className="grid min-h-[132px] place-items-center rounded-md border border-dashed border-border px-3 text-center text-[11.5px] text-muted-foreground">
              {closed ? L.closed : "Your ticket lands here"}
            </span>
          ) : (
            // The outline and the shadow sit on this wrapper: the paper's torn-edge mask would clip them away.
            <div
              ref={paper}
              data-su-ticket=""
              className={cn(
                "grid rounded-[3px] [filter:drop-shadow(0_1px_1px_rgb(0_0_0/0.18))_drop-shadow(0_6px_8px_rgb(0_0_0/0.16))]",
                phase === "turn" && "outline-2 outline-offset-2 outline-emerald-500 outline-solid",
                phase === "missed" && "opacity-60",
              )}
            >
            <div
              className={cn(
                "flex min-h-[132px] flex-col items-center rounded-[3px] px-2 pt-2.5 pb-2 text-center text-[oklch(0.22_0.01_260)]",
                "[mask:radial-gradient(circle_3px_at_50%_0,transparent_98%,#000)_0_0/9px_100%_repeat-x]",
              )}
              style={{ background: PAPER }}
            >
              <span className="text-[10px] font-bold tracking-[0.14em] uppercase">{L.yourNumber}</span>
              <span className={cn("font-mono text-[34px] leading-tight font-bold tabular-nums", phase === "missed" && "line-through decoration-2")}>{pad(ticket)}</span>
              <span className="text-[11.5px] leading-snug">
                {phase === "waiting" ? (
                  <>
                    {ahead} ahead{minutes ? <span className="block opacity-70">about {minutes} min</span> : null}
                  </>
                ) : phase === "turn" ? (
                  <span className="font-semibold text-emerald-700">Your turn</span>
                ) : (
                  "Called"
                )}
              </span>
              {onLeave && (
                <button type="button" onClick={leave} onFocus={() => (leaveFocused.current = true)} onBlur={(e) => e.relatedTarget && (leaveFocused.current = false)} className={cn("mt-2 rounded px-1.5 py-0.5 text-[11.5px] font-medium text-[oklch(0.4_0.01_260)] underline decoration-[oklch(0.4_0.01_260)/0.4] underline-offset-2 hover:text-[oklch(0.22_0.01_260)]", focusRing)}>
                  {phase === "missed" ? L.discard : L.leave}
                </button>
              )}
            </div>
            </div>
          )}
          </div>
        </div>
      </div>

      <p id={statusId} className={cn("mt-4 text-center text-[13px] text-muted-foreground", phase === "turn" && "font-medium text-foreground")}>
        {message}
      </p>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
