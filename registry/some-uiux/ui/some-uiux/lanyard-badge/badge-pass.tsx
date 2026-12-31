/** @registry part-of="lanyard-badge" */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

/*
 * A ready-made pass for LanyardBadge: BadgePassFront and BadgePassBack. Plain markup, so it also renders on the server.
 */

/** Dark or light print, whichever reads on `color`. Browsers without relative colours keep the class's white. */
export const readableOn = (color: string) => `oklch(from ${color} clamp(0, (0.6 - l) * 1000, 1) 0 0)`;
const DEFAULT = "var(--su-accent, var(--chart-1))";

/** Fine rings turned round one point, like the print on a bank note. */
function Rosette({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth=".7" className={className}>
      {Array.from({ length: 20 }, (_, i) => (
        <ellipse key={i} rx="96" ry="38" transform={`rotate(${i * 9})`} />
      ))}
    </svg>
  );
}

export interface BadgePassFrontProps {
  /** Event, team or building, at the top. */
  event: string;
  /** Under it: dates, a place, a floor. */
  detail?: string;
  name: string;
  /** Under the name: what they do, or who they visit. */
  role?: string;
  /** A picture or an icon, 72 px square. Without it: initials. */
  avatar?: ReactNode;
  /** Kind of pass, along the foot: "Speaker", "Visitor". */
  pass?: string;
  /** Number or tier, at the other end of the foot. */
  number?: string;
  /** Any CSS colour. Default `--su-accent`, else `--chart-1`. */
  color?: string;
  className?: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => [...w][0])
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .join("")
    .toUpperCase();

export function BadgePassFront({ event, detail, name, role, avatar, pass, number, color = DEFAULT, className }: BadgePassFrontProps) {
  return (
    <div className={cn("flex min-h-[318px] flex-col", className)}>
      <div className="relative h-[132px] flex-none overflow-hidden px-5 pt-9 text-white" style={{ backgroundColor: color, color: readableOn(color) } as CSSProperties}>
        <Rosette className="absolute -right-14 -bottom-24 size-60 opacity-30" />
        <p className="relative truncate text-[15px] leading-tight font-semibold tracking-[-0.01em]">{event}</p>
        {detail && <p className="relative mt-0.5 truncate text-[11.5px] opacity-90">{detail}</p>}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-4">
        <span className="relative -mt-11 grid size-[78px] flex-none place-items-center overflow-hidden rounded-[20px] border-[3px] border-card bg-muted text-[24px] font-semibold tracking-tight text-foreground *:size-full">
          {avatar ?? <span className="grid place-items-center">{initials(name)}</span>}
        </span>
        <p className="mt-3 text-[23px] leading-[1.08] font-semibold tracking-[-0.025em] text-balance [overflow-wrap:anywhere]">{name}</p>
        {role && <p className="mt-1 text-[12.5px] leading-snug text-pretty text-muted-foreground">{role}</p>}
        {(pass || number) && (
          <p className="mt-auto flex items-baseline justify-between gap-3 pt-4">
            <span className="truncate text-[13px] font-semibold">{pass}</span>
            {number && <span className="flex-none font-mono text-[11px] text-muted-foreground tabular-nums">{number}</span>}
          </p>
        )}
      </div>
    </div>
  );
}

export interface BadgePassBackProps {
  title?: string;
  /** Rows of facts: Wi-Fi, a door, a host. */
  rows?: { label: string; value: string }[];
  /** A QR code, a map, anything. Under the rows. */
  children?: ReactNode;
  /** Small print at the foot. */
  note?: string;
  color?: string;
  className?: string;
}

export function BadgePassBack({ title, rows = [], children, note, color = DEFAULT, className }: BadgePassBackProps) {
  return (
    <div className={cn("flex h-full flex-col", className)}>
      <div className="h-9 flex-none" style={{ backgroundColor: color }} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 pt-3.5 pb-4">
        {title && <p className="text-[15px] leading-tight font-semibold tracking-[-0.01em]">{title}</p>}
        {rows.length > 0 && (
          <dl className="grid gap-1.5 text-[12px] leading-snug">
            {rows.map((r) => (
              <div key={r.label} className="flex items-baseline justify-between gap-3">
                <dt className="flex-none text-muted-foreground">{r.label}</dt>
                <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">{r.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {children}
        {note && <p className="mt-auto text-[11px] leading-snug text-pretty text-muted-foreground">{note}</p>}
      </div>
    </div>
  );
}
