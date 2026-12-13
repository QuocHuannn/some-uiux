"use client";
/** @registry name="permission-grant" type="ui" title="Permission Grant" description="A request for a standing capability: who asks, what an allow lets it do, and how long to allow it (once, this session or always), with a receipt and Revoke." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/permission-grant.tsx @37792a4. */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";

/** How long an allow lasts: this one call, until the session ends, or from now on. */
export type GrantScope = "once" | "session" | "always";
export type GrantStatus = "pending" | GrantScope | "denied";
export type GrantRisk = "low" | "medium" | "high";

export interface PermissionGrantProps {
  /** What the assistant asks to be able to do: "Read your calendar". */
  capability: ReactNode;
  /** Who asks: an agent, a tool or a connected app. */
  requester: string;
  /** A small mark for the requester. Default: its initials. */
  requesterIcon?: ReactNode;
  /** Why it asks, in its own words. */
  reason?: ReactNode;
  /** What an allow gives it, one line each. */
  reach: string[];
  /** The exact target, shown in mono: an account, a folder, a host. */
  resource?: string;
  /** High hides "Always" and says why. Default "low". */
  risk?: GrantRisk;
  /** Which lengths to offer. Default all three ("always" drops out at high risk). */
  scopes?: GrantScope[];
  defaultScope?: GrantScope;
  /** Controlled decision. Without it the card keeps its own. */
  status?: GrantStatus;
  defaultStatus?: GrantStatus;
  /** Allow (with its length) or Deny. */
  onDecide?: (decision: GrantScope | "denied") => void;
  /** Adds "Revoke" to an allowed card, and "Change" to a denied one; both go back to pending. */
  onRevoke?: () => void;
  className?: string;
}

