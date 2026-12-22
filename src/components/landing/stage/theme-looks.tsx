"use client";

import { memo, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import { useSiteTheme } from "@/components/site/client-hooks";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ThemeScope } from "@/components/ui/some-uiux/theme-customizer/theme-customizer";
import { DEFAULT_THEME_SETTINGS, findPreset, THEME_PRESETS, themeCss, type ThemeMode, type ThemePreset } from "@/components/ui/some-uiux/theme-customizer/theme-presets";
import { cn } from "@/lib/some-uiux/utils";
import { CopyGlyph } from "../icons";
import { FOCUS } from "../section";
import { centreInRow } from "../row-scroll";
import { useCopy } from "../use-copy";
import { ALL_LOOKS, LOOK_CHIP, LOOK_CHIP_ALL, LOOK_CHIP_PRESET, LOOK_CONTROLS, LOOK_PANEL, LOOK_ROW, LOOK_STACK } from "./look-styles";

/*
 * One page in many looks: the same panel of real kit components drawn once per theme, every copy the full size and cut
 * to its own diagonal slice, so the slices line up into one page. Pointing at a slice widens it; choosing a look opens
 * it over the whole panel, where it works, and its CSS can be copied. The slices are clip-paths, so nothing reflows.
 */

interface Look {
  preset: string;
  mode: ThemeMode;
}
/** The slices, left to right: neighbours far apart in colour and light. The first PHONE of them fit a phone. */
const LOOKS: Look[] = [
  { preset: "violet-bloom", mode: "light" },
  { preset: "terminal-green", mode: "dark" },
  { preset: "neo-brutalism", mode: "light" },
  { preset: "solar-dusk", mode: "dark" },
  { preset: "risograph-ink", mode: "light" },
  { preset: "cosmic-night", mode: "dark" },
  { preset: "sage-garden", mode: "light" },
  { preset: "art-deco-gold", mode: "dark" },
];
const PHONE = 5;
/** How far a cut leans, in percent of the panel's width, each way from its middle. */
const LEAN = 3;
/** The gap between two slices, in percent of the width. */
const GAP = 0.18;
/** How much wider the slice under the pointer is. */
const WIDE = 2.4;

/**
 * Where the cuts are, in percent: `n + 1` edges for `n` slices. An open slice has the whole width. The two outer edges
 * sit past the panel by the lean, so the outer slices reach its corners.
 */
function cuts(n: number, open: number | null, over: number | null): number[] {
  const weight = Array.from({ length: n }, (_, i) => (open !== null ? Number(i === open) : i === over ? WIDE : 1));
  const sum = weight.reduce((a, b) => a + b, 0);
  let x = 0;
  const inner = weight.map((w) => (x += (w / sum) * 100));
  return [0, ...inner].map((e) => (e < 0.01 ? -LEAN : e > 99.99 ? 100 + LEAN : e));
}

const WEEK = [
  { day: "Mon", online: 18, shop: 9 },
  { day: "Tue", online: 24, shop: 12 },
  { day: "Wed", online: 21, shop: 15 },
  { day: "Thu", online: 32, shop: 14 },
  { day: "Fri", online: 38, shop: 22 },
  { day: "Sat", online: 46, shop: 34 },
  { day: "Sun", online: 29, shop: 19 },
];
const ORDERS = [
  { name: "Ines Marchetti", what: "Two stoneware bowls", tone: "success", label: "Paid" },
  { name: "Tomasz Wrona", what: "Tall vase, ash glaze", tone: "warning", label: "In the kiln" },
  { name: "Adaeze Obi", what: "Tea set for six", tone: "info", label: "Shipped" },
] as const;

/**
 * The page every look shows: a pottery studio's day, from kit components only. It takes no props, so pointing at a slice
 * or choosing a look moves the cuts without rendering every copy again.
 */
