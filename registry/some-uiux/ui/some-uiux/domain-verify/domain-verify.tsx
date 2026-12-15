"use client";
/** @registry name="domain-verify" type="ui" title="Domain Verify" description="Connect a custom domain in one card: type it, copy the DNS records it needs, and watch a checker ask several resolvers in turn. Each record lands on valid, not found or wrong value with a one-line fix, a meter shows how many resolvers agree, and the card ends on verified. Check again, retry after a failed lookup, or remove the domain." */

/*
 * Domain Verify. Phases: enter → checking → (fix | error | verified). Adding cleans the input (protocol, path, port,
 * trailing dot), validates it and builds the records synchronously. While checking, one effect owns the poll: it
 * calls `check` with an AbortController, then either finishes (every record valid → verified; any wrong value → fix),
 * or waits `pollInterval` and polls again, up to `maxChecks`. A hidden tab holds the next poll until it is visible.
 * Remove, a new check and unmount abort the request and the timer. Callbacks run in handlers or in the poll's
 * promise callbacks, never inside a state updater. One polite live region speaks each outcome once.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Button } from "../button";
import { Input } from "../input";
import { Spinner } from "../spinner";
import { CopyButton } from "../copy-button/copy-button";

export type DnsRecordType = "A" | "AAAA" | "CNAME" | "TXT" | "MX" | "CAA";

export interface DnsRecord {
  id: string;
  type: DnsRecordType;
  /** Host, relative to the zone ("@" for the apex). */
  host: string;
  value: string;
  /** Optional short purpose, e.g. "Routes traffic". */
  purpose?: string;
}

export type RecordStatus = "valid" | "missing" | "wrong";

export interface RecordResult {
  id: string;
  status: RecordStatus;
  /** What the resolvers returned instead, for a wrong value. */
  found?: string;
  /** A one-line fix shown under the record. */
  fix?: string;
}

export interface CheckResult {
  records: RecordResult[];
  /** How many resolvers already return the expected answers. */
  resolvers: { agree: number; total: number };
}

export type DomainPhase = "enter" | "checking" | "fix" | "error" | "verified";

export interface DomainVerifyProps {
  title?: string;
  description?: string;
  defaultDomain?: string;
  /** Start with `defaultDomain` already added and checking, as on a settings page for a saved domain. Default false. */
  defaultAdded?: boolean;
  /** Builds the records for a cleaned domain. Default: a CNAME (an A record for an apex) and an ownership TXT. */
  recordsFor?: (domain: string) => DnsRecord[];
  /**
   * One lookup. `poll` counts lookups within a round (from 1); `round` counts rounds (Add, Check again, Retry).
   * Without it the card simulates propagation, including one wrong value in the first round.
   */
  lookup?: (request: { domain: string; records: DnsRecord[]; signal: AbortSignal; poll: number; round: number }) => Promise<CheckResult>;
  /** Ms between lookups while waiting. Default 1200. */
  pollInterval?: number;
  /** Lookups per round before the card stops and asks to check again. Default 8. */
  maxChecks?: number;
  onPhaseChange?: (phase: DomainPhase) => void;
  onVerified?: (domain: string) => void;
  onRemove?: (domain: string) => void;
  className?: string;
}

/** Strips a protocol, credentials, path, port and trailing dot, and lowercases. */
export function cleanDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .replace(/^[^@/]*@/, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.+$/, "");
}

export const isDomain = (d: string) => d.length <= 253 && /^(?!-)(?:[a-z0-9-]{1,63}(?<!-)\.)+[a-z]{2,63}$/.test(d);

/** The registrable zone, naively the last two labels. */
export const zoneOf = (d: string) => d.split(".").slice(-2).join(".");

/** A short stable token from the domain, so the TXT value never changes between renders. */
export function tokenFor(d: string): string {
  let h = 2166136261;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36).padStart(7, "0");
}

export function defaultRecords(domain: string): DnsRecord[] {
  const apex = domain === zoneOf(domain);
  const host = apex ? "@" : domain.slice(0, -zoneOf(domain).length - 1);
  return [
    apex ? { id: "route", type: "A", host: "@", value: "203.0.113.24", purpose: "Routes traffic" } : { id: "route", type: "CNAME", host, value: "edge.quillhost.net", purpose: "Routes traffic" },
    { id: "owner", type: "TXT", host: apex ? "_quill-verify" : `_quill-verify.${host}`, value: `quill-site=${tokenFor(domain)}`, purpose: "Proves ownership" },
  ];
}

/**
 * The built-in propagation. Round 1: nothing, then the ownership record, then a stale route record (stop and fix).
 * Later rounds: the other records hold, and the route record turns valid once every resolver agrees.
 */
