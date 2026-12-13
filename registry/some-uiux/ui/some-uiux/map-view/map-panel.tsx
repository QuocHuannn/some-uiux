"use client";

import { useId, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/some-uiux/input";
import { ToggleGroup } from "@/components/ui/some-uiux/toggle-group";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface MapPanelItem {
  id: string;
  label: ReactNode;
  /** Second line. */
  description?: ReactNode;
  /** Right edge: a city, a price, an ETA. */
  meta?: ReactNode;
  /** Status dot colour (any CSS colour). */
  color?: string;
  /** Replaces the dot, e.g. a check for a finished stop. */
  marker?: ReactNode;
  /** "muted" greys a finished row, "strong" bolds the current one. */
  tone?: "normal" | "muted" | "strong";
  /** Tile in grid view. */
  thumbnail?: ReactNode;
}

export interface MapPanelFilterOption {
  value: string;
  label: ReactNode;
}

export interface MapPanelProps {
  title: ReactNode;
  subtitle?: ReactNode;
  items: MapPanelItem[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  /** A search box above the list: you filter `items` yourself. */
  query?: { value: string; onChange: (value: string) => void; placeholder?: string };
  /** Filter chips under the search box. */
  filters?: { value: string; onChange: (value: string) => void; options: MapPanelFilterOption[]; label?: string };
  /** A List / Grid switch in the header. */
  grid?: { value: "list" | "grid"; onChange: (value: "list" | "grid") => void };
  footer?: ReactNode;
  /** Accessible name of the panel; defaults to the title when it is a string. */
  "aria-label"?: string;
  className?: string;
}

const glyph = { viewBox: "0 0 16 16", className: "size-4", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** The side panel of a MapView: a titled list kept in step with the map. Floats left on desktop; a bottom sheet on phones. */
export function MapPanel({ title, subtitle, items, selected = null, onSelect, query, filters, grid, footer, "aria-label": ariaLabel, className }: MapPanelProps) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const name = ariaLabel ?? (typeof title === "string" ? title : "Panel");
  const tiles = grid?.value === "grid";
  return (
    <aside
      aria-label={name}
      className={cn(
        "absolute z-[3] flex flex-col overflow-hidden rounded-[14px] border border-border bg-background/95 shadow-[0_16px_40px_-20px_rgb(0_0_0/0.45)] backdrop-blur-md sm:top-3 sm:bottom-3 sm:left-3 sm:w-[min(340px,calc(100%-1.5rem))] max-sm:inset-x-2 max-sm:bottom-9",
        className,
      )}
    >
      <div className="flex items-start gap-2 px-4 pt-3.5 pb-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold tracking-[-0.01em]">{title}</h3>
          {subtitle && <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {grid && (
          <ToggleGroup
            type="single"
            required
            aria-label="Layout"
            size="sm"
            className="max-sm:hidden"
            value={grid.value}
            onValueChange={(v) => v && grid.onChange(v as "list" | "grid")}
            options={[
              {
                value: "list",
                "aria-label": "List",
                icon: (
                  <svg {...glyph}>
                    <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
                  </svg>
                ),
              },
              {
                value: "grid",
                "aria-label": "Grid",
                icon: (
                  <svg {...glyph}>
                    <path d="M2.5 2.5h4.5v4.5h-4.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5h-4.5zM9 9h4.5v4.5H9z" />
                  </svg>
                ),
              },
            ]}
          />
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={`${open ? "Hide" : "Show"} ${name} (${items.length})`}
          onClick={() => setOpen((o) => !o)}
          className={cn("-mr-1 grid size-8 place-items-center rounded-[9px] text-muted-foreground hover:bg-muted sm:hidden pointer-coarse:size-11", focusRing)}
        >
          <svg {...glyph} className={cn("size-4 transition-transform", open && "rotate-180")}>
            <path d="M4 10l4-4 4 4" />
          </svg>
        </button>
      </div>
      <div id={bodyId} className={cn("flex min-h-0 flex-1 flex-col", !open && "max-sm:hidden")}>
        {(query || filters) && (
          <div className="space-y-2.5 px-4 pb-3">
            {query && (
              <Input
                size="sm"
                icon={
                  <svg {...glyph}>
                    <path d="M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM14 14l-3.5-3.5" />
                  </svg>
                }
                placeholder={query.placeholder ?? "Search"}
                aria-label={query.placeholder ?? "Search"}
                value={query.value}
                onChange={(e) => query.onChange(e.target.value)}
              />
            )}
            {filters && (
              <div className="su-scroll-fade-x -mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
                <ToggleGroup
                  type="single"
                  required
                  variant="ghost"
                  size="sm"
                  attached={false}
                  aria-label={filters.label ?? "Filter"}
                  className="w-max gap-1"
                  value={filters.value}
                  onValueChange={(v) => v && filters.onChange(v)}
                  options={filters.options.map((o) => ({ value: o.value, label: o.label }))}
                />
              </div>
            )}
          </div>
        )}
        <ul aria-label={`${name}: ${items.length}`} className={cn("su-scroll min-h-0 flex-1 overflow-y-auto border-t px-2 py-2", tiles && "grid grid-cols-2 content-start gap-2")}>
          {items.map((it) => {
            const on = it.id === selected;
            const label = (
              <span className="flex items-center gap-2">
                {it.marker ? (
                  <span className="grid size-3.5 shrink-0 place-items-center" aria-hidden>
                    {it.marker}
                  </span>
                ) : (
                  <span className="size-2 shrink-0 rounded-full" aria-hidden style={{ background: it.color }} />
                )}
                <span className={cn("truncate text-sm", it.tone === "muted" ? "font-normal text-muted-foreground" : it.tone === "strong" ? "font-semibold text-foreground" : "font-medium")}>{it.label}</span>
              </span>
            );
            return (
              <li key={it.id} data-id={it.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onSelect?.(it.id)}
                  className={cn(
                    "w-full rounded-[10px] text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                    focusRing,
                    on ? "bg-muted" : "hover:bg-muted/60",
                    tiles ? "flex flex-col gap-2 p-2" : "flex items-center gap-3 px-2.5 py-2",
                  )}
                >
                  {tiles && <span className="block aspect-[4/3] overflow-hidden rounded-[8px] bg-muted">{it.thumbnail}</span>}
                  <span className="min-w-0 flex-1">
                    {label}
                    {it.description && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{it.description}</span>}
                  </span>
                  {!tiles && it.meta != null && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{it.meta}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {footer && <div className="border-t px-4 py-2.5 text-xs text-muted-foreground">{footer}</div>}
      </div>
    </aside>
  );
}

export default MapPanel;
