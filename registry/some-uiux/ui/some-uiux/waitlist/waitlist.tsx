"use client";
/**
 * Adapted from seraui/seraui (MIT, © 2025 Sera UI) src/app/docs/waitlist/waitlist.tsx and waitlist3.tsx @52dcbad.
 *
 * A pre-launch waitlist. Before joining: the pitch, an email field and how many people are already in line. After: your
 * place in line, a referral link to copy (each friend who joins moves you up), and the launch date with the days to go.
 * "card" sits inside a page; "page" is the whole pre-launch hero. The days-to-go count is worked out after mount, so the
 * server and the browser render the same markup.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode, type Ref } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Input } from "../input";

export interface WaitlistSpot {
  /** Your place in line, 1-based. */
  position: number;
  /** Everyone in line. */
  total?: number;
  /** The link that credits you when a friend joins. */
  referralUrl: string;
  /** Friends who joined with your link so far. */
  referrals?: number;
}

export interface WaitlistProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  /**
   * Called with the email. Resolve with the spot to show it; reject with an Error to show its message (e.g. "That
   * email is already on the list.").
   */
  onJoin: (email: string) => Promise<WaitlistSpot>;
  /** Start already joined, e.g. for a returning visitor. */
  defaultSpot?: WaitlistSpot;
  /** People already in line, for the proof line under the form. */
  count?: number;
  /** Initials for the small stack beside the count (decorative). */
  faces?: string[];
  /** Launch date as an ISO date ("2027-02-16"). Shown in the reader's language; the days to go appear after mount. */
  launchDate?: string;
  /** Spots a referral moves you up. Default 25. */
  spotsPerReferral?: number;
  /** "card": a bordered card. "page": the full pre-launch hero, centred. Default "card". */
  variant?: "card" | "page";
  /** Under the form. Default "No spam. One email when it's your turn." */
  fineprint?: ReactNode;
  submitLabel?: string;
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY = 86_400_000;

/** Whole days from `now` until the start of `iso` (UTC), never below 0. */
export function daysUntil(iso: string, now: number): number {
  const t = Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.ceil((t - now) / DAY));
}

/** Where you'd stand after `referrals` more friends join, never above 1. */
export function positionAfter(position: number, referrals: number, perReferral: number): number {
  return Math.max(1, position - referrals * perReferral);
}

const noSubscribe = () => () => {};

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const CalendarGlyph = () => (
  <svg {...svg} className="size-3.5 flex-none">
    <rect x="2.5" y="3.25" width="11" height="10.25" rx="2" />
    <path d="M2.5 6.5h11M5.5 2v2.5M10.5 2v2.5" />
  </svg>
);

