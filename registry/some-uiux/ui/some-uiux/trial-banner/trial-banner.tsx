"use client";

/**
 * TrialBanner: where a free trial stands, always in view. A ring drains as the days run out, the copy says which plan
 * the workspace falls back to and what it gives up, and the way to keep the plan is one button. One state model drives
 * three shapes: a slim banner over the app, a card for the foot of a sidebar, and a small pill for a crowded header
 * (pressing it shows the card as a popover). The last few days turn the tone to amber and name the weekday it ends; an ended trial
 * shows what is on hold; a saved payment turns it into a confirmation. Hiding it for a while or dismissing it leaves
 * the pill behind, which brings it back. No clock is read inside: pass the days and the end date.
 */
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Popover } from "@/components/ui/some-uiux/popover";
import { SwapText } from "@/lib/some-uiux/motion";
import { SPRING, springEasing } from "@/lib/some-uiux/motion-utils";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type TrialVariant = "banner" | "card" | "pill";
export type TrialState = "active" | "warning" | "ended" | "paid";

/** Something the workspace gives up when the trial ends, listed in the card. */
export interface TrialLoss {
  id: string;
  label: string;
  /** Short and muted at the row's end: "6 kits", "since May". */
  detail?: string;
  /** A 14px line glyph in currentColor. */
  icon?: ReactNode;
}

/** A choice from the hide menu: how many days to keep the full banner away. */
export interface TrialSnooze {
  id: "day" | "few-days" | "last-days";
  days: number;
  label: string;
}

export interface TrialBannerProps {
  /** "banner" (default): a thin strip. "card": adds the list, for a sidebar. "pill": a compact header chip; pressing it shows the card. */
  variant?: TrialVariant;
  /** The plan on trial. Default "Team". */
  plan?: string;
  /** Where the workspace lands when the trial ends. Default "Free". */
  fallback?: string;
  /** Days remaining as a whole number; at zero or below the trial counts as over. */
  daysLeft: number;
  /** Length of the trial; the ring shows daysLeft out of it. Default 14. */
  trialDays?: number;
  /** End of the trial, for the date in the copy (formatted in UTC). Without it the copy counts days only. */
  endsAt?: Date | number | string;
  /** From this many days left the tone turns amber and the line names the weekday it ends. Default 3. */
  warnAt?: number;
  /** The workspace's name, used once the trial is over. Default "This workspace". */
  workspace?: string;
  /** A few words for the banner line: "brand kits and guest reviews". */
  atStake?: string;
  /** The card's list of what the fallback plan lacks; three or four rows. */
  losses?: TrialLoss[];
  /**
   * The main action: open checkout or a billing form. Resolve once payment is on file and the card turns into the
   * paid state; reject and the error's message shows with Try again. Aborted on unmount. Without it the save is
   * simulated (0.9s) and the announcement says nothing was charged.
   */
  onUpgrade?: (signal: AbortSignal) => Promise<void> | void;
  /** "See plans" next to the main action. Hidden when missing. */
  onSeePlans?: () => void;
  /** "Billing settings" in the paid state. Hidden when missing. */
  onManageBilling?: () => void;
  /** The close button. Store it on your side; the banner folds into the pill (or goes, with afterHide "nothing"). */
  onDismiss?: () => void;
  /** A pick from the hide menu. Store `days` and render nothing (or the pill) until they pass. */
  onSnooze?: (snooze: TrialSnooze) => void;
  /** What stays after dismiss or hide: the pill (default), which reopens the full shape, or nothing. */
  afterHide?: "pill" | "nothing";
  /** Shows the close button. Default true. */
  dismissible?: boolean;
  /** Shows the hide menu. Default true. */
  hideable?: boolean;
  className?: string;
}

/** The state a trial is in, from the days left. */
export function trialState(daysLeft: number, warnAt = 3): Exclude<TrialState, "paid"> {
  if (daysLeft <= 0) return "ended";
  return daysLeft <= warnAt ? "warning" : "active";
}

