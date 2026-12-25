"use client";

/**
 * ReferralCard: a two-sided invite program in one card. The person's link with Copy (and the device's share sheet
 * where there is one), a field that turns typed or pasted addresses into chips and sends them, the credit earned so
 * far rolling up as friends pay, a row of dots toward a bonus that lights up when it unlocks, and everyone invited with
 * the step they reached: invited, joined, paid. Everything is derived from the `referrals` you pass, so it follows your
 * backend; sending and sharing are your callbacks.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { TagsInput } from "@/components/ui/some-uiux/tags-input/tags-input";
import { Odometer, RowShell, SwapText, useMotionList } from "@/lib/some-uiux/motion";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";

export type ReferralStage = "invited" | "joined" | "paid";

export interface Referral {
  id: string;
  email: string;
  /** Shown instead of the address once the friend has an account. */
  name?: string;
  stage: ReferralStage;
  /** When the invite went out (ISO date or timestamp), shown as "Mar 4" in UTC. */
  invitedAt: string | number;
}

/** A bonus for reaching a number of paying friends. */
export interface ReferralGoal {
  /** Paying friends needed, 1 to 12 (one dot each). */
  count: number;
  /** The bonus in a few words: "A free month". */
  reward: string;
  /** A line shown once it is unlocked: "ships free from today". */
  note?: string;
}

