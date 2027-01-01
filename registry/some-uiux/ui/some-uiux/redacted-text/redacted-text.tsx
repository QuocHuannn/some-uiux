"use client";
/* Redacted Text: AI output with personal data masked. Each value sits under a soft bar labelled with its type, sized to the
   real value so revealing never reflows the paragraph. A click reveals it for a while (a hairline wick shows the time
   left), Reveal all holds every value open, the legend toggles one type, and copying puts [Type] for what is still hidden. */

import { Fragment, useEffect, useId, useMemo, useRef, useState, type ClipboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";

export type RedactionKind = "name" | "email" | "card" | "address" | "phone" | "token" | (string & {});

export interface RedactedItem {
  id?: string;
  kind: RedactionKind;
  value: string;
  /** The word on the bar; defaults to the kind, capitalised. */
  label?: string;
}
export type RedactedSegment = string | RedactedItem;

export interface RedactionRange {
  id?: string;
  start: number;
  end: number;
  kind: RedactionKind;
  label?: string;
}

export interface RedactionEvent {
  action: "reveal" | "mask" | "reveal-all" | "hide-all" | "reveal-kind" | "mask-kind" | "copy";
  item?: { id: string; kind: RedactionKind; label: string };
  kind?: RedactionKind;
  hiddenCount: number;
  totalCount: number;
  timestamp: number;
}

export interface RedactedTextProps {
  segments?: RedactedSegment[];
  text?: string;
  redactions?: RedactionRange[];
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  revealMs?: number;
  pauseOnHover?: boolean;
  tone?: "neutral" | "tinted";
  revealedIds?: string[];
  defaultRevealedIds?: string[];
  onRevealedChange?: (ids: string[]) => void;
  onReveal?: (event: RedactionEvent) => void;
  allowRevealAll?: boolean;
  allowCopy?: boolean;
  showLegend?: boolean;
  showAudit?: boolean;
  loading?: boolean;
  onCancel?: () => void;
  error?: string | null;
  onRetry?: () => void;
  auditLabel?: string | ((event: RedactionEvent) => string);
  emptyMessage?: string;
  ariaLabel?: string;
  className?: string;
}

type Item = Required<Pick<RedactedItem, "kind" | "value">> & { id: string; label: string };
type Part = string | Item;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The event for something the reader just did, stamped with the time of the call. */
const eventNow = (action: RedactionEvent["action"], hiddenCount: number, totalCount: number, extra: Partial<RedactionEvent>): RedactionEvent => ({ action, hiddenCount, totalCount, timestamp: Date.now(), ...extra });

/** Text plus character ranges to segments. Out-of-bounds indices are clamped; overlapping ranges are skipped. */
export function segmentsFromRanges(text: string, ranges: RedactionRange[]): RedactedSegment[] {
  const sorted = [...ranges].map((r) => ({ ...r, start: Math.max(0, Math.min(text.length, r.start)), end: Math.max(0, Math.min(text.length, r.end)) })).filter((r) => r.end > r.start).sort((a, b) => a.start - b.start);
  const out: RedactedSegment[] = [];
  let at = 0;
  for (const r of sorted) {
    if (r.start < at) continue;
    if (r.start > at) out.push(text.slice(at, r.start));
    out.push({ id: r.id, kind: r.kind, label: r.label, value: text.slice(r.start, r.end) });
    at = r.end;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/* Per-type tints: [bar fill/ring/ink classes, legend swatch]. Unknown kinds are neutral. */
const TINT: Record<string, { bar: string; dot: string }> = {
  name: { bar: "[--rt:#0ea5c6] dark:[--rt:#38bdf8]", dot: "bg-[#0ea5c6] dark:bg-[#0e6c8c]" },
  email: { bar: "[--rt:#0ea5c6] dark:[--rt:#38bdf8]", dot: "bg-[#0ea5c6] dark:bg-[#0e6c8c]" },
  phone: { bar: "[--rt:#e5486b] dark:[--rt:#fb7185]", dot: "bg-[#e5486b] dark:bg-[#9b3550]" },
  token: { bar: "[--rt:#c58a06] dark:[--rt:#facc15]", dot: "bg-[#c58a06] dark:bg-[#8a6a10]" },
  card: { bar: "[--rt:#16a37a] dark:[--rt:#34d399]", dot: "bg-[#16a37a] dark:bg-[#1b7a5c]" },
  address: { bar: "[--rt:#8b5cf6] dark:[--rt:#a78bfa]", dot: "bg-[#8b5cf6] dark:bg-[#6346b8]" },
};
const NEUTRAL_BAR = "[--rt:color-mix(in_srgb,var(--foreground)_45%,transparent)]";
const NEUTRAL_DOT = "bg-[color-mix(in_srgb,var(--foreground)_22%,var(--card))]";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-3.5" } as const;
const EyeOff = () => (
  <svg {...S}>
    <path d="M2 2l12 12M6.6 6.6a2 2 0 0 0 2.8 2.8M4.3 4.4C2.9 5.3 2 6.6 1.5 8c1 2.6 3.6 4.5 6.5 4.5 1.3 0 2.5-.4 3.5-1M7 3.6c.3 0 .7-.1 1-.1 2.9 0 5.5 1.9 6.5 4.5-.3.8-.7 1.5-1.2 2.1" />
  </svg>
);
const Eye = () => (
  <svg {...S}>
    <path d="M1.5 8C2.5 5.4 5.1 3.5 8 3.5s5.5 1.9 6.5 4.5c-1 2.6-3.6 4.5-6.5 4.5S2.5 10.6 1.5 8Z" />
    <circle cx="8" cy="8" r="2" />
  </svg>
);
const Copy = () => (
  <svg {...S}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
    <path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" />
  </svg>
);

export function RedactedText({
  segments,
  text,
  redactions,
  title,
  subtitle,
  icon,
  revealMs = 5000,
  pauseOnHover = true,
  tone = "neutral",
  revealedIds,
  defaultRevealedIds,
  onRevealedChange,
  onReveal,
  allowRevealAll = true,
  allowCopy = false,
  showLegend = true,
  showAudit = true,
  loading = false,
  onCancel,
  error = null,
  onRetry,
  auditLabel,
  emptyMessage = "Nothing to show yet.",
  ariaLabel,
  className,
}: RedactedTextProps) {
  const uid = useId();
  const parts: Part[] = useMemo(() => {
    const segs = segments ?? (text !== undefined ? segmentsFromRanges(text, redactions ?? []) : []);
    let n = 0;
    return segs.map((s) => (typeof s === "string" ? s : { id: s.id ?? `${s.kind}-${n++}`, kind: s.kind, value: s.value, label: s.label ?? cap(s.kind) }));
  }, [segments, text, redactions]);
  const items = parts.filter((p): p is Item => typeof p !== "string");

  const [ownIds, setOwnIds] = useState<string[]>(defaultRevealedIds ?? []);
  const shownIds = revealedIds ?? ownIds;
  // Revealed by Reveal all or a legend type: held open, no wick.
  const [held, setHeld] = useState(false);
  const [heldKinds, setHeldKinds] = useState<string[]>([]);
  const [audit, setAudit] = useState("");
  const locked = loading || !!error;
  const isShown = (it: Item) => !locked && (held || heldKinds.includes(it.kind) || shownIds.includes(it.id));
  const hiddenCount = items.filter((it) => !isShown(it)).length;

  const fire = (action: RedactionEvent["action"], extra: Partial<RedactionEvent>, hidden = hiddenCount) => {
    const e = eventNow(action, hidden, items.length, extra);
    onReveal?.(e);
    const word = e.item ? `${e.item.label}` : e.kind ? cap(e.kind) : "";
    const line =
      typeof auditLabel === "function"
        ? auditLabel(e)
        : action === "copy"
          ? `Copied with ${hidden} of ${items.length} items masked.`
          : action === "reveal"
            ? `${word} revealed. ${hidden} of ${items.length} hidden.`
            : action === "mask"
              ? `${word} masked again. ${hidden} of ${items.length} hidden.`
              : action === "reveal-all"
                ? `All ${items.length} items revealed.`
                : action === "hide-all"
                  ? `All ${items.length} items hidden.`
                  : `${word} ${action === "reveal-kind" ? "revealed" : "masked"}. ${hidden} of ${items.length} hidden.`;
    setAudit(auditLabel && typeof auditLabel === "string" ? `${auditLabel}: ${line}` : line);
  };

  const setIds = (ids: string[]) => {
    setOwnIds(ids);
    onRevealedChange?.(ids);
  };

  const toggle = (it: Item) => {
    if (locked) return;
    const open = isShown(it);
    if (open && (held || heldKinds.includes(it.kind))) return;
    const next = open ? shownIds.filter((x) => x !== it.id) : [...shownIds, it.id];
    setIds(next);
    fire(open ? "mask" : "reveal", { item: it, kind: it.kind }, hiddenCount + (open ? 1 : -1));
  };
  const remask = (it: Item) => {
    if (!shownIds.includes(it.id)) return;
    setIds(shownIds.filter((x) => x !== it.id));
    fire("mask", { item: it, kind: it.kind }, hiddenCount + 1);
  };

  const kinds = [...new Set(items.map((i) => i.kind))];
  const labelOf = (k: string) => items.find((i) => i.kind === k)?.label ?? cap(k);

  const copyText = (only?: Part[]) => (only ?? parts).map((p) => (typeof p === "string" ? p : isShown(p) ? p.value : `[${p.label}]`)).join("");

  // Selecting prose to copy puts [Type] for every value still hidden.
  const onCopy = (e: ClipboardEvent<HTMLDivElement>) => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const frag = sel.getRangeAt(0).cloneContents();
    frag.querySelectorAll<HTMLElement>("[data-redact]").forEach((el) => {
      const shown = el.dataset.shown === "true";
      el.replaceWith(document.createTextNode(shown ? (el.dataset.value ?? "") : `[${el.dataset.label}]`));
    });
    frag.querySelectorAll("[data-redact-skip]").forEach((el) => el.remove());
    e.clipboardData.setData("text/plain", frag.textContent ?? "");
    e.preventDefault();
    fire("copy", {});
  };

  const empty = parts.length === 0;

  return (
    <div className={cn("w-full", className)}>
      <section
        aria-label={ariaLabel ?? (typeof title === "string" ? title : "Redacted text")}
        aria-busy={loading || undefined}
        className={cn(
          "relative @container rounded-[16px] border border-border bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]",
          loading && "border-transparent",
        )}
      >
        {loading && (
          <span aria-hidden className="pointer-events-none absolute -inset-px rounded-[16px] p-[1.5px] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)] animate-[su-fade-in_var(--su-dur-slow)_var(--su-ease-out)_both] motion-reduce:animate-none print:hidden">
            <span className="block size-full rounded-[16px] bg-[conic-gradient(from_var(--rt-a,0deg),transparent_0_60%,color-mix(in_srgb,var(--su-accent,var(--primary))_80%,transparent)_80%,transparent_100%)] [animation:su-rt-spin_1.6s_linear_infinite] motion-reduce:[animation:none] motion-reduce:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_60%,transparent)]" />
          </span>
        )}
        <style>{`@property --rt-a{syntax:"<angle>";inherits:false;initial-value:0deg}@keyframes su-rt-spin{to{--rt-a:360deg}}@keyframes su-rt-wick{from{transform:scaleX(1)}to{transform:scaleX(0)}}`}</style>

        {(title || subtitle || icon || allowRevealAll || allowCopy) && (
          <header className="flex flex-wrap items-start gap-x-3 gap-y-2.5 px-5 pt-4 pb-1">
            {icon && <span aria-hidden className="grid size-8 flex-none place-items-center rounded-[9px] border border-border bg-card [&>svg]:size-4">{icon}</span>}
            {(title || subtitle) && (
              <div className="min-w-0 flex-1">
                {title && <h3 className="text-[15px] leading-5 font-semibold">{title}</h3>}
                {subtitle && <p className="text-[13px] leading-5 text-muted-foreground">{subtitle}</p>}
              </div>
            )}
            <div className={cn("flex flex-wrap items-center gap-1.5", icon ? "ml-auto" : "w-full @[520px]:ml-auto @[520px]:w-auto")}>
              <span className="inline-flex h-8 min-w-[8.5rem] items-center justify-center gap-1.5 rounded-full border border-border bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] px-3 text-[13px] text-muted-foreground tabular-nums">
                <EyeOff />
                {locked ? "Locked" : `${hiddenCount} item${hiddenCount === 1 ? "" : "s"} hidden`}
              </span>
              {allowCopy && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Copy />}
                  disabled={locked || empty}
                  className="rounded-full"
                  onClick={() => {
                    void writeClipboard(copyText());
                    fire("copy", {});
                  }}
                >
                  Copy text
                </Button>
              )}
              {allowRevealAll && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={held ? <EyeOff /> : <Eye />}
                  disabled={locked || empty}
                  aria-pressed={held}
                  className="rounded-full"
                  onClick={() => {
                    const next = !held;
                    setHeld(next);
                    if (!next) {
                      setIds([]);
                      setHeldKinds([]);
                    }
                    fire(next ? "reveal-all" : "hide-all", {}, next ? 0 : items.length);
                  }}
                >
                  {held ? "Hide all" : "Reveal all"}
                </Button>
              )}
              {loading && onCancel && (
                <Button variant="ghost" size="sm" className="rounded-full" onClick={onCancel}>
                  Stop scan
                </Button>
              )}
            </div>
          </header>
        )}

        {error && (
          <div role="alert" className="mx-5 mt-3 flex flex-wrap items-center gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--su-danger,#dc2626)_30%,transparent)] bg-[color-mix(in_srgb,var(--su-danger,#dc2626)_7%,var(--card))] px-3 py-2 text-[13px]">
            <span className="min-w-0 flex-1 text-[color-mix(in_srgb,var(--su-danger,#dc2626)_80%,var(--foreground))]">{error}</span>
            {onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Retry
              </Button>
            )}
          </div>
        )}

        <div onCopy={onCopy} className="px-5 pt-3 pb-4 text-[14.5px] leading-[26.5px] [overflow-wrap:anywhere]">
          {empty ? (
            <p className="text-muted-foreground">{emptyMessage}</p>
          ) : (
            <p>
              {parts.map((p, i) => {
                if (typeof p === "string") {
                  // Punctuation right after a bar stays on the bar's line.
                  const lead = typeof parts[i - 1] !== "string" && i > 0 ? (p.match(/^[,.;:!?)]+/)?.[0] ?? "") : "";
                  return <Fragment key={i}>{p.slice(lead.length)}</Fragment>;
                }
                const next = parts[i + 1];
                const glue = typeof next === "string" ? (next.match(/^[,.;:!?)]+/)?.[0] ?? "") : "";
                const bar = (
                  <Bar
                    item={p}
                    shown={isShown(p)}
                    timed={!held && !heldKinds.includes(p.kind) && shownIds.includes(p.id) && revealedIds === undefined}
                    locked={locked}
                    tone={tone}
                    revealMs={Math.min(30000, Math.max(1500, revealMs))}
                    pauseOnHover={pauseOnHover}
                    onToggle={() => toggle(p)}
                    onExpire={() => remask(p)}
                  />
                );
                return glue ? (
                  <span key={p.id} className="whitespace-nowrap">
                    {bar}
                    {glue}
                  </span>
                ) : (
                  <Fragment key={p.id}>{bar}</Fragment>
                );
              })}
            </p>
          )}
        </div>

        {showLegend && kinds.length > 0 && (
          <footer className="flex flex-wrap gap-x-1 gap-y-1 border-t border-border px-3 py-2.5">
            {kinds.map((k) => {
              const on = !locked && (held || heldKinds.includes(k));
              const n = items.filter((i) => i.kind === k).length;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  disabled={locked}
                  aria-label={`${on ? "Hide" : "Reveal"} every ${labelOf(k)} (${n})`}
                  onClick={() => {
                    const next = on ? heldKinds.filter((x) => x !== k) : [...heldKinds, k];
                    if (on && held) {
                      setHeld(false);
                      setHeldKinds(kinds.filter((x) => x !== k));
                    } else setHeldKinds(next);
                    const after = items.filter((it) => !(next.includes(it.kind) || (!on && held) || shownIds.includes(it.id))).length;
                    fire(on ? "mask-kind" : "reveal-kind", { kind: k }, after);
                  }}
                  className={cn("flex h-7 items-center gap-2 rounded-full px-2 text-[13px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] hover:text-foreground disabled:opacity-60", on && "bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] text-foreground", focusRing)}
                >
                  <span aria-hidden className={cn("h-2 w-4 rounded-full", tone === "tinted" ? (TINT[k]?.dot ?? NEUTRAL_DOT) : NEUTRAL_DOT)} />
                  {labelOf(k)}
                  <span className="text-[11.5px] tabular-nums">{n}</span>
                </button>
              );
            })}
          </footer>
        )}
      </section>
      {showAudit && (
        <p id={`${uid}-audit`} role="status" className="mt-2 min-h-5 px-1 text-[12.5px] leading-5 text-muted-foreground">
          {audit}
        </p>
      )}
    </div>
  );
}