/** The hide menu's choices for a trial with `daysLeft` days to go. */
export function trialSnoozes(daysLeft: number, warnAt = 3): TrialSnooze[] {
  const out: TrialSnooze[] = [{ id: "day", days: 1, label: "Hide for a day" }];
  if (daysLeft > 4) out.push({ id: "few-days", days: 3, label: "Hide for 3 days" });
  const toWarn = daysLeft - warnAt;
  if (toWarn > 3) out.push({ id: "last-days", days: toWarn, label: `Hide until ${warnAt} ${warnAt === 1 ? "day is" : "days are"} left` });
  return out;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  lock: (
    <svg {...svg}>
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
      <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
    </svg>
  ),
  check: (
    <svg {...svg}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  close: (
    <svg {...svg}>
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </svg>
  ),
  hide: (
    <svg {...svg}>
      <path d="M8 2.75a4 4 0 0 0-4 4v2.5L2.75 11h10.5L12 9.25v-2.5a4 4 0 0 0-4-4zM6.5 13a1.6 1.6 0 0 0 3 0" />
      <path d="M2.5 2.5l11 11" />
    </svg>
  ),
  alert: (
    <svg {...svg}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 5v3.25M8 10.75v.25" />
    </svg>
  ),
};

const RING = springEasing(SPRING.glide);
const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const TONE: Record<TrialState, { ring: string; text: string; chip: string }> = {
  active: { ring: "text-foreground", text: "text-foreground", chip: "" },
  warning: { ring: "text-amber-600 dark:text-amber-400", text: "text-amber-700 dark:text-amber-400", chip: "border-amber-500/40 bg-amber-500/8" },
  ended: { ring: "text-muted-foreground", text: "text-muted-foreground", chip: "" },
  paid: { ring: "text-emerald-600 dark:text-emerald-400", text: "text-emerald-700 dark:text-emerald-400", chip: "" },
};

const toDate = (v: Date | number | string | undefined) => {
  if (v === undefined) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(d);
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** The countdown ring: an arc for the share of the trial left, the number (or a glyph) inside. */
function Ring({ state, daysLeft, trialDays, size }: { state: TrialState; daysLeft: number; trialDays: number; size: "sm" | "md" }) {
  const share = state === "paid" ? 1 : Math.max(0, Math.min(1, daysLeft / Math.max(1, trialDays)));
  const md = size === "md";
  return (
    <span aria-hidden="true" className={cn("relative grid flex-none place-items-center", md ? "size-8" : "size-3.5", TONE[state].ring)}>
      <svg viewBox="0 0 32 32" className="absolute inset-0 size-full -rotate-90">
        <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth={md ? 2.5 : 5} className="opacity-15" />
        <circle
          cx="16"
          cy="16"
          r="13"
          fill="none"
          stroke="currentColor"
          strokeWidth={md ? 2.5 : 5}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 - share * 100}
          className="transition-[stroke-dashoffset,color,opacity] motion-reduce:transition-none"
          // An empty arc would still paint its round cap as a dot at the top: fade it out instead.
          style={{ opacity: share > 0 ? 1 : 0, transitionDuration: `${RING.ms}ms, 160ms, 160ms`, transitionTimingFunction: `${RING.css}, ease-out, ease-out`, transitionDelay: share > 0 ? "0ms" : `0ms, 0ms, ${RING.ms - 120}ms` }}
        />
      </svg>
      {md && (
        <SwapText value={state === "ended" || state === "paid" ? state : daysLeft} className="relative grid place-items-center text-[12px] font-medium tabular-nums">
          {state === "ended" ? <span className="size-3.5">{I.lock}</span> : state === "paid" ? <span className="size-3.5">{I.check}</span> : daysLeft}
        </SwapText>
      )}
    </span>
  );
}

/** The compact pill: the collapsed banner, and the trigger of the pill shape. */
function TrialPill({ state, left, trialDays, label, title, expanded, onClick, className, ref }: { state: TrialState; left: number; trialDays: number; label: string; title: string; expanded?: boolean; onClick?: () => void; className?: string; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={`${label}. ${title}`}
      aria-expanded={expanded}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border bg-card px-2.5 text-[12.5px] font-medium whitespace-nowrap text-foreground",
        "transition-colors duration-(--su-dur-fast) hover:bg-muted pointer-coarse:h-9",
        state === "warning" && TONE.warning.chip,
        focusRing,
        className,
      )}
    >
      {state === "ended" ? <span className="size-3.5 text-muted-foreground">{I.lock}</span> : state === "paid" ? <span className={cn("size-3.5", TONE.paid.text)}>{I.check}</span> : <Ring state={state} daysLeft={left} trialDays={trialDays} size="sm" />}
      <SwapText value={label}>{label}</SwapText>
    </button>
  );
}