export interface ReferralCardProps {
  /** The person's invite link; Copy copies all of it. The path after the last slash is drawn in full colour. */
  link: string;
  /** Amount both sides receive, in whole units of `currency`. */
  reward: number;
  currency?: string;
  locale?: string;
  /** Default "Invite friends, both get <reward>". */
  title?: string;
  /** Default: what the friend gets and when the person earns. */
  description?: string;
  /** Everyone invited, newest first. Counts, credit and the list come from it. */
  referrals: Referral[];
  goal?: ReferralGoal;
  /** Message passed to the share sheet along with the link. */
  shareText?: string;
  /** Most addresses in one send. Default 10. */
  sendLimit?: number;
  /**
   * Sends the invites. Resolve once they went out (add them to `referrals`); reject and the chips stay with the
   * error's message. Aborted on unmount. Without it Send is hidden.
   */
  onInvite?: (emails: string[], signal: AbortSignal) => Promise<unknown> | void;
  /** Runs once the link is on the clipboard. */
  onCopy?: (link: string) => void;
  /** Runs when a share went through the share sheet. */
  onShare?: (link: string) => void;
  /** Called once when paying friends reach the goal. */
  onGoal?: (goal: ReferralGoal) => void;
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STAGES: ReferralStage[] = ["invited", "joined", "paid"];

/** Counts for a list of referrals. */
export function referralCounts(list: Referral[]) {
  let joined = 0;
  let paid = 0;
  for (const r of list) {
    if (r.stage === "paid") paid++;
    else if (r.stage === "joined") joined++;
  }
  return { invited: list.length, joined, paid };
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const SHARE = (
  <svg {...svg}>
    <path d="M8 10V2.75M5.25 5.25 8 2.5l2.75 2.75" />
    <path d="M5.5 7.5H4.25a.75.75 0 0 0-.75.75v4.5a.75.75 0 0 0 .75.75h7.5a.75.75 0 0 0 .75-.75v-4.5a.75.75 0 0 0-.75-.75H10.5" />
  </svg>
);
const ALERT = (
  <svg {...svg}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3.25M8 10.75v.25" />
  </svg>
);
const GIFT = (
  <svg {...svg}>
    <path d="M3 7.25h10v6.25H3zM2.5 5h11v2.25h-11zM8 5v8.5" />
    <path d="M8 5C7 2.75 4.75 2.75 4.75 4.1 4.75 5 6.5 5 8 5zM8 5c1-2.25 3.25-2.25 3.25-.9C11.25 5 9.5 5 8 5z" />
  </svg>
);

const formatMoney = (n: number, currency: string, locale: string) => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
const noSubscribe = () => () => {};
const shareSupported = () => typeof navigator.share === "function";

const STAGE_WORD: Record<ReferralStage, string> = { invited: "Invited", joined: "Joined", paid: "Paid" };

function Steps({ stage }: { stage: ReferralStage }) {
  const at = STAGES.indexOf(stage);
  return (
    <span aria-hidden="true" className="flex gap-0.5">
      {STAGES.map((s, i) => (
        <span
          key={s}
          className={cn(
            "h-1.5 w-3 rounded-full transition-colors duration-(--su-dur-slow) motion-reduce:transition-none",
            i > at ? "bg-foreground/10" : stage === "paid" ? "bg-emerald-600 dark:bg-emerald-400" : "bg-foreground/70",
          )}
        />
      ))}
    </span>
  );
}

export function ReferralCard({
  link,
  reward,
  currency = "USD",
  locale = "en-US",
  title,
  description,
  referrals,
  goal,
  shareText,
  sendLimit = 10,
  onInvite,
  onCopy,
  onShare,
  onGoal,
  className,
}: ReferralCardProps) {
  const uid = useId();
  const money = (n: number) => formatMoney(n, currency, locale);
  const [emails, setEmails] = useState<string[]>([]);
  const [hint, setHint] = useState<{ text: string; error?: boolean }>({ text: "Press Enter or a comma after each address" });
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");
  // The device's share sheet, where there is one; never on the server.
  const canShare = useSyncExternalStore(noSubscribe, shareSupported, () => false);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);

  const say = (text: string) => setNote((n) => (n === text ? `${text}\u00a0` : text));
  const { invited, joined, paid } = referralCounts(referrals);
  const target = goal ? Math.max(1, Math.min(12, Math.round(goal.count))) : 0;
  const unlocked = goal ? paid >= target : false;

  // Stage changes, new paying friends and the unlock are announced once, from what the list was before.
  const before = useRef<{ stages: Map<string, ReferralStage>; unlocked: boolean } | null>(null);
  const latest = useRef({ onGoal, goal });
  useEffect(() => {
    latest.current = { onGoal, goal };
  });
  useEffect(() => {
    const prev = before.current;
    before.current = { stages: new Map(referrals.map((r) => [r.id, r.stage])), unlocked };
    if (!prev) return;
    const moved = referrals.filter((r) => prev.stages.has(r.id) && prev.stages.get(r.id) !== r.stage);
    const parts = moved.map((r) => `${r.name ?? r.email} ${r.stage === "paid" ? `paid, ${formatMoney(reward, currency, locale)} earned` : r.stage}`);
    if (unlocked && !prev.unlocked && latest.current.goal) {
      parts.push(`${latest.current.goal.reward} unlocked`);
      latest.current.onGoal?.(latest.current.goal);
    }
    if (parts.length) setNote(parts.join(". "));
  }, [referrals, unlocked, reward, currency, locale]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (sending || !onInvite) return;
    if (emails.length === 0) {
      setHint({ text: "Add at least one address first", error: true });
      return;
    }
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setSending(true);
    setHint({ text: `Sending ${emails.length === 1 ? "1 invite" : `${emails.length} invites`}…` });
    try {
      await onInvite(emails, c.signal);
      if (c.signal.aborted) return;
      const n = emails.length;
      setEmails([]);
      setHint({ text: n === 1 ? "Invite sent" : `${n} invites sent` });
      say(n === 1 ? `Invite sent to ${emails[0]}` : `${n} invites sent`);
    } catch (err) {
      if (c.signal.aborted) return;
      const msg = err instanceof Error && err.message ? err.message : "The invites didn't go out. Try again.";
      setHint({ text: msg, error: true });
      say(msg);
    } finally {
      if (!c.signal.aborted) setSending(false);
    }
  };

  const share = async () => {
    try {
      await navigator.share({ url: link, text: shareText });
      onShare?.(link);
      say("Shared");
    } catch {
      // Closing the share sheet is not an error worth showing.
    }
  };

  const rows = useMotionList(referrals, (r) => r.id);
  const slash = link.lastIndexOf("/");
  const head = slash >= 0 ? link.slice(0, slash + 1).replace(/^https?:\/\//, "") : "";
  const code = slash >= 0 ? link.slice(slash + 1) : link;
  const date = (v: string | number) => {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? "" : dateText(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }), d);
  };

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container w-full max-w-[540px] rounded-2xl border bg-card text-card-foreground", className)}>
      <div className="flex flex-col gap-4 p-4 @[420px]:p-5">
        <div className="flex flex-col gap-1">
          <h3 id={`${uid}-title`} className="text-[15px] font-semibold tracking-tight">
            {title ?? `Invite friends, both get ${money(reward)}`}
          </h3>
          <p className="text-[13px] leading-relaxed text-muted-foreground">{description ?? `Share your link. The first time a friend pays, ${money(reward)} comes off their bill and ${money(reward)} lands in your credit.`}</p>
        </div>