const SCOPE_LABEL: Record<GrantScope, string> = { once: "Once", session: "This session", always: "Always" };
const RECEIPT: Record<Exclude<GrantStatus, "pending">, string> = {
  once: "Allowed once",
  session: "Allowed for this session",
  always: "Always allowed",
  denied: "Denied",
};
const RISK: Record<GrantRisk, { label: string; cls: string }> = {
  low: { label: "Low risk", cls: "bg-muted text-muted-foreground" },
  medium: { label: "Medium risk", cls: "bg-amber-500/14 text-amber-800 dark:text-amber-300" },
  high: { label: "High risk", cls: "bg-red-500/12 text-red-700 dark:text-red-300" },
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** A request for a standing capability, with how long to allow it: once, this session or always. */
export function PermissionGrant({
  capability,
  requester,
  requesterIcon,
  reason,
  reach,
  resource,
  risk = "low",
  scopes = ["once", "session", "always"],
  defaultScope,
  status: statusProp,
  defaultStatus = "pending",
  onDecide,
  onRevoke,
  className,
}: PermissionGrantProps) {
  const offered = scopes.filter((s) => !(risk === "high" && s === "always"));
  const fallback: GrantScope = defaultScope && offered.includes(defaultScope) ? defaultScope : offered.includes("session") ? "session" : (offered[0] ?? "once");
  const [picked, setScope] = useState<GrantScope>(fallback);
  // The length on offer can shrink after a pick (risk turns high, scopes change): never act on one that is gone.
  const scope = offered.includes(picked) ? picked : fallback;
  const [own, setOwn] = useState<GrantStatus>(defaultStatus);
  const status = statusProp ?? own;
  const id = useId();
  const receiptRef = useRef<HTMLButtonElement | HTMLDivElement | null>(null);
  const pendingRef = useRef<HTMLButtonElement>(null);
  // Focus follows the decision: to the receipt once the buttons are gone, back to Allow once they return.
  const moved = useRef<"receipt" | "pending" | null>(null);
  useEffect(() => {
    if (moved.current === "receipt" && status !== "pending") receiptRef.current?.focus({ preventScroll: true });
    if (moved.current === "pending" && status === "pending") pendingRef.current?.focus({ preventScroll: true });
    moved.current = null;
  }, [status]);

  const decide = (d: GrantScope | "denied") => {
    moved.current = "receipt";
    if (statusProp === undefined) setOwn(d);
    onDecide?.(d);
  };
  const revoke = () => {
    moved.current = "pending";
    if (statusProp === undefined) setOwn("pending");
    onRevoke?.();
  };

  const allowed = status !== "pending" && status !== "denied";

  return (
    <section aria-labelledby={`${id}-title`} data-slot="permission-grant" data-status={status} className={cn("w-full max-w-md overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <div className="flex items-start gap-3 px-4 pb-3 pt-3.5">
        <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-lg border bg-muted/60 text-[12px] font-semibold text-muted-foreground [&>svg]:size-4">
          {requesterIcon ?? initials(requester)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate text-[13px] text-muted-foreground">
              <span className="font-semibold text-foreground">{requester}</span> asks for access
            </p>
            {risk !== "low" && <span className={cn("flex-none rounded-full px-2 py-0.5 text-[11.5px] font-medium", RISK[risk].cls)}>{RISK[risk].label}</span>}
          </div>
          <h3 id={`${id}-title`} className="mt-0.5 text-[15px] leading-snug font-semibold">
            {capability}
          </h3>
          {reason && <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{reason}</p>}
        </div>
      </div>

      <div className="px-4 pb-3.5">
        {resource && <p className="mb-2.5 truncate rounded-md bg-muted/60 px-2.5 py-1.5 font-mono text-[12px] text-foreground/80">{resource}</p>}
        <p id={`${id}-reach`} className="mb-1.5 text-[12px] text-muted-foreground">
          Allowing lets it
        </p>
        <ul aria-labelledby={`${id}-reach`} className="grid gap-1">
          {reach.map((r) => (
            <li key={r} className="flex items-start gap-2 text-[13.5px] leading-snug">
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mt-[2px] size-3.5 flex-none text-muted-foreground">
                <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" />
              </svg>
              <span className="min-w-0">{r}</span>
            </li>
          ))}
        </ul>
        {risk === "high" && scopes.includes("always") && <p className="mt-2.5 text-[12.5px] leading-snug text-muted-foreground">High-risk access can be allowed once or for this session, never for good.</p>}
      </div>

      <div className="@container border-t bg-muted/30 px-4 py-2.5">
        {status === "pending" ? (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {offered.length > 1 ? (
              <SegmentedControl size="sm" aria-label="Allow for how long" value={scope} onValueChange={(v) => setScope(v as GrantScope)} options={offered.map((s) => ({ value: s, label: SCOPE_LABEL[s] }))} className="w-full @[24rem]:w-auto" />
            ) : (
              <span className="text-[12.5px] text-muted-foreground">{SCOPE_LABEL[offered[0] ?? "once"]}</span>
            )}
            <div className="flex w-full gap-2 @[24rem]:ml-auto @[24rem]:w-auto">
              <Button variant="secondary" size="sm" className="flex-1 pointer-coarse:h-11 pointer-coarse:px-4 @[24rem]:flex-none" onClick={() => decide("denied")}>
                Deny
              </Button>
              <Button ref={pendingRef} size="sm" className="flex-1 pointer-coarse:h-11 pointer-coarse:px-4 @[24rem]:flex-none" onClick={() => decide(scope)}>
                Allow
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-7 items-center justify-between gap-3">
            <div
              ref={onRevoke ? undefined : (el) => void (receiptRef.current = el)}
              tabIndex={onRevoke ? undefined : -1}
              role="status"
              className={cn("inline-flex min-w-0 items-center gap-1.5 rounded-md text-[13px] font-medium outline-none", allowed ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}
            >
              <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 flex-none">
                {allowed ? <path d="M2.5 6.5l2.5 2.5 4.5-5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /> : <path d="m3 3 6 6M9 3 3 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
              </svg>
              <span className="truncate">{RECEIPT[status]}</span>
            </div>
            {onRevoke && (
              <Button ref={(el) => void (receiptRef.current = el)} variant="ghost" size="sm" className="pointer-coarse:h-11" onClick={revoke}>
                {allowed ? "Revoke" : "Change"}
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default PermissionGrant;
