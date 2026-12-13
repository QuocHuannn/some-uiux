"use client";
/** @registry name="package-info" type="ui" title="Package Info" description="A dependency an agent added, removed or upgraded: name, version change with its semver level, licence, size, advisory, release notes and its own dependencies. PackageUpdates lists a batch of them, major changes first." */
// Adapted from vercel/ai-elements (Apache-2.0, © 2023 Vercel, Inc.) packages/elements/src/package-info.tsx @ca8be60. Modified by some-uiux.

import { useId, useState, type ReactNode } from "react";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type PackageChange = "major" | "minor" | "patch" | "prerelease" | "added" | "removed" | "none";
export type AdvisorySeverity = "low" | "moderate" | "high" | "critical";

export interface PackageData {
  name: string;
  /** Installed version (or range, e.g. `^2.4.1`); none when the package is new. */
  version?: string;
  /** The version it moves to; none when the package is removed. */
  nextVersion?: string;
  /** Default: worked out from the two versions. */
  change?: PackageChange;
  description?: string;
  license?: string;
  /** Bytes, or text such as "12.4 kB gzip". */
  size?: number | string;
  /** A devDependency. */
  dev?: boolean;
  /** Its own dependencies. */
  dependencies?: { name: string; version?: string }[];
  /** A known vulnerability in the version shown. */
  advisory?: { severity: AdvisorySeverity; title: string; href?: string };
  /** Release notes or why the agent changed it. */
  notes?: ReactNode;
  /** The package page or repository. */
  href?: string;
}

const clean = (v: string) => v.trim().replace(/^[\^~>=<v\s]+/, "");

/** The semver level between two versions: `^1.4.2` → `2.0.0` is major. Missing sides mean added or removed. */
export function semverChange(from?: string, to?: string): PackageChange {
  if (!from && to) return "added";
  if (from && !to) return "removed";
  if (!from || !to) return "none";
  const parse = (v: string) => {
    const [core = "", pre] = clean(v).split("-", 2);
    const [maj = 0, min = 0, pat = 0] = core.split(".").map((n) => Number.parseInt(n, 10) || 0);
    return { maj, min, pat, pre };
  };
  const a = parse(from);
  const b = parse(to);
  // Below 1.0 a minor bump may break, as npm treats it.
  if (a.maj !== b.maj || (a.maj === 0 && b.maj === 0 && a.min !== b.min)) return "major";
  if (a.min !== b.min) return "minor";
  if (a.pat !== b.pat) return "patch";
  if (a.pre !== b.pre) return "prerelease";
  return "none";
}

