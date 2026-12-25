"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { formatUsd } from "@/lib/some-uiux/status";
import { useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import type { AgentSnapshot } from "@/lib/some-uiux/types";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { Avatar, AvatarGroup } from "@/components/ui/some-uiux/avatar";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Progress, segmentReadout, type ProgressSegment } from "@/components/ui/some-uiux/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";

/* ── Types ── */

export interface PageHeaderCrumb {
  label: string;
  href?: string;
}

export interface PageHeaderPerson {
  label: string;
  src?: string;
  icon?: ReactNode;
}

export interface PageHeaderStatus {
  label: string;
  tone?: BadgeTone;
  /** A small dot before the label. Default true. */
  dot?: boolean;
}

export interface PageHeaderMeta {
  id: string;
  label?: string;
  icon?: ReactNode;
  content: ReactNode;
}

export interface PageHeaderProgress {
  /** Done so far, out of `total`. Ignored when `segments` is given. */
  value?: number;
  /** A bar in parts (done, in progress...): the line reads the first part; each part with a label has a tooltip. */
  segments?: ProgressSegment[];
  total: number;
  /** "issues" in "31 of 40 issues". */
  unit?: string;
  /** Accessible name of the bar. Default "Progress". */
  label?: string;
  /** Replaces the line above the bar. */
  text?: ReactNode;
}

export interface PageHeaderTab {
  value: string;
  label: string;
  count?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /** Route tabs: give every tab an href; they become links in a nav landmark. */
  href?: string;
}

export interface PageHeaderAction {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Return a string (e.g. "Following") to announce it in a polite status region. */
  onSelect?: () => string | void | Promise<string | void>;
  danger?: boolean;
  disabled?: boolean;
}

export interface PageHeaderProps {
  breadcrumbs?: PageHeaderCrumb[];
  /** A small tile beside the title (and in the compact bar). Decorative. */
  icon?: ReactNode;
  title?: ReactNode;
  /** Names the page when `title` isn't plain text. */
  titleText?: string;
  status?: PageHeaderStatus;
  description?: ReactNode;
  owner?: PageHeaderPerson;
  members?: PageHeaderPerson[];
  /** Members shown before "+N". Default 4. */
  membersMax?: number;
  /**
   * The target day. A day alone, "2026-09-30", reads "Sep 30" for everyone; other text is shown as it is. A Date or a number
   * is read on the calendar of whoever runs it, as the date picker gives it, so a day from your server should be the text.
   */
  due?: Date | string | number;
  meta?: PageHeaderMeta[];
  progress?: PageHeaderProgress;
  /** Variant "run": show the run's spend in the meta row. Default true. */
  spend?: boolean;
  tabs?: PageHeaderTab[];
  tab?: string;
  defaultTab?: string;
  onTabChange?: (value: string) => void;
  primaryAction?: PageHeaderAction;
  actions?: PageHeaderAction[];
  moreActions?: PageHeaderAction[];
  /** Fold into a sticky compact bar after ~16px of scroll. Default true. */
  condense?: boolean;
  /** The element that scrolls. Default: the window. */
  scrollContainer?: RefObject<HTMLElement | null>;
  variant?: "default" | "run";
  run?: AgentRun;
  paused?: boolean;
  onPause?: () => string | void;
  onResume?: () => string | void;
  onStop?: () => string | void;
  onShare?: () => string | void;
  children?: ReactNode;
  className?: string;
}