/** A pre-launch waitlist: email capture, your place in line, a referral link to move up, and the launch date. */
export function Waitlist({
  eyebrow,
  title = "Join the waitlist",
  lead,
  onJoin,
  defaultSpot,
  count,
  faces,
  launchDate,
  spotsPerReferral = 25,
  variant = "card",
  fineprint = "No spam. One email when it's your turn.",
  submitLabel = "Join waitlist",
  className,
}: WaitlistProps) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [spot, setSpot] = useState<WaitlistSpot | null>(defaultSpot ?? null);
  const resultRef = useRef<HTMLDivElement>(null);
  const page = variant === "page";

  // Days to go depend on the reader's clock: none on the server and during hydration, then read from the clock.
  const days = useSyncExternalStore(
    noSubscribe,
    () => (launchDate ? daysUntil(launchDate, Date.now()) : null),
    () => null,
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const v = email.trim();
    if (!EMAIL.test(v)) {
      setError("Enter an email, like name@company.com.");
      return;
    }
    setError(null);
    setSending(true);
    try {
      const next = await onJoin(v);
      setSpot(next);
      // Hand focus to the result so keyboard and screen-reader users land on their place in line.
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "That didn't go through. Try again.");
    } finally {
      setSending(false);
    }
  };

  const launch = launchDate ? new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${launchDate.slice(0, 10)}T00:00:00Z`)) : null;
  const Heading = page ? "h1" : "h2";

  return (
    <section
      data-slot="waitlist"
      className={cn(
        "@container mx-auto flex w-full flex-col",
        page ? "max-w-2xl items-center px-4 py-16 text-center sm:px-6 sm:py-24" : "max-w-md rounded-xl border bg-card p-6 shadow-xs sm:p-8",
        className,
      )}
    >
      <div className={cn("flex flex-col gap-3", page && "items-center")}>
        {(eyebrow || launch) && (
          <p className={cn("inline-flex w-fit items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-[13px] font-medium", page ? "" : "-ml-0.5")}>
            {launch && <CalendarGlyph />}
            {eyebrow ?? (
              <span>
                Launching <time dateTime={launchDate}>{launch}</time>
              </span>
            )}
            {days !== null && days > 0 && <span className="text-muted-foreground tabular-nums">· {days === 1 ? "tomorrow" : `in ${days} days`}</span>}
          </p>
        )}
        <Heading className={cn("font-semibold text-balance", page ? "text-[36px] leading-[44px] sm:text-[48px] sm:leading-[56px]" : "text-[22px] leading-8")}>{title}</Heading>
        {lead && <p className={cn("text-pretty text-muted-foreground", page ? "text-[16px] leading-7 sm:text-[18px] sm:leading-8" : "text-[14px] leading-6")}>{lead}</p>}
      </div>

      {spot ? (
        <Joined ref={resultRef} spot={spot} perReferral={spotsPerReferral} page={page} />
      ) : (
        <form noValidate onSubmit={submit} className={cn("mt-6 flex w-full flex-col gap-2", page && "max-w-md")}>
          <div className="flex flex-col gap-2 @[22rem]:flex-row">
            <label htmlFor={id} className="sr-only">
              Email
            </label>
            <Input
              id={id}
              type="email"
              size="lg"
              autoComplete="email"
              placeholder="name@company.com"
              value={email}
              invalid={Boolean(error)}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              className="min-w-0 @[22rem]:flex-1"
            />
            <Button type="submit" size="lg" loading={sending}>
              {submitLabel}
            </Button>
          </div>
          <p id={`${id}-error`} aria-live="polite" className={cn("text-[13px] leading-5 text-red-600 dark:text-red-400", !error && "sr-only", page && "text-left")}>
            {error ?? ""}
          </p>
          {(count !== undefined || fineprint) && (
            <div className={cn("flex flex-col gap-2", page ? "items-center" : "items-start")}>
              {count !== undefined && (
                <p className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
                  {faces && faces.length > 0 && (
                    <span aria-hidden="true" className="flex -space-x-1.5">
                      {faces.slice(0, 4).map((f) => (
                        <span key={f} className="grid size-6 place-items-center rounded-full border-2 border-card bg-muted text-[10px] font-semibold text-foreground">
                          {f}
                        </span>
                      ))}
                    </span>
                  )}
                  <span>
                    <span className="font-semibold text-foreground tabular-nums">{fmt(count)}</span> people already in line
                  </span>
                </p>
              )}
              {fineprint && <p className="text-[12px] leading-5 text-muted-foreground">{fineprint}</p>}
            </div>
          )}
        </form>
      )}
    </section>
  );
}

function Joined({ spot, perReferral, page, ref }: { spot: WaitlistSpot; perReferral: number; page: boolean; ref: Ref<HTMLDivElement> }) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const linkId = useId();
  const linkRef = useRef<HTMLInputElement>(null);
  const ahead = spot.position - 1;
  const progress = spot.total ? Math.max(0.02, 1 - (spot.position - 1) / spot.total) : null;

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await writeClipboard(spot.referralUrl);
      setCopied("copied");
      timer.current = setTimeout(() => setCopied("idle"), 1600);
    } catch {
      // No clipboard access (an insecure page, a denied permission): select the link so a copy shortcut takes it.
      linkRef.current?.focus();
      linkRef.current?.select();
      setCopied("failed");
    }
  };

  return (
    <div className={cn("mt-6 flex w-full flex-col gap-5 text-left", page && "max-w-md rounded-xl border bg-card p-6 shadow-xs")}>
      <div ref={ref} tabIndex={-1} aria-live="polite" className={cn("flex flex-col gap-2 rounded-lg outline-none", focusRing)}>
        <p className="text-[13px] font-medium text-muted-foreground">You&apos;re on the list</p>
        <p className="flex items-baseline gap-2">
          <span className="text-[40px] leading-[48px] font-semibold tracking-[-0.02em] tabular-nums">#{fmt(spot.position)}</span>
          {spot.total !== undefined && <span className="text-[14px] text-muted-foreground tabular-nums">of {fmt(spot.total)}</span>}
        </p>
        {progress !== null && (
          <div role="progressbar" aria-label="Place in line" aria-valuemin={1} aria-valuemax={spot.total} aria-valuenow={spot.total! - spot.position + 1} aria-valuetext={`${fmt(ahead)} people ahead of you`} className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full origin-left rounded-full bg-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ transform: `scaleX(${progress})` }} />
          </div>
        )}
        <p className="text-[13px] leading-5 text-muted-foreground">{ahead === 0 ? "You're first in line." : `${fmt(ahead)} ${ahead === 1 ? "person" : "people"} ahead of you.`}</p>
      </div>

      <div className="flex flex-col gap-2 border-t pt-5">
        <label htmlFor={linkId} className="text-[14px] font-semibold">
          Move up by inviting friends
        </label>
        <p className="text-[13px] leading-5 text-muted-foreground">
          Each friend who joins with your link moves you up {perReferral} spots.
          {spot.referrals ? ` ${spot.referrals} joined so far.` : ""}
        </p>
        <div className="flex gap-2">
          <Input ref={linkRef} id={linkId} readOnly value={spot.referralUrl} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 font-mono text-[12.5px]" />
          <Button variant="secondary" onClick={() => void copy()} aria-label={copied === "copied" ? "Link copied" : "Copy referral link"}>
            <span aria-hidden="true">{copied === "copied" ? "Copied" : "Copy"}</span>
          </Button>
        </div>
        <p aria-live="polite" className={cn("text-[13px] leading-5 text-muted-foreground", copied !== "failed" && "sr-only")}>
          {copied === "copied" ? "Referral link copied" : copied === "failed" ? "Couldn't copy. The link is selected: press Ctrl+C or ⌘C." : ""}
        </p>
      </div>
    </div>
  );
}
