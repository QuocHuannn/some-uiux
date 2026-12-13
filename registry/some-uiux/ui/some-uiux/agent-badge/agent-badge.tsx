"use client";
/* Agent Badge: the access an AI agent carries, drawn as an ID badge on a clip. Issuer band, who carries it, the scopes it may
   use (toggles when editable), a spend-cap meter, a ring for time left, the masked key and a foot line with the last check.
   Expired or revoked: the badge greys and a stamp crosses it. */

import { useId, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type AgentBadgeState = "issuing" | "active" | "checked" | "denied" | "expired" | "revoked";

export interface AgentBadgeScope {
  id: string;
  label: string;
  granted: boolean;
}

export interface AgentBadgeProps {
  agent: { name: string; role?: string; avatar?: ReactNode };
  issuer?: string;
  scopes?: AgentBadgeScope[];
  /** Makes every scope a toggle: granted solid, the rest dashed. Off once expired or revoked. */
  onScopeToggle?: (id: string) => void;
  cap?: { spent: number; limit: number; currency?: string };
  /** Time left: a label and the share of the badge's life left, 0 to 1. */
  expires?: { label: string; left: number };
  keyTail?: string;
  keyPrefix?: string;
  state?: AgentBadgeState;
  check?: { tool: string; ok: boolean; at?: string; reason?: string };
  clip?: boolean;
  footer?: ReactNode;
  className?: string;
}

const money = (n: number, currency = "USD") => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n);