export function TrialBanner({
  variant = "banner",
  plan = "Team",
  fallback = "Free",
  daysLeft,
  trialDays = 14,
  endsAt,
  warnAt = 3,
  workspace = "This workspace",
  atStake,
  losses = [],
  onUpgrade,
  onSeePlans,
  onManageBilling,
  onDismiss,
  onSnooze,
  afterHide = "pill",
  dismissible = true,
  hideable = true,
  className,
}: TrialBannerProps) {
  const [phase, setPhase] = useState<"idle" | "busy" | "error" | "paid">("idle");
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [note, setNote] = useState("");
  const [popOpen, setPopOpen] = useState(false);
  // Where focus goes after the next render: the pill after hiding, the main action after reopening, the title once paid.
  const focusNext = useRef<"pill" | "primary" | "title" | HTMLElement | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);

  useEffect(() => {
    const want = focusNext.current;
    if (!want) return;
    focusNext.current = null;
    if (typeof want !== "string") want.focus();
    else (want === "pill" ? pillRef : want === "primary" ? primaryRef : titleRef).current?.focus();
  });

  const state: TrialState = phase === "paid" ? "paid" : trialState(daysLeft, warnAt);
  const end = toDate(endsAt);
  const day = end ? fmt(end, { weekday: "long" }) : "";
  const date = end ? fmt(end, { month: "short", day: "numeric" }) : "";
  const left = Math.max(0, daysLeft);
  const tone = TONE[state];
  const busy = phase === "busy";

  const say = (text: string) => setNote((n) => (n === text ? `${text}\u00a0` : text));

  const upgrade = async () => {
    if (busy) return;
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setPhase("busy");
    setError("");
    say("Saving billing details");
    try {
      if (onUpgrade) await onUpgrade(c.signal);
      else
        await new Promise<void>((resolve, reject) => {
          const t = setTimeout(resolve, 900);
          c.signal.addEventListener("abort", () => {
            clearTimeout(t);
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
      if (c.signal.aborted) return;
      focusNext.current = "title";
      setPhase("paid");
      say(onUpgrade ? `${plan} is active.` : `${plan} is active. Simulated, nothing was charged.`);
    } catch (e) {
      if (c.signal.aborted) return;
      const msg = e instanceof Error && e.message ? e.message : "The payment didn't go through.";
      setError(msg);
      setPhase("error");
      say(`Couldn't save billing details. ${msg}`);
    }
  };

  const hideAway = (message: string) => {
    if (afterHide === "pill") focusNext.current = "pill";
    else {
      // Nothing stays behind: hand focus to the next control on the page (or the one before) instead of the body.
      const root = rootRef.current;
      const all = Array.from(document.querySelectorAll<HTMLElement>(TABBABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
      const after = root ? all.find((el) => !root.contains(el) && root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) : undefined;
      const before = root ? all.filter((el) => !root.contains(el) && root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING).pop() : undefined;
      focusNext.current = after ?? before ?? null;
    }
    setPopOpen(false);
    setCollapsed(true);
    say(message);
  };

  const snoozes = trialSnoozes(daysLeft, warnAt);
  const showSnooze = hideable && state !== "paid" && state !== "ended" && variant !== "pill";
  const showDismiss = dismissible && variant !== "pill";

  /* ── Copy ── */
  const title =
    state === "paid"
      ? `${plan} is active`
      : state === "ended"
        ? `Your ${plan} trial is over`
        : state === "warning"
          ? left === 1
            ? `Last day of your ${plan} trial`
            : `Last ${days(left)} of your ${plan} trial`
          : `Your ${plan} trial: ${days(left)} to go`;
  const sub =
    state === "paid"
      ? "Billing details saved. Everything from the trial stays as it is."
      : state === "ended"
        ? `${workspace} is on ${fallback} now${atStake ? `. On hold: ${atStake}.` : "."}`
        : state === "warning"
          ? `It ends ${end ? `${day}, ${date}` : left === 1 ? "tomorrow" : `in ${days(left)}`}. Add billing details to keep ${atStake ?? `everything in ${plan}`}.`
          : `${end ? `On ${date}` : `In ${days(left)}`} this workspace moves to ${fallback}${atStake ? `, without ${atStake}` : ""}.`;
  const listHead =
    state === "paid" ? `Staying with ${plan}` : state === "ended" ? `On hold on ${fallback}` : state === "warning" ? `Leaves ${end ? `on ${day}` : `in ${days(left)}`}` : `Not in ${fallback}`;
  const primaryLabel = phase === "error" ? "Try again" : state === "ended" ? `Get ${plan} back` : "Add billing details";
  const pillLabel = state === "paid" ? `${plan} active` : state === "ended" ? "Trial over" : `Trial: ${days(left)}`;
  const label = `${plan} trial`;

  const live = (
    <p role="status" aria-live="polite" className="sr-only">
      {note}
    </p>
  );

  const actions = (wide: boolean) =>
    state === "paid" ? (
      onManageBilling ? (
        <Button variant={wide ? "secondary" : "ghost"} size="sm" onClick={onManageBilling} className={cn(wide && "w-full")}>
          Billing settings
        </Button>
      ) : null
    ) : (
      <>
        {!wide && plansButton(false)}
        <Button ref={primaryRef} size="sm" loading={busy} onClick={() => void upgrade()} className={cn(wide && "w-full")}>
          {busy ? "Saving" : primaryLabel}
        </Button>
        {wide && plansButton(true)}
      </>
    );
  const plansButton = (wide: boolean) =>
    onSeePlans && (
      <Button variant="ghost" size="sm" onClick={onSeePlans} className={cn(wide && "w-full")}>
        See plans
      </Button>
    );

  const errorLine = phase === "error" && (
    <p className="flex items-start gap-1.5 text-[12.5px] text-red-600 dark:text-red-400">
      <span className="mt-px size-3.5 flex-none">{I.alert}</span>
      <span className="min-w-0">{error}</span>
    </p>
  );

  const tools = (
    <div className="flex flex-none items-center gap-0.5">
      {showSnooze && (
        <Menu
          aria-label="Hide the trial banner"
          align="end"
          items={snoozes.map((s) => ({ id: s.id, label: s.label }))}
          onSelect={(item) => {
            const s = snoozes.find((x) => x.id === item.id);
            if (!s) return;
            onSnooze?.(s);
            hideAway(`${s.label.replace("Hide", "Hidden")}.`);
          }}
          trigger={<Button variant="ghost" size="sm" aria-label="Hide for a while" icon={I.hide} />}
        />
      )}
      {showDismiss && (
        <Button
          variant="ghost"
          size="sm"
          aria-label="Dismiss"
          icon={I.close}
          onClick={() => {
            onDismiss?.();
            hideAway("Trial banner dismissed.");
          }}
        />
      )}
    </div>
  );

  const titleEl = (cls: string) => (
    <h3 ref={titleRef} tabIndex={-1} className={cn("outline-none", cls)}>
      <SwapText value={title}>{title}</SwapText>
    </h3>
  );
  const subEl = (cls: string) => (
    <p className={cn("text-muted-foreground", cls)}>
      <SwapText value={sub}>{sub}</SwapText>
    </p>
  );

  /* ── The card body, shared by the card shape and the pill's popover ── */
  const cardBody = (inPopover: boolean) => (
    <>
      <div className="flex items-start justify-between gap-2">
        <Ring state={state} daysLeft={left} trialDays={trialDays} size="md" />
        {!inPopover && (showSnooze || showDismiss) && <div className="-mt-1 -mr-1.5">{tools}</div>}
      </div>
      <div className="mt-3 flex flex-col gap-1">
        {titleEl("text-[14px] leading-snug font-medium")}
        {subEl("text-[12.5px] leading-relaxed")}
      </div>
      {losses.length > 0 && (
        <div className="mt-3 border-t pt-3">
          <p className={cn("text-[12px]", state === "warning" ? tone.text : "text-muted-foreground")}>
            <SwapText value={listHead}>{listHead}</SwapText>
          </p>
          <ul className="mt-2 flex flex-col gap-2" aria-label={listHead}>
            {losses.map((l) => (
              <li key={l.id} className="flex min-w-0 items-center gap-2 text-[13px]">
                {l.icon && (
                  <span aria-hidden="true" className={cn("grid size-4 flex-none place-items-center [&_svg]:size-3.5", state === "ended" ? "text-muted-foreground" : "text-foreground/70")}>
                    {l.icon}
                  </span>
                )}
                <span className={cn("min-w-0 flex-1 truncate", state === "ended" && "text-muted-foreground")}>{l.label}</span>
                {l.detail && <span className="flex-none text-[12px] text-muted-foreground tabular-nums">{l.detail}</span>}
                {(state === "ended" || state === "paid") && (
                  <span className={cn("size-3.5 flex-none", state === "paid" ? tone.text : "text-muted-foreground")}>
                    {state === "paid" ? I.check : I.lock}
                    <span className="sr-only">{state === "paid" ? ", kept" : ", on hold"}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {errorLine && <div className="mt-3">{errorLine}</div>}
      <div className="mt-4 flex flex-col gap-1.5">{actions(true)}</div>
    </>
  );

  /* ── Collapsed: the pill that brings it back, or nothing ── */
  const pillProps = { state, left, trialDays, label: pillLabel, title, className };
  if (collapsed) {
    if (afterHide === "nothing") return live;
    return (
      <>
        <TrialPill
          {...pillProps}
          ref={pillRef}
          onClick={() => {
            focusNext.current = state === "paid" ? "title" : "primary";
            setCollapsed(false);
            say("Trial banner shown again.");
          }}
        />
        {live}
      </>
    );
  }

  if (variant === "pill") {
    return (
      <>
        <Popover
          open={popOpen}
          onOpenChange={setPopOpen}
          align="end"
          aria-label={label}
          className="w-[min(320px,calc(100vw-24px))] p-4"
          trigger={<TrialPill {...pillProps} ref={pillRef} expanded={popOpen} />}
        >
          <div>{cardBody(true)}</div>
        </Popover>
        {live}
      </>
    );
  }

  if (variant === "card") {
    return (
      <section ref={rootRef} aria-label={label} aria-busy={busy || undefined} className={cn("w-full max-w-[340px] rounded-2xl border bg-card p-4 text-card-foreground", state === "warning" && "border-amber-500/40", className)}>
        {cardBody(false)}
        {live}
      </section>
    );
  }

  return (
    <section ref={rootRef} aria-label={label} aria-busy={busy || undefined} className={cn("@container relative w-full rounded-2xl border bg-card text-card-foreground", state === "warning" && "border-amber-500/40", className)}>
      <div className="flex items-start gap-3 p-3 pl-3.5">
        <Ring state={state} daysLeft={left} trialDays={trialDays} size="md" />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 @[600px]:flex-row @[600px]:items-center @[600px]:gap-4">
          <div className={cn("flex min-h-8 min-w-0 flex-1 flex-col justify-center gap-0.5", (showSnooze || showDismiss) && "@max-[600px]:pr-14")}>
            {titleEl("text-[13.5px] leading-snug font-medium")}
            {subEl("text-[12.5px] leading-snug")}
            {errorLine}
          </div>
          <div className="flex flex-none flex-wrap items-center gap-1.5 @[600px]:flex-nowrap">{actions(false)}</div>
        </div>
        <div className="@max-[600px]:absolute @max-[600px]:top-3 @max-[600px]:right-2.5">{tools}</div>
      </div>
      {live}
    </section>
  );
}

export default TrialBanner;
