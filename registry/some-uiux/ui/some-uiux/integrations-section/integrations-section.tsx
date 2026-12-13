"use client";
/**
 * Adapted from tailark/blocks (MIT, © 2025 Irung) registry/bases/radix/dusk/blocks/integrations/one.tsx and
 * mist/blocks/integrations/two.tsx @8139698, and akash3444/calmui (MIT, © 2025 Calm UI)
 * src/registry/blocks/base/integrations-01 @cfc6171.
 *
 * IntegrationsSection: what your product connects to, for a marketing page. "grid": cards with a mark, name, category
 * and a line of text, filtered by category chips. "hub": your mark in the middle and the connectors on a ring around it,
 * with a soft pulse running along each spoke; pointing at (or focusing) a connector lights its spoke and names it below.
 * Connectors without a logo get a neutral monogram, so no third-party marks are needed.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ActionButton, ArrowLink, SectionHeading } from "../blocks/marketing/section-heading";
import type { MarketingAction } from "../blocks/marketing/marketing-utils";

export interface Integration {
  name: string;
  /** A short group such as "Messaging". The grid's filter chips are built from these. */
  category?: string;
  description?: ReactNode;
  /** Your own logo for it (an <img> or inline SVG). Without one, a monogram is drawn. */
  icon?: ReactNode;
  /** Letters for the monogram. Default: the first letters of the first two words. */
  monogram?: string;
  /** A small tag after the name, e.g. "Beta" or "Soon". */
  badge?: string;
  /** Makes the card (grid) or the node (hub) a link, e.g. to the integration's docs. */
  href?: string;
}

export interface IntegrationsSectionProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  integrations: Integration[];
  /** "grid": cards with category chips. "hub": a ring of connectors around your mark. Default "grid". */
  variant?: "grid" | "hub";
  /** Grid: category chips over the cards. Default true when the items name two or more categories. */
  filter?: boolean;
  /** Hub: your mark in the middle. Default a neutral diamond. */
  hub?: ReactNode;
  /** A call to action under the heading (hub) or under the cards (grid), e.g. "Browse all integrations". */
  action?: MarketingAction;
  /** A line under the cards or the ring, e.g. "Plus a REST API and webhooks for everything else." */
  note?: ReactNode;
  /** Heading alignment for the grid. The hub always sets its heading beside the ring. Default "center". */
  align?: "start" | "center";
  /** Section padding: "default" 56/80px, "tight" 40/56px. */
  spacing?: "default" | "tight";
  /** Hub: keep the spokes still. They also stop offscreen, in a hidden tab and with reduced motion. */
  paused?: boolean;
  className?: string;
}

/** "Chat workspace" → "CW", "Ledger" → "Le". */
export function monogramOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  const w = words[0] ?? "?";
  return w.slice(0, 1).toUpperCase() + w.slice(1, 2).toLowerCase();
}

/**
 * Gives every connector without a logo or its own monogram one that no other connector in the list uses: "Data warehouse"
 * and "Docs wiki" would both be "DW", so the second becomes "Do". Returns the list with `monogram` filled in.
 */
export function withUniqueMonograms(items: Integration[]): Integration[] {
  const taken = new Set(items.flatMap((i) => (i.monogram ? [i.monogram.toUpperCase()] : [])));
  return items.map((i) => {
    if (i.icon || i.monogram) return i;
    const words = i.name.trim().split(/\s+/).filter(Boolean);
    const first = words[0] ?? "?";
    const candidates = [monogramOf(i.name), first.slice(0, 1).toUpperCase() + first.slice(1, 2).toLowerCase(), ...words.slice(1).map((w) => (first[0] + w.slice(0, 2)).slice(0, 2))];
    const pick = candidates.find((c) => !taken.has(c.toUpperCase())) ?? candidates[0];
    taken.add(pick.toUpperCase());
    return { ...i, monogram: pick };
  });
}

/** A connector's mark: its logo, or a monogram on a neutral tile. Decorative; the name is always next to it or in its label. */
export function IntegrationMark({ integration, size = "md", className }: { integration: Integration; size?: "sm" | "md" | "lg"; className?: string }) {
  const box = { sm: "size-8 rounded-[8px] text-[11px]", md: "size-10 rounded-[10px] text-[13px]", lg: "size-12 rounded-[12px] text-[15px]" }[size];
  return (
    <span aria-hidden="true" className={cn("grid flex-none place-items-center border bg-background font-semibold tracking-[-0.01em] text-foreground shadow-xs [&>img]:size-3/5 [&>img]:object-contain [&>svg]:size-3/5", box, className)}>
      {integration.icon ?? integration.monogram ?? monogramOf(integration.name)}
    </span>
  );
}