const Clock = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden className="size-3.5">
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3.2l2 1.3" />
  </svg>
);
const Tick = ({ ok }: { ok: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
    {ok ? <path d="m3.5 8.5 3 3 6-7" /> : <path d="m4.5 4.5 7 7m0-7-7 7" />}
  </svg>
);

export function AgentBadge({ agent, issuer, scopes = [], onScopeToggle, cap, expires, keyTail, keyPrefix = "ks_live_", state = "active", check, clip = true, footer, className }: AgentBadgeProps) {
  const uid = useId();
  const dead = state === "expired" || state === "revoked";
  const live = state === "active" || state === "checked" || state === "denied";
  const editable = !!onScopeToggle && !dead;
  const shown = editable ? scopes : scopes.filter((s) => s.granted);
  const capShare = cap ? Math.min(1, Math.max(0, cap.spent / Math.max(cap.limit, 0.0001))) : 0;
  const left = expires ? Math.min(1, Math.max(0, expires.left)) : 0;
  const R = 6.5;
  const C = 2 * Math.PI * R;

  const foot =
    state === "issuing" ? (
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="size-1.5 animate-pulse rounded-full bg-[var(--su-accent,var(--primary))] motion-reduce:animate-none" />
        Issuing…
      </span>
    ) : state === "checked" || state === "denied" ? (
      <span key={`${state}-${check?.tool}`} className={cn("flex min-w-0 items-center gap-2 animate-[su-word_var(--su-dur)_var(--su-ease-out)_both] motion-reduce:animate-none", state === "checked" ? "text-[#11804f] dark:text-[#4fdca0]" : "text-[#c42a2a] dark:text-[#ff7b7b]")}>
        <Tick ok={state === "checked"} />
        <span className="min-w-0 truncate">
          {state === "checked" ? "Let through" : "Turned away"}
          {check && (
            <>
              {" · "}
              <span className="font-mono text-[12px]">{check.tool}</span>
              {check.reason ? ` · ${check.reason}` : check.at ? ` · ${check.at}` : ""}
            </>
          )}
        </span>
      </span>
    ) : state === "expired" ? (
      <span className="flex items-center gap-2 text-muted-foreground">
        <Clock />
        Expired{expires?.label && expires.label !== "0 days" ? ` · was ${expires.label}` : ""}
      </span>
    ) : state === "revoked" ? (
      <span className="flex items-center gap-2 text-muted-foreground">
        <Tick ok={false} />
        Revoked · every call is turned away
      </span>
    ) : (
      <span className="flex items-center gap-2 text-muted-foreground">
        <Clock />
        {expires ? `Valid ${expires.label}` : "Valid"}
      </span>
    );

  return (
    <div className={cn("relative mx-auto flex w-[300px] max-w-full flex-col items-center", className)}>
      {clip && (
        <div aria-hidden className="relative z-10 -mb-[18px] flex flex-col items-center">
          <span className="h-9 w-[18px] rounded-t-[3px] bg-gradient-to-b from-[#1c2330] to-[#2b3444] dark:from-[#0d1117] dark:to-[#1f2632]" />
          <span className="-mt-1 h-[22px] w-9 rounded-[5px] border border-black/10 bg-gradient-to-b from-[#f2f3f5] via-[#c9ccd2] to-[#e7e8eb] shadow-[0_1px_2px_rgb(0_0_0/0.25)]" />
          <span className={cn("mt-1.5 h-2 w-11 rounded-full transition-colors duration-(--su-dur) motion-reduce:transition-none", live ? "bg-[#16a35b] dark:bg-[#2fd18a]" : state === "issuing" ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_70%,transparent)]" : "bg-[#3a3f48]")} />
        </div>
      )}
      <article
        aria-label={`${agent.name}${issuer ? `, issued by ${issuer}` : ""}`}
        className={cn(
          "relative w-full overflow-hidden rounded-[22px] border border-black/5 bg-[#fbfaf8] text-foreground shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.06)] transition-[filter,opacity] duration-(--su-dur) dark:border-white/10 dark:bg-[#1d1f23]",
          dead && "opacity-80 grayscale",
        )}
      >
        <div className="flex h-[68px] items-end justify-between bg-[#141414] px-5 pb-[18px] font-mono text-[11px] tracking-[0.12em] text-white/80 uppercase dark:bg-[#141619]">
          <span className="truncate">{issuer}</span>
          <span>Agent</span>
        </div>

        <div className="px-5 pt-5">
          <div className="flex items-center gap-3">
            {agent.avatar && <span className="grid size-12 flex-none place-items-center overflow-hidden rounded-[10px] bg-[#c9f2e0] [&>*]:size-full">{agent.avatar}</span>}
            <div className="min-w-0">
              <p className="truncate text-[19px] leading-6 font-semibold tracking-[-0.01em]">{agent.name}</p>
              {agent.role && <p className="truncate text-[13px] text-muted-foreground">{agent.role}</p>}
            </div>
          </div>

          {shown.length > 0 && (
            <>
              <p id={`${uid}-scopes`} className="mt-5 font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">
                May use
              </p>
              <ul aria-labelledby={`${uid}-scopes`} className="mt-2 flex flex-wrap gap-1.5">
                {shown.map((s) => {
                  const chip = cn(
                    "inline-flex h-[28px] items-center rounded-[6px] border px-2 font-mono text-[12.5px] transition-[background-color,border-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                    s.granted ? "border-transparent bg-[#141414] text-white dark:bg-[#ecebe8] dark:text-[#141414]" : "border-dashed border-[color-mix(in_srgb,var(--foreground)_28%,transparent)] text-muted-foreground",
                  );
                  return (
                    <li key={s.id}>
                      {editable ? (
                        <button type="button" aria-pressed={s.granted} onClick={() => onScopeToggle?.(s.id)} className={cn(chip, "cursor-pointer hover:border-[color-mix(in_srgb,var(--foreground)_50%,transparent)]", focusRing)}>
                          {s.label}
                        </button>
                      ) : (
                        <span className={chip}>{s.label}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {(cap || expires) && (
            <div className="mt-5 flex items-end gap-3">
              {cap && (
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-x-2 text-[12.5px] whitespace-nowrap">
                    <span className="text-muted-foreground">Spend cap</span>
                    <span className="tabular-nums text-muted-foreground">
                      {money(cap.spent, cap.currency)} of {money(cap.limit, cap.currency)}
                    </span>
                  </p>
                  <div role="meter" aria-label="Spend cap" aria-valuemin={0} aria-valuemax={cap.limit} aria-valuenow={cap.spent} aria-valuetext={`${money(cap.spent, cap.currency)} of ${money(cap.limit, cap.currency)}`} className="mt-1.5 h-[5px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)]">
                    <div className="h-full rounded-full bg-[#141414] transition-[width] duration-(--su-dur-slow) ease-(--su-ease-in-out) motion-reduce:transition-none dark:bg-[#ecebe8]" style={{ width: `${capShare * 100}%` }} />
                  </div>
                </div>
              )}
              {expires && (
                <span className="flex flex-none items-center gap-2 text-[12.5px] text-muted-foreground">
                  <svg viewBox="0 0 16 16" aria-hidden className="size-[18px] -rotate-90">
                    <circle cx="8" cy="8" r={R} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={2} />
                    <circle cx="8" cy="8" r={R} fill="none" stroke="currentColor" className="text-foreground" strokeWidth={2} strokeDasharray={`${C * left} ${C}`} strokeLinecap="round" />
                  </svg>
                  {expires.label}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 border-t border-dashed border-[color-mix(in_srgb,var(--foreground)_16%,transparent)] px-5 pt-3.5 pb-4">
          {keyTail && (
            <p className="font-mono text-[12.5px] text-muted-foreground">
              <span aria-hidden>
                {keyPrefix}••••{keyTail}
              </span>
              <span className="sr-only">
                {keyPrefix} ending in {keyTail}
              </span>
            </p>
          )}
          <p role="status" className="mt-3 flex min-h-5 items-center text-[13px]">
            {foot}
          </p>
          {footer && <div className="mt-3">{footer}</div>}
        </div>

        {dead && (
          <span aria-hidden className="pointer-events-none absolute top-[46%] left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[14deg] rounded-[6px] border-[2.5px] border-[#c0392b] px-3 py-1 font-mono text-[22px] font-bold tracking-[0.18em] text-[#c0392b] uppercase opacity-90 mix-blend-multiply dark:border-[#ef5d4f] dark:text-[#ef5d4f] dark:mix-blend-normal">
            {state}
          </span>
        )}
        {dead && <span className="sr-only">{state === "expired" ? "This badge has expired." : "This badge was revoked."}</span>}
      </article>
    </div>
  );
}

export default AgentBadge;
