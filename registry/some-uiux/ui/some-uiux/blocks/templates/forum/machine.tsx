"use client";
/** @registry part-of="template-forum" */
/* The machine as an index: a tag on every part with how often it was that one. Lit parts keep their paint, the rest go to outline. */
import { useRef, useState, type ComponentType, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { times, type Part } from "./forum-utils";

export interface Tag {
  /** Where the tag sits, and where its line ends, in the drawing's own units. */
  x: number;
  y: number;
  to: [number, number];
  label: "over" | "under" | "left" | "right";
}
export interface Drawing {
  width: number;
  height: number;
  /** The floor's height, or none. */
  ground?: number;
  name: string;
  tags: Record<string, Tag>;
  /** `part(id)` is the class name for that part's group. Shapes use the classes s (filled), l (line), m (metal line), b (body line) and w (wheel). */
  Art: ComponentType<{ part: (id: string) => string | undefined }>;
}

export const MACHINE_CSS = `
.su-mach .s{stroke:var(--line);stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
.su-mach :is(.l,.m,.b,.w){fill:none;stroke-linecap:round;stroke-linejoin:round}
.su-mach .l{stroke:var(--line)}
.su-mach .l:not([stroke-width]){stroke-width:4}
.su-mach .m{stroke:var(--metal)}
.su-mach .b{stroke:var(--body)}
.su-mach :is(.s,.l,.m,.b,.w){transition:fill 200ms,stroke 200ms}
.su-mach[data-ghost] .s{fill:var(--wall);stroke:var(--ghost)}
.su-mach[data-ghost] .l{stroke:var(--ghost)}
.su-mach[data-ghost] :is(.m,.b){stroke:var(--wall)}
.su-mach[data-ghost] .w{stroke:var(--ghost-soft)}
.su-mach[data-ghost] .lit .s{fill:var(--lit);stroke:var(--line)}
.su-mach[data-ghost] .lit .l{stroke:var(--line)}
.su-mach[data-ghost] .lit .m{stroke:var(--lit)}
@media (prefers-reduced-motion:reduce){.su-mach :is(.s,.l,.m,.b,.w){transition:none}}`;

export interface MachineProps {
  drawing: Drawing;
  parts: Part[];
  /** How often it was that part, in what is on the page now. */
  counts: Map<string, number>;
  /** The parts to light. Without it the machine stands there in full paint. */
  lit?: string[];
  picked?: string;
  onPick?: (part: string) => void;
  /** Smaller tags without names, for a drawing beside a form. */
  small?: boolean;
  /** Names the group of tags. */
  label?: string;
  className?: string;
}

const LABEL = {
  over: "bottom-full mb-0.5 left-1/2 -translate-x-1/2",
  under: "top-full mt-0.5 left-1/2 -translate-x-1/2",
  right: "left-full ml-1.5 top-1/2 -translate-y-1/2",
  left: "right-full mr-1.5 top-1/2 -translate-y-1/2",
} as const;

export function Machine({ drawing: d, parts, counts, lit, picked, onPick, small, label = "Parts", className }: MachineProps) {
  const shown = parts.filter((p) => d.tags[p.id]);
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const stop = Math.min(at, shown.length - 1);
  const onKeyDown = (e: KeyboardEvent) => {
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (stop + 1) % shown.length : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (stop - 1 + shown.length) % shown.length : e.key === "Home" ? 0 : e.key === "End" ? shown.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setAt(to);
    box.current?.querySelectorAll<HTMLElement>("[data-tag]")[to]?.focus();
  };
  return (
    // The drawing is a picture with a left and a right: it stays put in right-to-left pages.
    <div dir="ltr" className={cn("relative", className)} style={{ aspectRatio: `${d.width} / ${d.height}` }}>
      <svg viewBox={`0 0 ${d.width} ${d.height}`} aria-hidden="true" data-ghost={lit ? "" : undefined} className="su-mach absolute inset-0 size-full overflow-visible">
        {d.ground && <ellipse cx={d.width / 2} cy={d.ground + 6} rx={d.width * 0.43} ry="9" fill="var(--shadow)" />}
        <d.Art part={(id) => (lit?.includes(id) ? "lit" : undefined)} />
        {onPick &&
          shown.map((p) => {
            const t = d.tags[p.id]!;
            const on = !lit || lit.includes(p.id);
            return (
              <g key={p.id} opacity={on ? 1 : 0.35}>
                <path d={`M${t.x} ${t.y} ${t.to[0]} ${t.to[1]}`} stroke="var(--line)" strokeWidth="5" strokeLinecap="round" />
                <path d={`M${t.x} ${t.y} ${t.to[0]} ${t.to[1]}`} stroke={lit && on ? "var(--lit)" : "var(--tag)"} strokeWidth="2.500" strokeLinecap="round" />
              </g>
            );
          })}
      </svg>
      {onPick && (
        <div ref={box} role="toolbar" aria-label={label} onKeyDown={onKeyDown}>
          {shown.map((p, i) => {
            const t = d.tags[p.id]!;
            const n = counts.get(p.id) ?? 0;
            const on = !!lit?.includes(p.id);
            const dim = lit && !on;
            return (
              <button
                key={p.id}
                type="button"
                data-tag={p.id}
                tabIndex={i === stop ? 0 : -1}
                onFocus={() => setAt(i)}
                aria-pressed={picked === p.id}
                aria-label={n ? `${p.name}, ${times(n)}` : `${p.name}, never`}
                onClick={() => onPick(p.id)}
                style={{ left: `${(t.x / d.width) * 100}%`, top: `${(t.y / d.height) * 100}%` }}
                className={cn("group/tag absolute grid -translate-1/2 cursor-pointer place-items-center rounded-full", small ? "size-6" : "size-7 @min-[44rem]/forum:size-8", focusRing, "focus-visible:outline-(--wall-ink)")}
              >
                <span
                  className={cn(
                    "grid place-items-center rounded-full border-2 border-(--line) leading-none font-bold tabular-nums transition-[background-color,scale] duration-(--su-dur-fast)",
                    small ? "text-[11px]" : "text-[13px] @min-[44rem]/forum:text-[14px]",
                    !n ? "size-3" : small ? "size-5" : "size-6 @min-[44rem]/forum:size-7",
                    on ? "bg-(--lit) text-(--lit-ink)" : dim ? "bg-(--ghost)" : "bg-(--tag) text-(--tag-ink)",
                    "group-hover/tag:scale-115 motion-reduce:transform-none",
                    picked === p.id && "ring-3 ring-(--wall-ink)",
                  )}
                >
                  {n > 0 && n}
                </span>
                {!small && <span aria-hidden="true" className={cn("pointer-events-none absolute hidden rounded-[4px] bg-(--wall)/85 px-1 text-[13px] leading-tight font-medium whitespace-nowrap text-(--wall-ink) @min-[44rem]/forum:block", LABEL[t.label], d.ground && t.y > d.ground && "bg-(--floor)", dim && "text-(--wall-soft) opacity-0 group-hover/tag:opacity-100 group-focus-visible/tag:opacity-100")}>
                  {p.name}
                </span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