const ALL = "All";

function Badge({ children }: { children: ReactNode }) {
  return <span className="rounded-full border px-1.5 py-px text-[11px] leading-4 font-medium text-muted-foreground">{children}</span>;
}

const ArrowUpRight = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M5 11 11 5M6 5h5v5" />
  </svg>
);

const Diamond = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-6">
    <path d="M12 2.5 21.5 12 12 21.5 2.5 12z" />
  </svg>
);

/* ── Grid ── */

function GridVariant({ integrations, filter, action, note }: Pick<IntegrationsSectionProps, "integrations" | "filter" | "action" | "note">) {
  const categories = [...new Set(integrations.map((i) => i.category).filter((c): c is string => Boolean(c)))];
  const showFilter = (filter ?? categories.length > 1) && categories.length > 1;
  const [active, setActive] = useState(ALL);
  const shown = active === ALL ? integrations : integrations.filter((i) => i.category === active);
  const listId = useId();

  return (
    <>
      {showFilter && (
        <div role="group" aria-label="Filter by category" className="mb-6 flex flex-wrap justify-center gap-1.5">
          {[ALL, ...categories].map((c) => {
            const on = c === active;
            const count = c === ALL ? integrations.length : integrations.filter((i) => i.category === c).length;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                aria-controls={listId}
                onClick={() => setActive(c)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-10",
                  on ? "border-foreground bg-foreground text-background" : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                  focusRing,
                )}
              >
                {c}
                <span className={cn("tabular-nums", on ? "text-background/70" : "text-muted-foreground/80")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}
      <p role="status" className="sr-only">
        {showFilter ? `${shown.length} ${shown.length === 1 ? "integration" : "integrations"}${active === ALL ? "" : ` in ${active}`}` : ""}
      </p>
      <ul id={listId} className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
        {shown.map((i) => (
          <li
            key={i.name}
            className={cn(
              "group/card relative flex gap-4 rounded-2xl border bg-card p-5 text-card-foreground",
              i.href && "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))]",
            )}
          >
            <IntegrationMark integration={i} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-6 font-semibold">
                {i.href ? (
                  // The link stretches over the whole card; the name stays its accessible text.
                  <a href={i.href} className={cn("rounded-[4px] after:absolute after:inset-0 after:rounded-2xl after:content-['']", focusRing, "focus-visible:outline-offset-4")}>
                    {i.name}
                  </a>
                ) : (
                  i.name
                )}
                {i.badge && <Badge>{i.badge}</Badge>}
              </h3>
              {i.category && <p className="text-[12.5px] text-muted-foreground">{i.category}</p>}
              {i.description && <p className="mt-1 text-[14px] leading-[22px] text-pretty text-muted-foreground">{i.description}</p>}
            </div>
            {i.href && (
              <span aria-hidden="true" className="flex-none self-start text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/card:text-foreground">
                <ArrowUpRight />
              </span>
            )}
          </li>
        ))}
      </ul>
      {(action || note) && (
        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          {action && <ArrowLink action={action} />}
          {note && <p className="max-w-md text-pretty text-[14px] text-muted-foreground">{note}</p>}
        </div>
      )}
    </>
  );
}

/* ── Hub ── */

/** The most connectors one ring holds legibly. Nodes sit on a ring of 38cqw (38% of the ring box's width). */
const MAX_NODES = 8;

function HubVariant({ integrations, hub, note, paused }: Pick<IntegrationsSectionProps, "integrations" | "hub" | "note" | "paused">) {
  const nodes = integrations.slice(0, MAX_NODES);
  const rest = integrations.length - nodes.length;
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(false);
  const ring = useRef<HTMLDivElement>(null);
  const captionId = useId();

  // Spokes pulse only while the ring is on screen, the tab is visible and motion is allowed.
  useEffect(() => {
    const el = ring.current;
    if (!el || paused) return setRunning(false);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let seen = false;
    const update = () => setRunning(seen && !document.hidden && !mq.matches);
    const io = new IntersectionObserver((e) => {
      seen = e.some((x) => x.isIntersecting);
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    mq.addEventListener("change", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      mq.removeEventListener("change", update);
    };
  }, [paused]);

  const current = nodes[active];
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-5">
      <div ref={ring} className="@container relative aspect-square w-full">
        {/* Guide rings, under everything. */}
        <span aria-hidden="true" className="absolute inset-[12%] rounded-full border border-dashed" />
        <span aria-hidden="true" className="absolute inset-[30%] rounded-full border border-dashed opacity-60" />
        {nodes.map((n, i) => {
          const angle = (360 / nodes.length) * i - 90;
          const on = i === active;
          return (
            <span
              key={`spoke-${n.name}`}
              aria-hidden="true"
              style={{ "--su-hub-angle": `${angle}deg`, "--su-hub-delay": `${(i * 3.2) / nodes.length}s` } as CSSProperties}
              className="absolute top-1/2 left-1/2 h-px w-[38cqw] origin-left [transform:rotate(var(--su-hub-angle))]"
            >
              <span className={cn("absolute inset-0 transition-colors duration-(--su-dur) ease-(--su-ease-out)", on ? "bg-foreground/45" : "bg-border")} />
              <span
                className={cn(
                  "absolute top-1/2 left-0 size-1.5 -translate-y-1/2 rounded-full bg-[color:var(--su-accent,var(--primary))] opacity-0",
                  running && "animate-[su-hub-pulse_3.2s_var(--su-ease-inout)_infinite] [animation-delay:var(--su-hub-delay)]",
                )}
              />
            </span>
          );
        })}
        <span className="absolute top-1/2 left-1/2 grid size-[22cqw] max-h-24 max-w-24 -translate-1/2 place-items-center rounded-[24%] border bg-card text-foreground shadow-sm [&>svg]:size-2/5">
          {hub ?? <Diamond />}
        </span>
        {nodes.map((n, i) => {
          const angle = (360 / nodes.length) * i - 90;
          const on = i === active;
          const Tag = n.href ? "a" : "button";
          return (
            <Tag
              key={n.name}
              {...(n.href ? { href: n.href } : { type: "button" as const })}
              aria-describedby={on ? captionId : undefined}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              style={{ "--su-hub-angle": `${angle}deg` } as CSSProperties}
              className={cn(
                "absolute top-1/2 left-1/2 rounded-[12px] [transform:translate(-50%,-50%)_rotate(var(--su-hub-angle))_translateX(38cqw)_rotate(calc(var(--su-hub-angle)*-1))]",
                focusRing,
              )}
            >
              <span className="sr-only">{n.name}</span>
              <IntegrationMark
                integration={n}
                size="lg"
                className={cn("transition-[border-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out)", on && "border-foreground/50 shadow-[0_0_0_3px_color-mix(in_srgb,var(--foreground)_8%,transparent)]")}
              />
            </Tag>
          );
        })}
      </div>
      {/* Not a live region: hovering would announce every connector the pointer crosses. A focused node is described by it. */}
      <div id={captionId} className="flex min-h-[68px] w-full flex-col items-center gap-1 text-center">
        {current && (
          <>
            <p className="flex items-center gap-2 text-[15px] font-semibold">
              {current.name}
              {current.badge && <Badge>{current.badge}</Badge>}
            </p>
            {(current.category || current.description) && (
              <p className="max-w-sm text-pretty text-[14px] leading-[22px] text-muted-foreground">
                {current.category && <span className="text-foreground/80">{current.category}</span>}
                {current.category && current.description ? " · " : null}
                {current.description}
              </p>
            )}
          </>
        )}
      </div>
      {(rest > 0 || note) && (
        <p className="text-center text-[13px] text-muted-foreground">
          {rest > 0 && `+${rest} more. `}
          {note}
        </p>
      )}
    </div>
  );
}

export function IntegrationsSection({
  eyebrow,
  title,
  lead,
  integrations,
  variant = "grid",
  filter,
  hub,
  action,
  note,
  align = "center",
  spacing = "default",
  paused = false,
  className,
}: IntegrationsSectionProps) {
  const marked = withUniqueMonograms(integrations);
  return (
    <section data-slot="integrations-section" className={cn("@container mx-auto w-full max-w-6xl px-4 sm:px-6", spacing === "tight" ? "py-10 sm:py-14" : "py-14 sm:py-20", className)}>
      {variant === "hub" ? (
        <div className="grid items-center gap-10 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @4xl:gap-12">
          <div className="flex flex-col items-start gap-6">
            <SectionHeading eyebrow={eyebrow} title={title} lead={lead} align="start" />
            {action && <ActionButton action={action} variant="secondary" size="md" />}
          </div>
          <HubVariant integrations={marked} hub={hub} note={note} paused={paused} />
        </div>
      ) : (
        <>
          <SectionHeading eyebrow={eyebrow} title={title} lead={lead} align={align} className="mb-8 sm:mb-10" />
          <GridVariant integrations={marked} filter={filter} action={action} note={note} />
        </>
      )}
    </section>
  );
}