function Bar({
  item,
  shown,
  timed,
  locked,
  tone,
  revealMs,
  pauseOnHover,
  onToggle,
  onExpire,
}: {
  item: Item;
  shown: boolean;
  timed: boolean;
  locked: boolean;
  tone: "neutral" | "tinted";
  revealMs: number;
  pauseOnHover: boolean;
  onToggle: () => void;
  onExpire: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const wick = useRef<HTMLSpanElement>(null);
  // Reduced motion: no moving wick, but the item still re-masks after revealMs (paused while held).
  useEffect(() => {
    if (!timed || paused || !window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(onExpire, revealMs);
    return () => window.clearTimeout(t);
  }, [timed, paused, revealMs, onExpire]);
  const tint = tone === "tinted" ? (TINT[item.kind]?.bar ?? NEUTRAL_BAR) : NEUTRAL_BAR;
  return (
    <span data-redact="" data-shown={shown} data-value={item.value} data-label={item.label} className={cn("relative mx-px inline-grid align-baseline", tint)}>
      <button
        type="button"
        aria-expanded={shown}
        disabled={locked}
        aria-label={shown ? `${item.label}: ${item.value}. Press to mask` : `Hidden ${item.label.toLowerCase()}. Press to reveal`}
        onClick={onToggle}
        onPointerEnter={() => pauseOnHover && setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocus={() => pauseOnHover && setPaused(true)}
        onBlur={() => setPaused(false)}
        className={cn("group relative col-start-1 row-start-1 inline-grid rounded-full text-left disabled:cursor-not-allowed", focusRing)}
      >
        <span aria-hidden={!shown} className={cn("col-start-1 row-start-1 px-1.5 transition-[filter,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", shown ? "opacity-100 blur-0" : "pointer-events-none opacity-0 blur-[5px] select-none")}>
          {item.value}
        </span>
        <span
          aria-hidden
          data-redact-skip=""
          className={cn(
            "col-start-1 row-start-1 my-[3px] flex items-center justify-center overflow-hidden rounded-full border px-2 text-[12.5px] leading-none whitespace-nowrap transition-[opacity,border-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
            "border-[color-mix(in_srgb,var(--rt)_38%,transparent)] text-[color-mix(in_srgb,var(--rt)_92%,var(--foreground))]",
            "bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--rt)_14%,var(--card))_0_3px,color-mix(in_srgb,var(--rt)_7%,var(--card))_3px_6px)]",
            "pointer-fine:group-hover:border-[color-mix(in_srgb,var(--rt)_65%,transparent)] pointer-fine:group-hover:text-foreground",
            shown ? "opacity-0" : "opacity-100",
          )}
        >
          {item.label}
        </span>
      </button>
      {timed && shown && (
        <span
          ref={wick}
          aria-hidden
          data-redact-skip=""
          onAnimationEnd={onExpire}
          className="pointer-events-none absolute inset-x-1.5 bottom-[2px] h-px origin-left bg-[color-mix(in_srgb,var(--rt)_80%,var(--foreground))] motion-reduce:hidden"
          style={{ animation: `su-rt-wick ${revealMs}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }}
        />
      )}
    </span>
  );
}

export default RedactedText;
