"use client";

import { useId, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dropdown, type DropdownItem } from "@/components/ui/some-uiux/dropdown";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn } from "@/lib/some-uiux/utils";
import { RollingNumber } from "./rolling-number";

const PERCENT: Intl.NumberFormatOptions = { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" };

const Arrow = ({ up }: { up: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 12 12" className={cn("size-3 flex-none", !up && "rotate-180")}>
    <path d="M6 9.5V2.5M3 5.5l3-3 3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export interface DeltaPillProps {
  /** The change as a fraction: 0.082 is +8.2%. */
  value: number;
  /** "down" when a fall is good news (spend, errors): the pill turns green when the value drops. Default "up". */
  goodWhen?: "up" | "down";
  className?: string;
}

/** A change as a pill: arrow, sign and colour swap in one frame, the percentage rolls. No arrow and a neutral fill at zero. */
export function DeltaPill({ value, goodWhen = "up", className }: DeltaPillProps) {
  const shown = Math.abs(value) < 0.0005 ? 0 : value;
  const good = shown === 0 ? null : goodWhen === "up" ? shown > 0 : shown < 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12.5px] font-medium",
        good === null ? "bg-muted text-muted-foreground" : good ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" : "bg-red-500/12 text-red-700 dark:text-red-400",
        className,
      )}
    >
      {good !== null && <Arrow up={shown > 0} />}
      <RollingNumber value={shown} format={PERCENT} />
    </span>
  );
}

const DOTS = (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3.5" cy="8" r="1.3" />
    <circle cx="8" cy="8" r="1.3" />
    <circle cx="12.5" cy="8" r="1.3" />
  </svg>
);

const INFO = (
  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round">
    <circle cx="8" cy="8" r="6.2" />
    <path d="M8 7.4v3.3M8 5.2v.1" />
  </svg>
);

export const DEFAULT_MENU: DropdownItem[] = [
  { id: "export", label: "Export CSV" },
  { id: "open", label: "Open in dashboard" },
  { id: "alert", label: "Set an alert" },
];

export interface MetricCardProps {
  title: string;
  /** A 16px icon in the tile before the title. */
  icon?: ReactNode;
  /** What the card measures: shown in a tooltip on the info button. Leave it out for no button. */
  info?: ReactNode;
  /** Controls before the menu: a range select, say. */
  controls?: ReactNode;
  /** The rows of the ... menu. Default: Export CSV, Open in dashboard, Set an alert. */
  menu?: DropdownItem[];
  onMenuSelect?: (item: DropdownItem) => void;
  /** A small accent icon instead of the tile, a muted title, and only the menu. */
  quiet?: boolean;
  className?: string;
  children?: ReactNode;
}

/** The shell of a metric card: icon tile, title, info tooltip, controls and a menu. */
export function MetricCard({ title, icon, info, controls, menu = DEFAULT_MENU, onMenuSelect, quiet = false, className, children }: MetricCardProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs", className)}>
      <div className="flex items-center gap-2.5">
        {icon && (
          <span aria-hidden="true" className={quiet ? "grid size-4 flex-none place-items-center text-[color:var(--su-accent,var(--primary))] [&_svg]:size-4" : "grid size-8 flex-none place-items-center rounded-[9px] bg-muted text-foreground/80 [&_svg]:size-4"}>
            {icon}
          </span>
        )}
        <h3 id={id} className={cn("min-w-0 flex-1 text-[14px] font-medium", quiet && "text-muted-foreground")}>
          {title}
        </h3>
        {!quiet && info && (
          <Tooltip content={info}>
            <button type="button" aria-label={`About ${title}`} className="grid size-6 flex-none place-items-center rounded-full text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
              {INFO}
            </button>
          </Tooltip>
        )}
        {!quiet && controls}
        <Dropdown aria-label={`${title} options`} align="end" trigger={<Button variant="ghost" size="sm" icon={DOTS} aria-label="More options" />} items={menu} onSelect={(item) => onMenuSelect?.(item)} />
      </div>
      {children}
    </section>
  );
}