/** 12_400 → "12.4 kB". */
export function formatBytes(n: number): string {
  if (n < 1000) return `${n} B`;
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)} kB`;
  return `${(n / 1_000_000).toFixed(1)} MB`;
}

const CHANGE: Record<PackageChange, { label: string; ink: string }> = {
  major: { label: "Major", ink: "bg-red-500/[0.12] text-red-700 dark:bg-red-400/15 dark:text-red-300" },
  minor: { label: "Minor", ink: "bg-sky-500/[0.12] text-sky-700 dark:bg-sky-400/15 dark:text-sky-300" },
  patch: { label: "Patch", ink: "bg-emerald-500/[0.12] text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300" },
  prerelease: { label: "Pre-release", ink: "bg-amber-500/[0.14] text-amber-800 dark:bg-amber-400/15 dark:text-amber-300" },
  added: { label: "Added", ink: "bg-emerald-500/[0.12] text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300" },
  removed: { label: "Removed", ink: "bg-foreground/[0.07] text-muted-foreground" },
  none: { label: "Unchanged", ink: "bg-foreground/[0.07] text-muted-foreground" },
};
const SEVERITY: Record<AdvisorySeverity, string> = {
  low: "text-muted-foreground",
  moderate: "text-amber-800 dark:text-amber-300",
  high: "text-red-700 dark:text-red-300",
  critical: "text-red-700 dark:text-red-300",
};
const ORDER: PackageChange[] = ["major", "prerelease", "minor", "patch", "added", "removed", "none"];

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const BoxGlyph = () => (
  <svg {...S} className="size-4">
    <path d="m8 1.75 5.5 3v6.5L8 14.25l-5.5-3v-6.5L8 1.75Z" />
    <path d="m2.5 4.75 5.5 3 5.5-3M8 7.75v6.5" />
  </svg>
);
const Arrow = () => (
  <svg {...S} className="size-3.5 flex-none text-muted-foreground">
    <path d="M3 8h9.5m-3-3 3 3-3 3" />
  </svg>
);
const Shield = () => (
  <svg {...S} className="size-3.5 flex-none">
    <path d="M8 1.75 13 3.5v4c0 3.1-2.1 5.5-5 6.75C5.1 13 3 10.6 3 7.5v-4l5-1.75Z" />
    <path d="M8 5.25v3M8 10.6v.15" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);

/** The change level as a word on a tint: never colour alone. */
export function ChangeBadge({ change }: { change: PackageChange }) {
  return <span className={cn("inline-flex h-5 flex-none items-center rounded-full px-2 text-[11.5px] font-medium", CHANGE[change].ink)}>{CHANGE[change].label}</span>;
}

function Versions({ p, change }: { p: PackageData; change: PackageChange }) {
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5 font-mono text-[12.5px] tabular-nums">
      {p.version && <span className={cn(p.nextVersion ? "text-muted-foreground" : "text-foreground", change === "removed" && "line-through")}>{p.version}</span>}
      {p.version && p.nextVersion && (
        <>
          <Arrow />
          <span className="sr-only">to</span>
        </>
      )}
      {p.nextVersion && <span className="font-medium text-foreground">{p.nextVersion}</span>}
    </span>
  );
}

/** Items with a "·" between them that never starts a line: the dot sits in the gap left of its item and is clipped at the row start. */
function DotList({ items }: { items: ReactNode[] }) {
  return (
    <span className="block overflow-hidden">
      <span className="-ml-4 flex flex-wrap gap-y-0.5">
        {items.map((it, i) => (
          <span key={i} className="relative pl-4 before:absolute before:left-[0.3rem] before:text-muted-foreground before:content-['·']">
            {it}
          </span>
        ))}
      </span>
    </span>
  );
}

function Facts({ p }: { p: PackageData }) {
  const facts = [p.license, p.size === undefined ? undefined : typeof p.size === "number" ? formatBytes(p.size) : p.size, p.dev ? "devDependency" : undefined].filter(Boolean) as string[];
  if (!facts.length) return null;
  return (
    <p className="m-0 text-[12px] text-muted-foreground">
      <DotList items={facts} />
    </p>
  );
}

function Advisory({ a }: { a: NonNullable<PackageData["advisory"]> }) {
  const href = safeHref(a.href);
  const text = (
    <>
      <span className="font-medium capitalize">{a.severity}</span> <span className="text-foreground">{a.title}</span>
    </>
  );
  return (
    <p className={cn("m-0 flex items-start gap-1.5 text-[12.5px] leading-snug", SEVERITY[a.severity])}>
      <span className="mt-px">
        <Shield />
      </span>
      <span className="min-w-0">
        <span className="sr-only">Advisory: </span>
        {href ? (
          <a href={href} className={cn("rounded-[3px] underline decoration-current/40 underline-offset-2 hover:decoration-current", focusRing)}>
            {text}
          </a>
        ) : (
          text
        )}
      </span>
    </p>
  );
}

export interface PackageInfoProps extends PackageData {
  /** Its dependencies start open. Default false. */
  defaultOpen?: boolean;
  /** Buttons at the top right, e.g. Undo. */
  actions?: ReactNode;
  className?: string;
}

/** One package and how it changed. */
export function PackageInfo({ defaultOpen = false, actions, className, ...p }: PackageInfoProps) {
  const change = p.change ?? semverChange(p.version, p.nextVersion);
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const href = safeHref(p.href);
  const deps = p.dependencies ?? [];
  return (
    <article data-slot="package-info" aria-label={`${p.name}, ${CHANGE[change].label.toLowerCase()}`} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <div className="flex flex-col gap-2.5 px-3 py-3.5 @[30rem]:px-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-8 flex-none items-center justify-center rounded-[9px] bg-foreground/[0.05] text-muted-foreground">
            <BoxGlyph />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="m-0 min-w-0 font-mono text-[13.5px] font-semibold break-all">
                {href ? (
                  <a href={href} className={cn("rounded-[3px] hover:underline", focusRing)}>
                    {p.name}
                  </a>
                ) : (
                  p.name
                )}
              </h3>
              <ChangeBadge change={change} />
            </div>
            <Versions p={p} change={change} />
          </div>
          {actions && <div className="flex flex-none items-center gap-1.5">{actions}</div>}
        </div>
        {p.description && <p className="m-0 text-[13px] leading-[1.55] text-muted-foreground">{p.description}</p>}
        <Facts p={p} />
        {p.advisory && <Advisory a={p.advisory} />}
        {p.notes && <div className="rounded-[10px] bg-foreground/[0.03] px-3 py-2.5 text-[13px] leading-[1.55] text-foreground/90 dark:bg-foreground/[0.05]">{p.notes}</div>}
      </div>
      {deps.length > 0 && (
        <div className="border-t border-border">
          <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className={cn("flex min-h-10 w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.03] @[30rem]:px-4", focusRing, "focus-visible:-outline-offset-2")}>
            <Chevron open={open} />
            {deps.length} {deps.length === 1 ? "dependency" : "dependencies"}
          </button>
          <Fold open={open}>
            <ul id={id} aria-label={`Dependencies of ${p.name}`} className="m-0 grid list-none grid-cols-1 gap-x-6 gap-y-1 px-3 pb-3 pl-9 @[30rem]:grid-cols-2 @[30rem]:px-4 @[30rem]:pl-10">
              {deps.map((d) => (
                <li key={d.name} className="flex min-w-0 items-baseline justify-between gap-3 font-mono text-[12.5px]">
                  <span className="min-w-0 truncate text-foreground">{d.name}</span>
                  {d.version && <span className="flex-none text-muted-foreground tabular-nums">{d.version}</span>}
                </li>
              ))}
            </ul>
          </Fold>
        </div>
      )}
    </article>
  );
}

export interface PackageUpdatesProps {
  packages: PackageData[];
  /** Heading. Default "Dependencies". */
  title?: string;
  /** Sort major changes first, then pre-release, minor, patch, added, removed. Default true. */
  sort?: boolean;
  /** Buttons in the header, e.g. Install. */
  actions?: ReactNode;
  className?: string;
}

/** A batch of package changes in one list: name, versions and level per row; a row with notes, an advisory or a description opens. */
export function PackageUpdates({ packages, title = "Dependencies", sort = true, actions, className }: PackageUpdatesProps) {
  const rows = packages.map((p) => ({ p, change: p.change ?? semverChange(p.version, p.nextVersion) }));
  if (sort) rows.sort((a, b) => ORDER.indexOf(a.change) - ORDER.indexOf(b.change));
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const counts = ORDER.map((c) => [c, rows.filter((r) => r.change === c).length] as const).filter(([, n]) => n > 0);
  const base = useId();
  return (
    <section data-slot="package-updates" aria-label={title} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-muted/40 px-3 py-2.5 @[30rem]:px-4">
        <div className="min-w-0 flex-1">
          <h3 className="m-0 text-[13.5px] font-semibold">{title}</h3>
          <p className="m-0 mt-0.5 text-[12.5px] text-muted-foreground">
            {counts.length ? (
              <DotList
                items={counts.map(([c, n]) => (
                  <span key={c} className={c === "major" ? "font-medium text-red-700 dark:text-red-300" : undefined}>
                    {n} {CHANGE[c].label.toLowerCase()}
                  </span>
                ))}
              />
            ) : (
              "No changes"
            )}
          </p>
        </div>
        {actions && <div className="flex flex-none items-center gap-1.5">{actions}</div>}
      </header>
      <ul aria-label={`${title}, changes`} className="m-0 list-none divide-y divide-border p-0">
        {rows.map(({ p, change }, i) => {
          const more = !!(p.notes || p.advisory || p.description);
          const isOpen = open.has(p.name);
          const id = `${base}-${i}`;
          const body = (
            <>
              {more ? <Chevron open={isOpen} /> : <span className="w-3.5 flex-none" />}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 @[34rem]:flex-row @[34rem]:items-center @[34rem]:gap-3">
                <span className="flex min-w-0 items-center gap-2 @[34rem]:w-[44%] @[34rem]:flex-none">
                  <span className="min-w-0 truncate font-mono text-[12.5px] font-medium text-foreground">{p.name}</span>
                  {p.dev && <span className="flex-none text-[11.5px] text-muted-foreground">dev</span>}
                  {p.advisory && (
                    <span className={cn("flex flex-none", SEVERITY[p.advisory.severity])} title={`${p.advisory.severity} advisory`}>
                      <Shield />
                      <span className="sr-only">{`, ${p.advisory.severity} advisory`}</span>
                    </span>
                  )}
                </span>
                <Versions p={p} change={change} />
              </span>
              {/* A fixed column, so the versions start at the same x whatever the badge says. */}
              <span className="flex w-[5.75rem] flex-none justify-end">
                <ChangeBadge change={change} />
              </span>
            </>
          );
          const row = "flex min-h-11 w-full items-center gap-2.5 px-3 py-2 text-left @[30rem]:px-4";
          return (
            <li key={p.name}>
              {more ? (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? id : undefined}
                  onClick={() =>
                    setOpen((s) => {
                      const n = new Set(s);
                      if (!n.delete(p.name)) n.add(p.name);
                      return n;
                    })
                  }
                  className={cn(row, "cursor-pointer transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.03]", focusRing, "focus-visible:-outline-offset-2")}
                >
                  {body}
                </button>
              ) : (
                <div className={row}>{body}</div>
              )}
              {more && (
                <Fold open={isOpen}>
                  <div id={id} className="flex flex-col gap-2 px-3 pb-3 pl-9 @[30rem]:px-4 @[30rem]:pl-10">
                    {p.description && <p className="m-0 text-[13px] leading-[1.55] text-muted-foreground">{p.description}</p>}
                    {p.advisory && <Advisory a={p.advisory} />}
                    {p.notes && <div className="text-[13px] leading-[1.55] text-foreground/90">{p.notes}</div>}
                  </div>
                </Fold>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