/* ── Glyphs ── */

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const MoreGlyph = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3.5" cy="8" r="1.25" />
    <circle cx="8" cy="8" r="1.25" />
    <circle cx="12.5" cy="8" r="1.25" />
  </svg>
);
/** The "More actions" button. The Menu clones its trigger with the popup ARIA, ref and handlers: they go on the button, not a wrapper. */
const MoreTrigger = (props: ComponentProps<typeof Button>) => (
  <Tooltip content="More actions">
    <Button {...props} variant="secondary" size="md" aria-label="More actions" icon={<MoreGlyph />} />
  </Tooltip>
);
const CalendarGlyph = () => (
  <svg {...svg}>
    <rect x="2.5" y="3.5" width="11" height="10" rx="1.75" />
    <path d="M2.5 6.75h11M5.5 2v2.5M10.5 2v2.5" />
  </svg>
);
const CoinGlyph = () => (
  <svg {...svg}>
    <circle cx="8" cy="8" r="6" />
    <path d="M9.75 6.1c-.3-.55-.95-.85-1.75-.85-1 0-1.75.5-1.75 1.25 0 1.75 3.5.85 3.5 2.75 0 .75-.75 1.25-1.75 1.25-.85 0-1.5-.35-1.8-.95M8 4.25v1M8 10.75v1" />
  </svg>
);
const PauseGlyph = () => (
  <svg {...svg}>
    <path d="M6 4v8M10 4v8" />
  </svg>
);
const PlayGlyph = () => (
  <svg {...svg}>
    <path d="M5.25 3.6v8.8L12 8z" />
  </svg>
);
const StopGlyph = () => (
  <svg {...svg}>
    <rect x="4" y="4" width="8" height="8" rx="1.5" />
  </svg>
);
const ShareGlyph = () => (
  <svg {...svg}>
    <path d="M8 10V2.5M5 5.25 8 2.25l3 3M3.5 8.5v3.75c0 .7.55 1.25 1.25 1.25h6.5c.7 0 1.25-.55 1.25-1.25V8.5" />
  </svg>
);

/* ── Helpers ── */

/** A run's status: a pending approval needs you, then failed, running, done. */
export function runStatus(snap: AgentSnapshot | undefined, paused?: boolean): PageHeaderStatus | undefined {
  if (!snap) return undefined;
  if (snap.approvals.some((a) => !a.decision)) return { label: "Needs you", tone: "warning" };
  if (snap.actors.some((a) => a.state === "failed") || snap.tasks.some((t) => t.outcome === "failure")) return { label: "Failed", tone: "danger" };
  if (paused) return { label: "Paused", tone: "neutral" };
  if (snap.actors.some((a) => a.state === "busy" || a.state === "blocked") || snap.tasks.some((t) => !t.outcome)) return { label: "Running", tone: "info" };
  return { label: "Done", tone: "success" };
}