export function simulateCheck(records: DnsRecord[], poll: number, round: number): CheckResult {
  const total = 5;
  const agree = Math.min(total, round === 1 ? poll - 1 : poll + 2);
  return {
    resolvers: { agree, total },
    records: records.map((r, i) => {
      if (i > 0) return { id: r.id, status: round > 1 || poll >= 2 ? "valid" : "missing" };
      if (round === 1 && poll >= 3) return { id: r.id, status: "wrong", found: r.type === "A" ? "198.51.100.7" : "old-site.quillhost.net", fix: `Replace the old ${r.type} value with the one above and turn off any proxying.` };
      return { id: r.id, status: agree === total ? "valid" : "missing" };
    }),
  };
}

const STATUS_LABEL: Record<RecordStatus | "checking" | "idle", string> = { valid: "Valid", missing: "Not found", wrong: "Wrong value", checking: "Checking", idle: "Waiting" };

const Glyph = ({ status }: { status: RecordStatus | "checking" | "idle" }) => {
  if (status === "checking") return <Spinner className="size-3.5" label="" />;
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
      {status === "valid" ? <path d="m4 8.5 2.5 2.5L12 5.5" /> : null}
      {status === "wrong" ? (
        <>
          <path d="M8 2.5 14 13H2L8 2.5Z" />
          <path d="M8 6.5v3M8 11.25v.25" />
        </>
      ) : null}
      {status === "missing" || status === "idle" ? <circle cx="8" cy="8" r="5.25" strokeDasharray="2.5 2" /> : null}
    </svg>
  );
};

const statusTone = (s: RecordStatus | "checking" | "idle") => (s === "valid" ? STATE_TEXT.finished : s === "wrong" ? "text-destructive" : "text-muted-foreground");