        <div className="flex min-w-0 items-center gap-1.5">
          <p className="flex h-8 min-w-0 flex-1 items-center rounded-[9px] border bg-muted/40 px-3 text-[13px] pointer-coarse:h-10">
            <span className="sr-only">Your invite link: </span>
            {/* The host truncates first, so the code (the part people check) stays readable. */}
            <span className="min-w-0 truncate text-muted-foreground">{head}</span>
            <span className="max-w-full flex-none truncate font-medium">{code}</span>
          </p>
          <CopyButton value={link} label="Copy link" size="md" onCopy={() => onCopy?.(link)} />
          {canShare && <Button variant="secondary" size="md" aria-label="Share the link" icon={SHARE} onClick={() => void share()} />}
        </div>

        {onInvite && (
          <form onSubmit={(e) => void send(e)} className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-emails`} className="text-[12.5px] font-medium">
              Send it by email
            </label>
            <div className="flex items-start gap-1.5">
              <TagsInput
                id={`${uid}-emails`}
                aria-label="Email addresses"
                aria-describedby={`${uid}-hint`}
                value={emails}
                onValueChange={(v) => {
                  if (sending) return;
                  setEmails(v);
                  setHint({ text: v.length ? `${v.length} of ${sendLimit} · Enter on an empty field sends` : "Press Enter or a comma after each address" });
                }}
                onReject={(tag, reason) =>
                  setHint({
                    text: reason === "max" ? `Up to ${sendLimit} addresses per send` : reason === "duplicate" ? `${tag} is already in the list` : EMAIL.test(tag) ? `${tag} was already invited` : `${tag} doesn't look like an email address`,
                    error: true,
                  })
                }
                validate={(tag) => (EMAIL.test(tag) && !referrals.some((r) => r.email.toLowerCase() === tag.toLowerCase()) ? null : EMAIL.test(tag) ? "Already invited" : "Not an email address")}
                delimiters={["Enter", ",", " ", ";"]}
                max={sendLimit}
                invalid={hint.error}
                placeholder={emails.length ? "" : "name@example.com"}
                className="min-w-0 flex-1"
              />
              <Button type="submit" size="md" loading={sending}>
                {sending ? "Sending" : "Send"}
              </Button>
            </div>
            <p id={`${uid}-hint`} className={cn("flex items-center gap-1.5 text-[12px]", hint.error ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
              {hint.error && <span className="size-3.5 flex-none">{ALERT}</span>}
              <SwapText value={hint.text}>{hint.text}</SwapText>
            </p>
          </form>
        )}

        <div className="flex flex-col gap-3 border-t pt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] text-muted-foreground">Credit earned</p>
              <p className="text-2xl font-semibold tracking-tight">
                <Odometer value={paid * reward} format={money} />
              </p>
            </div>
            <dl className="flex gap-4 text-right text-[12px]">
              <div>
                <dt className="text-muted-foreground">Invited</dt>
                <dd className="font-medium tabular-nums">
                  <Odometer value={invited} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Joined</dt>
                <dd className="font-medium tabular-nums">
                  <Odometer value={joined + paid} />
                </dd>
              </div>
            </dl>
          </div>
          {goal && (
            <div className={cn("flex flex-col gap-2 rounded-xl border p-3 transition-colors duration-(--su-dur-slow)", unlocked && "border-emerald-500/40 bg-emerald-500/6")}>
              <div className="flex items-center gap-2 text-[12.5px]">
                <span className={cn("size-4 flex-none", unlocked ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>{GIFT}</span>
                <span className="min-w-0 flex-1">
                  <SwapText value={unlocked}>
                    {unlocked ? (
                      <>
                        <span className="font-medium">{`${goal.reward} unlocked`}</span>
                        {goal.note && <span className="text-muted-foreground">{` · ${goal.note}`}</span>}
                      </>
                    ) : (
                      <>
                        <span className="font-medium">{goal.reward}</span>
                        <span className="text-muted-foreground">{` when ${target} ${target === 1 ? "friend pays" : "friends pay"}`}</span>
                      </>
                    )}
                  </SwapText>
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`Paying friends toward ${goal.reward}`}
                aria-valuemin={0}
                aria-valuemax={target}
                aria-valuenow={Math.min(paid, target)}
                aria-valuetext={`${Math.min(paid, target)} of ${target} paying friends`}
                className="flex items-center gap-1.5"
              >
                {Array.from({ length: target }, (_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-2 flex-1 rounded-full transition-colors duration-(--su-dur-slow) motion-reduce:transition-none",
                      i < paid ? (unlocked ? "bg-emerald-600 dark:bg-emerald-400" : "bg-foreground") : "bg-foreground/10",
                    )}
                    style={{ transitionDelay: `${i * 40}ms` }}
                  />
                ))}
                <span className="ml-1 flex-none text-[12px] text-muted-foreground tabular-nums">{`${Math.min(paid, target)}/${target}`}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1 border-t pt-3">
          <p id={`${uid}-people`} className="text-[12px] text-muted-foreground">
            {referrals.length ? "People you invited" : "Nobody invited yet. Your link and the field above are the way in."}
          </p>
          {referrals.length > 0 && (
            // A focusable scroll box, so the list can be scrolled from the keyboard too.
            <ul aria-labelledby={`${uid}-people`} tabIndex={0} className={cn("-mx-1 max-h-[232px] overflow-y-auto rounded-lg px-1", focusRing)}>
              {rows.map((row) => {
                const r = row.item;
                const who = r.name ?? r.email;
                const word = r.stage === "paid" ? `Paid · +${money(reward)}` : STAGE_WORD[r.stage];
                return (
                  <RowShell key={row.key} row={row} innerClassName="flex items-center gap-3 border-b py-2.5 last:border-b-0">
                    <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-full bg-muted text-[11.5px] font-medium text-muted-foreground uppercase">
                      {who.replace(/[^A-Za-z]/g, "").slice(0, 2) || "·"}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[13px] font-medium">{who}</span>
                      <span className="flex min-w-0 gap-1 text-[12px] text-muted-foreground">
                        {r.name && <span className="truncate">{r.email}</span>}
                        <span className="flex-none">{`${r.name ? "· " : ""}${date(r.invitedAt)}`}</span>
                      </span>
                    </span>
                    <span className="flex flex-none flex-col items-end gap-1">
                      <span className={cn("text-[12px] font-medium", r.stage === "paid" ? "text-emerald-700 dark:text-emerald-400" : r.stage === "joined" ? "text-foreground" : "text-muted-foreground")}>
                        <SwapText value={r.stage}>{word}</SwapText>
                      </span>
                      <Steps stage={r.stage} />
                    </span>
                  </RowShell>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {note}
      </p>
    </section>
  );
}

export default ReferralCard;