export function formatDue(due: Date | string | number): string {
  const day = typeof due === "string";
  if (day && !/^\d{4}-\d{2}-\d{2}$/.test(due)) return due;
  return new Date(day ? `${due}T12:00:00` : due).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const GAP = 8;
const sum = (ws: number[]) => (ws.length ? ws.reduce((a, b) => a + b, 0) + GAP * (ws.length - 1) : 0);

interface Fit {
  /** Secondary actions shown in the row (the rest fold into the menu). */
  shown: number;
  iconOnly: boolean;
  primaryIcon: boolean;
}

/** Labels first, then icons only, then fold the last ones into the menu, then the primary's label. */
export function fitActions(avail: number, w: { labelled: number[]; icon: number[]; primary: number; primaryIcon: number; more: number }, hasMore: boolean, narrow: boolean): Fit {
  const n = w.labelled.length;
  const total = (list: number[], primary: number, menu: boolean) => sum([...list, ...(menu ? [w.more] : []), ...(primary ? [primary] : [])]);
  if (total(w.labelled, w.primary, hasMore) <= avail) return { shown: n, iconOnly: false, primaryIcon: false };
  for (let k = n; k >= 0; k--) {
    if (total(w.icon.slice(0, k), w.primary, hasMore || k < n) <= avail) return { shown: k, iconOnly: true, primaryIcon: false };
  }
  return { shown: 0, iconOnly: true, primaryIcon: narrow };
}

/* ── Component ── */

export function PageHeader({
  breadcrumbs,
  icon,
  title,
  titleText,
  status,
  description,
  owner,
  members,
  membersMax = 4,
  due,
  meta,
  progress,
  spend = true,
  tabs,
  tab,
  defaultTab,
  onTabChange,
  primaryAction,
  actions,
  moreActions,
  condense = true,
  scrollContainer,
  variant = "default",
  run,
  paused,
  onPause,
  onResume,
  onStop,
  onShare,
  children,
  className,
}: PageHeaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [avail, setAvail] = useState(0);
  const [fit, setFit] = useState<Fit>({ shown: Infinity, iconOnly: false, primaryIcon: false });
  const [condensed, setCondensed] = useState(false);
  const [openTab, setOpenTab] = useState(defaultTab);
  // The first tab is open once it is there, which can be after mount, and stays open when others come before it.
  if (openTab === undefined && tabs?.[0]) setOpenTab(tabs[0].value);
  const [announce, setAnnounce] = useState("");

  /* Run variant: explicit props win. */
  const snap = useAgentSnapshot(variant === "run" ? run : undefined);
  const isRun = variant === "run" && !!snap;
  const runFinished = isRun && ["Done", "Failed"].includes(runStatus(snap)?.label ?? "");
  const st = status ?? (isRun ? runStatus(snap, paused) : undefined);
  const agents = isRun ? snap.actors.filter((a) => a.type === "agent") : [];
  const people: PageHeaderPerson[] | undefined = members ?? (isRun ? agents.map((a) => ({ label: a.model ? `${a.label} (${a.model})` : a.label, icon: a.icon ?? modelIcon(a.model) ?? undefined })) : undefined);
  const runSpend = isRun ? snap.actors.reduce((s, a) => s + (a.spend ?? 0), 0) : 0;
  const metaItems: PageHeaderMeta[] = [...(meta ?? []), ...(isRun && spend ? [{ id: "spend", label: "Spend", icon: <CoinGlyph />, content: <span className="tabular-nums">{formatUsd(runSpend)}</span> }] : [])];
  const runActions: PageHeaderAction[] = !isRun
    ? []
    : [
        ...(paused ? (onResume ? [{ id: "resume", label: "Resume", icon: <PlayGlyph />, onSelect: onResume, disabled: runFinished }] : []) : onPause ? [{ id: "pause", label: "Pause", icon: <PauseGlyph />, onSelect: onPause, disabled: runFinished }] : []),
        ...(onStop ? [{ id: "stop", label: "Stop", icon: <StopGlyph />, onSelect: onStop, danger: true, disabled: runFinished }] : []),
      ];
  const secondary = actions ?? runActions;
  const primary = primaryAction ?? (isRun && onShare ? { id: "share", label: "Share", icon: <ShareGlyph />, onSelect: onShare } : undefined);
  const name = titleText ?? (typeof title === "string" ? title : undefined);

  const narrow = width > 0 && width < 600;
  const tiny = width > 0 && width < 460;
  const hideRoot = width > 0 && width < 560 && (breadcrumbs?.length ?? 0) > 2;

  /* Container width. */
  useLayoutEffect(() => {
    const el = rootRef.current;
    const row = rowRef.current;
    if (!el || !row) return;
    const ro = new ResizeObserver(() => {
      setWidth(el.clientWidth);
      setAvail(row.clientWidth);
    });
    ro.observe(el);
    ro.observe(row);
    return () => ro.disconnect();
  }, []);

  /* Fit the actions into the room they have. */
  const actionKey = secondary.map((a) => a.id + a.label).join() + (primary?.label ?? "") + (moreActions?.length ?? 0);
  useLayoutEffect(() => {
    const m = measureRef.current;
    if (!m || !avail) return;
    const widths = (k: string) => [...m.querySelectorAll<HTMLElement>(`[data-m="${k}"]`)].map((b) => b.offsetWidth);
    const w = {
      labelled: widths("l"),
      icon: widths("i"),
      primary: widths("p")[0] ?? 0,
      primaryIcon: widths("pi")[0] ?? 0,
      more: widths("m")[0] ?? 32,
    };
    // Wide: the actions share the title row and leave the title column ~280px (plus the icon tile).
    const room = narrow ? avail : avail - 280 - (icon ? 52 : 0);
    setFit(fitActions(room, w, (moreActions?.length ?? 0) > 0, tiny));
  }, [avail, narrow, tiny, actionKey, icon, moreActions?.length]);

  /* Condense after ~16px of scroll (back under 4px, so it doesn't flicker). */
  if (!condense && condensed) setCondensed(false);
  useEffect(() => {
    if (!condense) return;
    const target: HTMLElement | Window = scrollContainer?.current ?? window;
    const read = () => {
      const root = rootRef.current;
      if (!root) return;
      const top = target instanceof Window ? 0 : target.getBoundingClientRect().top;
      const past = top - root.getBoundingClientRect().top;
      setCondensed((c) => (c ? past > 4 : past > 16));
    };
    read();
    target.addEventListener("scroll", read, { passive: true });
    return () => target.removeEventListener("scroll", read);
  }, [condense, scrollContainer]);

  const run1 = async (a: PageHeaderAction) => {
    const said = await a.onSelect?.();
    if (typeof said === "string") {
      setAnnounce("");
      requestAnimationFrame(() => setAnnounce(said));
    }
  };

  const shown = secondary.slice(0, fit.shown);
  const folded = secondary.slice(fit.shown);
  const menuItems: MenuItem[] = [...folded, ...(moreActions ?? [])].map((a) => ({ id: a.id, label: a.label, icon: a.icon, danger: a.danger, disabled: a.disabled }));
  const all = [...secondary, ...(moreActions ?? [])];

  const actionButton = (a: PageHeaderAction, iconOnly: boolean, variantName: "secondary" | "primary" = "secondary") => {
    const v = a.danger && variantName === "secondary" ? "destructive" : variantName;
    if (iconOnly && a.icon)
      return (
        <Tooltip key={a.id} content={a.label}>
          <Button variant={v} size="md" aria-label={a.label} disabled={a.disabled} icon={a.icon} onClick={() => run1(a)} />
        </Tooltip>
      );
    return (
      <Button key={a.id} variant={v} size="md" disabled={a.disabled} icon={a.icon} onClick={() => run1(a)}>
        {a.label}
      </Button>
    );
  };

  const moreButton = menuItems.length > 0 && (
    <Menu
      aria-label="More actions"
      align="end"
      items={menuItems}
      onSelect={(m) => {
        const a = all.find((x) => x.id === m.id);
        if (a) void run1(a);
      }}
      trigger={<MoreTrigger />}
    />
  );

  const actionRow = (secondary.length > 0 || primary || menuItems.length > 0) && (
    <div className={cn("flex flex-none items-center gap-2", narrow && "flex-wrap")}>
      {shown.map((a) => actionButton(a, fit.iconOnly))}
      {moreButton}
      {primary && actionButton(primary, fit.primaryIcon && !!primary.icon, "primary")}
    </div>
  );

  const crumbs = breadcrumbs ?? [];
  const visibleCrumbs = hideRoot ? crumbs.slice(1) : crumbs;
  const trail = crumbs.length > 0 && (
    <nav aria-label={`Breadcrumb: ${crumbs[crumbs.length - 1]?.label}`} className="mb-2.5 min-w-0">
      <ol className="flex min-w-0 items-center gap-[9.5px] text-[12.5px]">
        {hideRoot && (
          <li className="flex items-center">
            <Menu
              aria-label="Hidden crumbs"
              items={[{ id: "0", label: crumbs[0].label, href: crumbs[0].href }]}
              onSelect={() => {}}
              trigger={
                <button type="button" aria-label={`Show ${crumbs[0].label}`} className={cn("cursor-pointer rounded-[5px] px-0.5 text-muted-foreground hover:text-foreground", focusRing)}>
                  …
                </button>
              }
            />
          </li>
        )}
        {visibleCrumbs.map((c, i) => {
          const last = c === crumbs[crumbs.length - 1];
          return (
            <li key={`${i}-${c.label}`} className="flex min-w-0 items-center gap-[9.5px]">
              {(i > 0 || hideRoot) && (
                <span aria-hidden="true" className="text-muted-foreground/60">
                  /
                </span>
              )}
              {last ? (
                <span aria-current="page" className="truncate text-foreground/85">
                  {c.label}
                </span>
              ) : c.href ? (
                <a href={c.href} className={cn("truncate rounded-[5px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:text-foreground", focusRing)}>
                  {c.label}
                </a>
              ) : (
                <span className="truncate text-muted-foreground">{c.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );

  const badge = (size: "md" | "lg") => st && <Badge tone={st.tone ?? "neutral"} shape="pill" size={size} dot={st.dot ?? true}>{st.label}</Badge>;
  const tile = (small: boolean) =>
    icon && (
      <span aria-hidden="true" className={cn("grid flex-none place-items-center bg-muted text-foreground", small ? "size-7 rounded-[8px] [&_svg]:size-3.5" : "size-9 rounded-[10px] [&_svg]:size-[18px]")}>
        {icon}
      </span>
    );

  const metaRow = (owner || (people && people.length > 0) || due !== undefined || metaItems.length > 0) && (
    <dl className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
      {owner && (
        <div className="flex items-center gap-1.5">
          <dt className="text-muted-foreground">Owner</dt>
          <dd className="flex items-center gap-1.5 text-foreground">
            <Avatar label={owner.label} src={owner.src} icon={owner.icon} size="xs" shape="circle" decorative />
            {owner.label}
          </dd>
        </div>
      )}
      {people && people.length > 0 && (
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Members</dt>
          <dd>
            <AvatarGroup max={membersMax} size="sm" label={`${people.length} members`}>
              {people.map((p) => (
                <Avatar key={p.label} label={p.label} src={p.src} icon={p.icon} />
              ))}
            </AvatarGroup>
          </dd>
        </div>
      )}
      {due !== undefined && (
        <div className="flex items-center gap-1.5">
          <dt className="flex items-center gap-1.5 text-muted-foreground [&_svg]:size-3.5">
            <CalendarGlyph />
            Due
          </dt>
          <dd className="text-foreground">{formatDue(due)}</dd>
        </div>
      )}
      {metaItems.map((m) => (
        <div key={m.id} className="flex items-center gap-1.5">
          {(m.label || m.icon) && (
            <dt className="flex items-center gap-1.5 text-muted-foreground [&_svg]:size-3.5">
              {m.icon && <span aria-hidden="true" className="grid">{m.icon}</span>}
              {m.label}
            </dt>
          )}
          <dd className="text-foreground">{m.content}</dd>
        </div>
      ))}
    </dl>
  );

  const progressBlock = progress && (() => {
    const unit = progress.unit ? ` ${progress.unit}` : "";
    let line: ReactNode = progress.text;
    if (line === undefined) {
      if (progress.segments) {
        const r = segmentReadout(progress.segments, progress.total, progress.unit);
        line = (
          <>
            <span className="font-medium text-foreground tabular-nums">{r.pct}</span> {r.of}
          </>
        );
      } else {
        const v = progress.value ?? 0;
        line = `${v} of ${progress.total}${unit} · ${Math.round((v / (progress.total || 1)) * 100)}%`;
      }
    }
    return (
      <div className="mt-3.5 w-60 max-w-full">
        <div className="mb-1.5 text-[12px] text-muted-foreground tabular-nums">{line}</div>
        <Progress value={progress.value} segments={progress.segments} max={progress.total} unit={progress.unit} size="sm" valueLabel="none" aria-label={progress.label ?? "Progress"} />
      </div>
    );
  })();

  const titleH1 = (
    <h1 aria-label={titleText} className="min-w-0 text-[22px] leading-7 font-semibold tracking-[-0.025em] text-foreground">
      {title}
    </h1>
  );

  const full = (
    <div className="pt-4">
      {trail}
      <div ref={rowRef} className="flex items-start gap-4">
        {tile(false) && <span className="mt-0.5 flex-none">{tile(false)}</span>}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {titleH1}
            {badge("md")}
          </div>
          {description && <p className="mt-1.5 max-w-xl text-[13.5px] leading-[22px] text-muted-foreground">{description}</p>}
          {narrow && actionRow && <div className="mt-3.5">{actionRow}</div>}
        </div>
        {!narrow && actionRow && <div className="pt-0.5">{actionRow}</div>}
      </div>
      {metaRow}
      {progressBlock}
    </div>
  );

  const compact = (
    <div
      aria-hidden={!condensed}
      inert={!condensed}
      className={cn(
        "absolute inset-x-0 top-0 flex h-14 items-center gap-2.5 bg-card transition-[opacity,translate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:translate-y-0",
        condensed ? "opacity-100" : "pointer-events-none -translate-y-1 opacity-0",
      )}
    >
      {tile(true)}
      <span className="min-w-0 truncate text-[15px] font-semibold text-foreground">{title}</span>
      {badge("md")}
      <span className="flex-1" />
      {primary && actionButton(primary, !!primary.icon, "primary")}
    </div>
  );

  const routeTabs = !!tabs?.length && tabs.every((t) => t.href !== undefined);
  const sectionsLabel = name ? `${name} sections` : "Sections";
  const tabList = !!tabs?.length && (
    <TabsList flush aria-label={routeTabs ? undefined : sectionsLabel}>
      {tabs.map((t) => (
        <TabsTrigger key={t.value} value={t.value} icon={t.icon} badge={t.count} disabled={t.disabled} href={t.href}>
          {t.label}
        </TabsTrigger>
      ))}
    </TabsList>
  );
  const tabStrip = tabList && (
    <div className={cn("sticky z-20 mt-[15px] bg-card", condense ? "top-14" : "top-0")}>
      {routeTabs ? <nav aria-label={sectionsLabel}>{tabList}</nav> : tabList}
    </div>
  );

  const header = (
    <>
      {/* The full header stays in flow; the compact bar is a sticky layer that fades in over it once scrolled. */}
      {full}
      {condense && <div className="sticky top-0 z-30 h-0">{compact}</div>}
      {tabStrip}
    </>
  );

  const body = (
    <div ref={rootRef} className={cn("relative", className)}>
      <div role="status" aria-live="polite" className="sr-only">
        {announce}
      </div>
      {header}
      {/* Off-screen copies of the actions, to measure them. */}
      <div ref={measureRef} aria-hidden="true" inert className="pointer-events-none invisible absolute top-0 left-0 flex gap-2">
        {secondary.map((a) => (
          <span key={`l${a.id}`} data-m="l" className="inline-flex">
            <Button variant="secondary" size="md" icon={a.icon} tabIndex={-1}>
              {a.label}
            </Button>
          </span>
        ))}
        {secondary.map((a) => (
          <span key={`i${a.id}`} data-m="i" className="inline-flex">
            {a.icon ? <Button variant="secondary" size="md" icon={a.icon} tabIndex={-1} /> : <Button variant="secondary" size="md" tabIndex={-1}>{a.label}</Button>}
          </span>
        ))}
        {primary && (
          <span data-m="p" className="inline-flex">
            <Button size="md" icon={primary.icon} tabIndex={-1}>
              {primary.label}
            </Button>
          </span>
        )}
        {primary && (
          <span data-m="pi" className="inline-flex">
            <Button size="md" icon={primary.icon} tabIndex={-1} />
          </span>
        )}
        <span data-m="m" className="inline-flex">
          <Button variant="secondary" size="md" icon={<MoreGlyph />} tabIndex={-1} />
        </span>
      </div>
      {children}
    </div>
  );

  // Kept with an empty list too: the tabs can come after mount, and the panels in `children` need them around.
  if (!tabs) return body;
  return (
    <Tabs value={tab ?? openTab ?? ""} onValueChange={(v) => { setOpenTab(v); onTabChange?.(v); }} links={routeTabs}>
      {body}
    </Tabs>
  );
}