const Studio = memo(function Studio() {
  const field = useId();
  const [range, setRange] = useState("week");
  const [open, setOpen] = useState(true);
  const [seats, setSeats] = useState(8);
  return (
    <div className="@container flex h-full flex-col gap-4 p-4 text-[14px] sm:p-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar label="Fold and Fire" initials="FF" shape="square" size="md" />
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold tracking-[-0.01em]">Fold & Fire Pottery</p>
            <p className="truncate text-[12.5px] text-muted-foreground">Saturday, 14 orders to pack</p>
          </div>
        </div>
        <div className="flex flex-none gap-2">
          <Button variant="secondary" size="sm" className="hidden sm:inline-flex">
            Print labels
          </Button>
          <Button size="sm">New order</Button>
        </div>
      </header>

      <div className="grid min-h-0 gap-4 @2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="rounded-xl border bg-card p-4 text-card-foreground">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div>
              <p className="text-[12.5px] text-muted-foreground">Orders</p>
              <p className="text-[24px] leading-8 font-semibold tracking-[-0.02em] tabular-nums">{range === "week" ? "333" : "1,521"}</p>
            </div>
            <SegmentedControl
              aria-label="Range"
              size="sm"
              value={range}
              onValueChange={setRange}
              options={[
                { value: "week", label: "Week" },
                { value: "month", label: "Month" },
              ]}
            />
          </div>
          <Chart
            type="area"
            data={range === "week" ? WEEK : WEEK.map((d, i) => ({ ...d, online: d.online * 4 + i * 6, shop: d.shop * 4 + i * 3 }))}
            x="day"
            series={[
              { key: "online", label: "Online", color: "var(--chart-1)" },
              { key: "shop", label: "In the shop", color: "var(--chart-2)" },
            ]}
            label="Orders per day"
            height={150}
            curve="smooth"
            fadeArea
          />
        </div>
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground">
          <p className="font-medium">Ines asked about her bowls</p>
          <p className="max-w-[90%] self-start rounded-2xl rounded-bl-md bg-muted px-3.5 py-2 text-[13.5px]">Could the second one be a little deeper? It is for ramen.</p>
          <p className="max-w-[90%] self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-[13.5px] text-primary-foreground">Yes, I will throw it 2 cm deeper on Monday.</p>
          <div className="mt-auto hidden flex-wrap gap-1.5 @2xl:flex">
            <Badge tone="success" size="sm" dot>
              Paid
            </Badge>
            <Badge tone="accent" size="sm">
              Custom size
            </Badge>
          </div>
        </div>
      </div>

      <div className="hidden min-h-0 gap-4 @2xl:grid @2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <ul className="flex flex-col rounded-xl border bg-card px-4 py-1.5 text-card-foreground">
          {ORDERS.map((o) => (
            <li key={o.name} className="flex items-center gap-3 border-t py-2.5 first:border-t-0">
              <Avatar label={o.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{o.name}</p>
                <p className="truncate text-[12.5px] text-muted-foreground">{o.what}</p>
              </div>
              <Badge tone={o.tone} size="sm" variant="soft">
                {o.label}
              </Badge>
            </li>
          ))}
        </ul>
        <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 text-card-foreground">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={field} className="text-[13px] font-medium">
              Next workshop
            </label>
            <Input id={field} defaultValue="Wheel throwing, Sunday 10:00" />
          </div>
          <Slider value={seats} onValueChange={setSeats} min={2} max={12} step={1} label="Seats" formatValue={(v) => String(v)} />
          <Switch checked={open} onCheckedChange={setOpen} label="Open for booking" />
        </div>
      </div>
    </div>
  );
});

/** A preset in its own colours: its page, with the primary in the middle. */
function Swatch({ preset, mode }: { preset: ThemePreset; mode: ThemeMode }) {
  const t = preset[mode];
  return (
    <span aria-hidden="true" className="relative grid size-5 flex-none place-items-center overflow-hidden rounded-full border" style={{ background: t.background, borderColor: t.border }}>
      <span className="size-2.5 rounded-full" style={{ background: t.primary }} />
    </span>
  );
}

export function ThemeLooks({ phone }: { phone: boolean }) {
  const site = useSiteTheme();
  const slices = phone ? LOOKS.slice(0, PHONE) : LOOKS;
  const [look, setLook] = useState<Look | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const { source, state, copy, said } = useCopy("CSS");

  // A chosen look that is not one of the slices (a phone has fewer of them) joins them at the right edge, with no width
  // until it opens; it stays there while it closes.
  const slot = look ? slices.findIndex((s) => s.preset === look.preset) : -1;
  const [last, setLast] = useState<Look | null>(null);
  const extra = look && slot < 0 ? look : last;
  const layers = extra ? [...slices, extra] : slices;
  const open = look ? (slot >= 0 ? slot : layers.length - 1) : null;
  const edges = cuts(slices.length, open !== null && open < slices.length ? open : null, over);
  const extraOpen = look !== null && slot < 0;

  const choose = (next: Look | null) => {
    if (next && !slices.some((s) => s.preset === next.preset)) setLast(next);
    setLook(next);
    setOver(null);
  };
  const modeFor = (id: string): ThemeMode => LOOKS.find((l) => l.preset === id)?.mode ?? site;
  const css = look ? themeCss(findPreset(THEME_PRESETS, look.preset), { radius: findPreset(THEME_PRESETS, look.preset).radius, scale: DEFAULT_THEME_SETTINGS.scale }) : "";

  const options = [null, ...THEME_PRESETS];
  const chosen = look ? THEME_PRESETS.findIndex((p) => p.id === look.preset) + 1 : 0;
  // A slice opened by touch may have its chip out of sight in the phone's row.
  useEffect(() => centreInRow(row.current, row.current?.children[chosen]), [chosen]);
  const onKey = (e: KeyboardEvent) => {
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (chosen + 1) % options.length
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (chosen - 1 + options.length) % options.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? options.length - 1
              : null;
    if (to === null) return;
    e.preventDefault();
    const p = options[to];
    choose(p && { preset: p.id, mode: modeFor(p.id) });
    row.current?.querySelectorAll<HTMLButtonElement>("[role=radio]")[to]?.focus();
  };

  return (
    <div className={LOOK_STACK}>
      <div className={cn(LOOK_PANEL, "bg-foreground/15 shadow-[0_40px_90px_-50px_rgb(0_0_0/0.5)]")} onPointerLeave={() => setOver(null)}>
        {layers.map((l, i) => {
          const isExtra = i >= slices.length;
          const on = i === open;
          // The slice's four corners. The open one and its neighbours keep their lean while they travel.
          const [a, b] = isExtra ? (extraOpen ? [-LEAN, 100 + LEAN] : [100 + LEAN, 100 + LEAN]) : [edges[i], edges[i + 1]];
          const gap = on ? 0 : GAP;
          const cut = `polygon(${a + LEAN + gap}% 0, ${b + LEAN - gap}% 0, ${b - LEAN - gap}% 100%, ${a - LEAN + gap}% 100%)`;
          const preset = findPreset(THEME_PRESETS, l.preset);
          const settings = { preset: l.preset, mode: on && look ? look.mode : l.mode, radius: preset.radius, scale: 1 };
          return (
            <div key={isExtra ? "extra" : l.preset} className={cn("absolute inset-0 transition-[clip-path] duration-700 ease-(--su-ease-out) motion-reduce:transition-none", isExtra && "z-10", on && "z-20")} style={{ clipPath: cut }}>
              <div inert={!on} className="h-full">
                <ThemeScope settings={settings} className="h-full" style={{ "--su-accent": "var(--primary)" } as CSSProperties}>
                  <Studio />
                </ThemeScope>
              </div>
              {/* The pointer's way in; the list under the panel is the keyboard's. */}
              {open === null && !isExtra && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOver(i)}
                  onClick={() => choose(l)}
                  className="absolute inset-0 cursor-pointer"
                >
                  <span
                    className={cn(
                      "absolute bottom-3 hidden -translate-x-1/2 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap shadow-[0_2px_10px_rgb(0_0_0/0.25)] transition-opacity duration-(--su-dur) lg:block",
                      over !== null && over !== i && "opacity-0",
                    )}
                    style={{ left: `${(Math.max(0, a - LEAN) + Math.min(100, b - LEAN)) / 2}%`, background: preset[l.mode].primary, color: preset[l.mode]["primary-foreground"] }}
                  >
                    {preset.name}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className={LOOK_CONTROLS}>
        <div ref={row} role="radiogroup" aria-label="Look" onKeyDown={onKey} className={LOOK_ROW}>
          {options.map((p, i) => (
            <button
              key={p?.id ?? "all"}
              type="button"
              role="radio"
              aria-checked={i === chosen}
              tabIndex={i === chosen ? 0 : -1}
              onClick={() => choose(p && { preset: p.id, mode: modeFor(p.id) })}
              className={cn(
                LOOK_CHIP,
                "cursor-pointer bg-card/70 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                p ? LOOK_CHIP_PRESET : LOOK_CHIP_ALL,
                i === chosen ? "border-foreground text-foreground" : "text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                FOCUS,
              )}
            >
              {p && <Swatch preset={p} mode={modeFor(p.id)} />}
              {p?.name ?? ALL_LOOKS}
            </button>
          ))}
        </div>
        <div className={cn("flex flex-none items-center gap-2", !look && "invisible")}>
          <SegmentedControl
            aria-label="Light or dark"
            size="sm"
            className="pointer-coarse:[&>button]:h-11"
            value={look?.mode ?? site}
            onValueChange={(m) => look && choose({ ...look, mode: m as ThemeMode })}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
          <button
            type="button"
            onClick={() => void copy(css)}
            className={cn("inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-foreground px-4 text-[13.5px] font-medium whitespace-nowrap text-background transition-transform duration-(--su-dur) active:scale-[0.98] pointer-coarse:h-11", FOCUS)}
          >
            <CopyGlyph copied={state === "copied"} className="size-4" />
            {state === "copied" ? "Copied" : "Copy its CSS"}
          </button>
        </div>
      </div>
      {/* What a blocked clipboard selects: shown only then. */}
      <pre ref={source as RefObject<HTMLPreElement | null>} tabIndex={state === "blocked" ? 0 : undefined} className={cn("max-h-40 overflow-auto rounded-xl border bg-muted/40 p-3 font-mono text-[12px]", state !== "blocked" && "hidden")}>
        {css}
      </pre>
      <p aria-live="polite" className="sr-only">
        {said || (look ? `${findPreset(THEME_PRESETS, look.preset).name}, ${look.mode}` : "")}
      </p>
    </div>
  );
}