export function DomainVerify({
  title = "Connect a domain",
  description = "Point a domain you own at this site. We check DNS for you.",
  defaultDomain = "",
  defaultAdded = false,
  recordsFor = defaultRecords,
  lookup,
  pollInterval = 1200,
  maxChecks = 8,
  onPhaseChange,
  onVerified,
  onRemove,
  className,
}: DomainVerifyProps) {
  const uid = useId();
  const [draft, setDraft] = useState(defaultDomain);
  const [invalid, setInvalid] = useState("");
  const startAdded = defaultAdded && isDomain(cleanDomain(defaultDomain));
  const [domain, setDomain] = useState(() => (startAdded ? cleanDomain(defaultDomain) : ""));
  const [records, setRecords] = useState<DnsRecord[]>(() => (startAdded ? recordsFor(cleanDomain(defaultDomain)) : []));
  const [results, setResults] = useState<Record<string, RecordResult>>({});
  const [resolvers, setResolvers] = useState({ agree: 0, total: 5 });
  const [phase, setPhase] = useState<DomainPhase>(startAdded ? "checking" : "enter");
  const [error, setError] = useState("");
  const [live, setLive] = useState("");
  const [run, setRun] = useState(startAdded ? 1 : 0);
  const [attempt, setAttempt] = useState(startAdded ? 1 : 0);
  const inputRef = useRef<HTMLInputElement>(null);
  const domainRef = useRef<HTMLParagraphElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const focusNext = useRef<"input" | "domain" | null>(null);
  const cb = useRef({ lookup, onPhaseChange, onVerified, pollInterval, maxChecks });
  useEffect(() => {
    cb.current = { lookup, onPhaseChange, onVerified, pollInterval, maxChecks };
  });
  // A saved domain starts in "checking"; report that phase once it is on screen.
  const startedChecking = useRef(startAdded);
  useEffect(() => {
    if (startedChecking.current) cb.current.onPhaseChange?.("checking");
  }, []);

  const go = (next: DomainPhase) => {
    setPhase(next);
    cb.current.onPhaseChange?.(next);
  };

  // One lookup per (run, attempt) while checking; the next lookup is scheduled from its result.
  useEffect(() => {
    if (phase !== "checking" || attempt === 0) return;
    const ctrl = new AbortController();
    const { lookup: fn, maxChecks: max } = cb.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A pretend round trip to the resolvers when no lookup is given.
    const job: Promise<CheckResult> = fn
      ? fn({ domain, records, signal: ctrl.signal, poll: attempt, round: run })
      : new Promise((resolve) => {
          timer = setTimeout(() => resolve(simulateCheck(records, attempt, run)), 650);
        });
    let onVisible: (() => void) | undefined;
    job.then(
      (res) => {
        if (ctrl.signal.aborted) return;
        setResults(Object.fromEntries(res.records.map((r) => [r.id, r])));
        setResolvers(res.resolvers);
        const wrong = res.records.filter((r) => r.status === "wrong").length;
        const done = res.records.length > 0 && res.records.every((r) => r.status === "valid");
        if (done) {
          // The footer button goes away on verified: move focus to the domain if it was there.
          if (footerRef.current?.contains(document.activeElement)) focusNext.current = "domain";
          go("verified");
          setLive(`${domain} is verified. All ${records.length} records are valid.`);
          cb.current.onVerified?.(domain);
        } else if (wrong) {
          go("fix");
          setLive(`${wrong === 1 ? "One record has" : `${wrong} records have`} the wrong value. See the fix under the record.`);
        } else if (attempt >= max) {
          go("fix");
          setLive("Records not found yet. DNS changes can take a while; check again later.");
        } else {
          const next = () => {
            timer = setTimeout(() => setAttempt((a) => a + 1), cb.current.pollInterval);
          };
          if (document.hidden) {
            onVisible = () => {
              if (document.hidden) return;
              document.removeEventListener("visibilitychange", onVisible!);
              onVisible = undefined;
              next();
            };
            document.addEventListener("visibilitychange", onVisible);
          } else next();
        }
      },
      (err: unknown) => {
        if (ctrl.signal.aborted) return;
        const msg = err instanceof Error && err.message ? err.message : "The DNS lookup failed.";
        setError(msg);
        go("error");
        setLive(`Couldn't check DNS. ${msg}`);
      },
    );
    return () => {
      ctrl.abort();
      clearTimeout(timer);
      if (onVisible) document.removeEventListener("visibilitychange", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one lookup per attempt; domain and records are fixed for a run
  }, [phase, run, attempt]);

  useLayoutEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    (target === "input" ? inputRef.current : domainRef.current)?.focus();
  });

  const startRun = () => {
    setRun((r) => r + 1);
    setAttempt(1);
    setError("");
    setResults({});
    go("checking");
    setLive("Checking DNS records.");
  };

  const add = (e: FormEvent) => {
    e.preventDefault();
    const d = cleanDomain(draft);
    if (!isDomain(d)) {
      setInvalid(d ? `“${d}” is not a domain name. Try something like docs.example.com.` : "Enter a domain name.");
      return;
    }
    setInvalid("");
    setDraft(d);
    setDomain(d);
    setRecords(recordsFor(d));
    setResolvers({ agree: 0, total: 5 });
    focusNext.current = "domain";
    startRun();
  };

  const remove = () => {
    const d = domain;
    setDomain("");
    setRecords([]);
    setResults({});
    setAttempt(0);
    go("enter");
    setLive(`${d} removed.`);
    focusNext.current = "input";
    onRemove?.(d);
  };

  const checking = phase === "checking";
  const rowStatus = (id: string): RecordStatus | "checking" | "idle" => {
    const s = results[id]?.status;
    if (checking && s !== "valid") return "checking";
    return s ?? "idle";
  };
  const wrongCount = Object.values(results).filter((r) => r.status === "wrong").length;
  const headline =
    phase === "verified"
      ? { text: "Verified", tone: STATE_TEXT.finished, glyph: "valid" as const }
      : phase === "error"
        ? { text: "Couldn't check", tone: "text-destructive", glyph: "wrong" as const }
        : phase === "fix"
          ? { text: wrongCount ? "Needs a fix" : "Not found yet", tone: wrongCount ? "text-destructive" : "text-muted-foreground", glyph: wrongCount ? ("wrong" as const) : ("missing" as const) }
          : { text: "Checking", tone: "text-muted-foreground", glyph: "checking" as const };

  return (
    <section aria-labelledby={`${uid}-t`} className={cn("@container w-full max-w-[640px] min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-sm", className)}>
      <header className="flex items-start gap-3 p-4 sm:p-5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground" aria-hidden>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" className="size-4.5">
            <circle cx="8" cy="8" r="6" />
            <path d="M2 8h12M8 2c1.8 1.7 2.6 3.7 2.6 6S9.8 12.3 8 14M8 2C6.2 3.7 5.4 5.7 5.4 8s.8 4.3 2.6 6" />
          </svg>
        </span>
        <div className="min-w-0">
          <h3 id={`${uid}-t`} className="text-sm font-semibold">
            {title}
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        </div>
      </header>

      {phase === "enter" ? (
        <form onSubmit={add} className="flex flex-col gap-2 border-t border-border p-4 sm:p-5" noValidate>
          <label htmlFor={`${uid}-d`} className="text-sm font-medium">
            Domain
          </label>
          <div className="flex flex-col gap-2 @md:flex-row">
            <Input
              ref={inputRef}
              id={`${uid}-d`}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (invalid) setInvalid("");
              }}
              placeholder="docs.example.com"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              inputMode="url"
              invalid={!!invalid}
              aria-describedby={invalid ? `${uid}-e` : `${uid}-h`}
              className="min-w-0 flex-1"
            />
            <Button type="submit">Add domain</Button>
          </div>
          {invalid ? (
            <p id={`${uid}-e`} className="text-xs text-destructive">
              {invalid}
            </p>
          ) : (
            <p id={`${uid}-h`} className="text-xs text-muted-foreground">
              A subdomain like docs.example.com, or the bare domain.
            </p>
          )}
        </form>
      ) : (
        <>
          <div className="flex items-center gap-3 border-t border-border px-4 py-3 sm:px-5">
            <p ref={domainRef} tabIndex={-1} className="min-w-0 flex-1 truncate font-mono text-sm font-medium outline-none" title={domain}>
              {domain}
            </p>
            <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-xs font-medium", headline.tone)}>
              <Glyph status={headline.glyph} />
              <span key={headline.text} className="animate-[su-domain-verify-swap_160ms_ease-out] motion-reduce:animate-none">
                {headline.text}
              </span>
            </span>
            <Button variant="ghost" size="xs" aria-label={`Remove ${domain}`} onClick={remove} icon={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>} />
          </div>

          <ul aria-label="DNS records" className="border-t border-border">
            <li aria-hidden className="hidden grid-cols-[64px_minmax(0,0.8fr)_minmax(0,1.4fr)_112px] gap-3 px-5 pt-3 text-[11px] font-medium tracking-wide text-muted-foreground uppercase @lg:grid">
              <span>Type</span>
              <span>Host</span>
              <span>Value</span>
              <span className="text-right">Status</span>
            </li>
            {records.map((r, i) => {
              const s = rowStatus(r.id);
              const res = results[r.id];
              return (
                <li key={r.id} className="animate-[su-domain-verify-swap_160ms_ease-out_both] border-b border-border px-4 py-3 last:border-b-0 motion-reduce:animate-none sm:px-5" style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 @lg:grid-cols-[64px_minmax(0,0.8fr)_minmax(0,1.4fr)_112px]">
                    <span className="w-fit rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold">{r.type}</span>
                    <span className="truncate font-mono text-xs" title={r.host}>
                      <span className="sr-only">Host </span>
                      {r.host}
                    </span>
                    <div className="col-span-3 row-start-2 flex min-w-0 items-center gap-1 @lg:col-span-1 @lg:col-start-3 @lg:row-start-1">
                      <code className="min-w-0 flex-1 truncate rounded-md border border-border bg-muted/50 px-2 py-1 font-mono text-xs" title={r.value}>
                        <span className="sr-only">Value </span>
                        {r.value}
                      </code>
                      <CopyButton value={r.value} label={`Copy ${r.type} value`} iconOnly variant="ghost" size="xs" />
                    </div>
                    <span className={cn("col-start-3 row-start-1 inline-flex items-center justify-end gap-1.5 text-xs font-medium @lg:col-start-4", statusTone(s))}>
                      <Glyph status={s} />
                      <span key={s} className="animate-[su-domain-verify-swap_160ms_ease-out] motion-reduce:animate-none">
                        {STATUS_LABEL[s]}
                      </span>
                    </span>
                  </div>
                  {res?.status === "wrong" ? (
                    <p className="mt-2 text-xs text-muted-foreground @lg:pl-[76px]">
                      {res.found ? (
                        <>
                          Resolvers return <code className="font-mono text-foreground">{res.found}</code>.{" "}
                        </>
                      ) : null}
                      {res.fix}
                    </p>
                  ) : r.purpose ? (
                    <p className="mt-1.5 text-xs text-muted-foreground @lg:pl-[76px]">{r.purpose}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <footer ref={footerRef} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <div className="flex gap-1" aria-hidden>
                {Array.from({ length: resolvers.total }, (_, i) => (
                  <span key={i} className={cn("h-1.5 w-5 rounded-full transition-colors duration-200 motion-reduce:transition-none", i < resolvers.agree ? (phase === "verified" ? "bg-current " + STATE_TEXT.finished : "bg-primary") : "bg-muted")} />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {phase === "error" ? error : phase === "verified" ? "HTTPS is set up. The domain is live." : `${resolvers.agree} of ${resolvers.total} resolvers see the records`}
              </p>
            </div>
            {phase === "verified" ? null : (
              <Button size="sm" variant={phase === "checking" ? "secondary" : "primary"} loading={checking} onClick={startRun}>
                {checking ? "Checking" : phase === "error" ? "Retry" : "Check again"}
              </Button>
            )}
          </footer>
        </>
      )}
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

export default DomainVerify;
