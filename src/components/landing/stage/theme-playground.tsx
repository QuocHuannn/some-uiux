"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Input } from "@/components/ui/some-uiux/input";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import {
  DEFAULT_THEME_SETTINGS,
  findPreset,
  nearestRadius,
  THEME_PRESETS,
  THEME_RADII,
  THEME_SCALES,
  themeCss,
  ThemeCustomizer,
  ThemeScope,
  type ThemePreset,
  type ThemeSettings,
} from "@/components/ui/some-uiux/theme-customizer/theme-customizer";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { useSiteTheme } from "../../site/client-hooks";
import { BEZEL_INNER, BEZEL_OUTER } from "../section";

/*
 * The theme playground: the Theme Customizer re-themes a panel of real kit components, and only that panel. A change
 * cross-fades through a view transition scoped to the panel where the browser has them (instant elsewhere and with
 * reduced motion). Until the visitor picks a mode, the panel follows the page's light or dark.
 *
 * From 1024px the Theme Customizer sits beside the panel. Below, the panel would sit far from a 22-preset grid, so a
 * phone gets its own controls instead: one swipeable row of presets pinned right above the panel, then mode, radius
 * and font scale in one short row, so every tap changes something on screen.
 */

/** From 1024px: the customizer beside the panel. Read on the client only (this module never renders on the server). */
const wideQuery = () => matchMedia("(min-width: 1024px)");
const subscribeWide = (cb: () => void) => {
  const mq = wideQuery();
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const WEEK = [
  { day: "Mon", runs: 42, evals: 30 },
  { day: "Tue", runs: 58, evals: 41 },
  { day: "Wed", runs: 51, evals: 44 },
  { day: "Thu", runs: 74, evals: 52 },
  { day: "Fri", runs: 66, evals: 57 },
  { day: "Sat", runs: 88, evals: 61 },
  { day: "Sun", runs: 79, evals: 70 },
];

const AGENTS = [
  { name: "Release lead", job: "Ships the weekly build", state: "online", tone: "success", label: "Running" },
  { name: "Researcher", job: "Reads docs and tickets", state: "busy", tone: "info", label: "Thinking" },
  { name: "Support", job: "Answers the help line", state: "away", tone: "warning", label: "Needs you" },
  { name: "Writer", job: "Drafts the digest", state: "offline", tone: "neutral", label: "Idle" },
] as const;

function Showcase() {
  const ids = { name: useId() };
  const [range, setRange] = useState("week");
  const [digest, setDigest] = useState(true);
  const [budget, setBudget] = useState(60);
  return (
    <div className="@container flex flex-col gap-4 p-4 text-[14px] sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar label="Harbor Labs" initials="HL" shape="square" size="md" />
          <div>
            <p className="font-semibold">Harbor Labs</p>
            <p className="text-[12.5px] text-muted-foreground">Agents workspace</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm">
            Invite
          </Button>
          <Button size="sm">New agent</Button>
        </div>
      </header>

      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="rounded-xl border bg-card p-4 text-card-foreground">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">Runs and evals</p>
              <p className="text-[12.5px] text-muted-foreground">Across every agent</p>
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
            data={range === "week" ? WEEK : WEEK.map((d, i) => ({ ...d, runs: d.runs * 4 + i * 9, evals: d.evals * 4 + i * 5 }))}
            x="day"
            series={[
              { key: "runs", label: "Runs", color: "var(--chart-1)" },
              { key: "evals", label: "Evals", color: "var(--chart-2)" },
            ]}
            label="Runs and evals per day"
            height={150}
            curve="smooth"
            fadeArea
          />
        </div>

        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground">
          <p className="font-medium">Assistant</p>
          <p className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-[13.5px] text-primary-foreground">Summarise this week’s failed runs.</p>
          <div className="flex max-w-[92%] items-start gap-2">
            <span aria-hidden="true" className="mt-1 size-2 flex-none rounded-full bg-chart-3" />
            <p className="rounded-2xl rounded-tl-md bg-muted px-3.5 py-2 text-[13.5px]">
              Four runs failed, all on <span className="font-medium">rate limits</span> at 9:00. Raising the budget fixes three.
            </p>
          </div>
          <div className="mt-auto flex flex-wrap gap-1.5">
            <Badge tone="success" size="sm" dot>
              Healthy
            </Badge>
            <Badge tone="warning" size="sm" dot>
              4 failed
            </Badge>
            <Badge tone="accent" size="sm">
              Beta
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="hidden rounded-xl border bg-card p-4 text-card-foreground sm:block">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-medium">Agents</p>
            <Button variant="ghost" size="xs">
              View all
            </Button>
          </div>
          <ul className="flex flex-col">
            {AGENTS.map((a) => (
              <li key={a.name} className="flex items-center gap-3 border-t py-2.5 first:border-t-0">
                <Avatar label={a.name} size="sm" status={a.state} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{a.name}</p>
                  <p className="truncate text-[12px] text-muted-foreground">{a.job}</p>
                </div>
                <Badge tone={a.tone} size="sm" variant="soft">
                  {a.label}
                </Badge>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid content-start gap-4 rounded-xl border bg-card p-4 text-card-foreground">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.name} className="text-[13px] font-medium">
              Agent name
            </label>
            <Input id={ids.name} defaultValue="Release lead" />
          </div>
          <div className="flex flex-col gap-3">
            <Switch checked={digest} onCheckedChange={setDigest} label="Weekly digest" />
            <Checkbox label="Ask before sending email" defaultChecked />
          </div>
          <Slider value={budget} onValueChange={setBudget} min={0} max={100} step={5} label="Daily budget" formatValue={(v) => `${v}%`} />
          <Progress value={budget} label="Budget used" readout />
          <div className="flex justify-end gap-2 border-t pt-3">
            <Button variant="ghost" size="sm">
              Cancel
            </Button>
            <Button size="sm">Save changes</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A preset in its own colours: its page, the primary in the middle, a second colour in the corner. */
function Swatch({ preset, mode }: { preset: ThemePreset; mode: "light" | "dark" }) {
  const t = mode === "dark" ? preset.dark : preset.light;
  return (
    <span aria-hidden="true" className="relative grid size-5 flex-none place-items-center overflow-hidden rounded-[6px] border" style={{ background: t.background, borderColor: t.border }}>
      <span className="size-2.5 rounded-full" style={{ background: t.primary }} />
      <span className="absolute right-0 bottom-0 size-2 rounded-tl-[4px]" style={{ background: t["chart-2"] ?? t.accent }} />
    </span>
  );
}

/** Taller, narrower segments for a phone: every option at least 40px high on a coarse pointer, two controls a row. */
const TOUCH_SEGMENTS = "pointer-coarse:[&>button]:h-10 [&>button]:px-2.5";

const glyph = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const MODES = [
  {
    value: "light",
    label: (
      <>
        <svg {...glyph}>
          <circle cx="8" cy="8" r="2.75" />
          <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" />
        </svg>
        <span className="sr-only">Light</span>
      </>
    ),
  },
  {
    value: "dark",
    label: (
      <>
        <svg {...glyph}>
          <path d="M13.25 9.6A5.5 5.5 0 0 1 6.4 2.75a5.5 5.5 0 1 0 6.85 6.85Z" />
        </svg>
        <span className="sr-only">Dark</span>
      </>
    ),
  },
];

/** The phone's controls: presets in one row pinned under the site header, then mode, radius and font scale. */
function PhoneControls({ settings, onChange }: { settings: ThemeSettings; onChange: (next: ThemeSettings) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const preset = findPreset(THEME_PRESETS, settings.preset);
  const set = (patch: Partial<ThemeSettings>) => onChange({ ...settings, ...patch });
  const pick = (p: ThemePreset) => set({ preset: p.id, radius: nearestRadius(p.radius) });

  // The chosen chip stays in view as the choice changes (arrow keys, or a preset picked elsewhere).
  useEffect(() => {
    const chip = row.current?.querySelector<HTMLElement>(`[data-preset="${CSS.escape(settings.preset)}"]`);
    const view = row.current;
    if (!chip || !view) return;
    const left = chip.offsetLeft - view.clientWidth / 2 + chip.offsetWidth / 2;
    view.scrollTo({ left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [settings.preset]);

  const onKey = (e: KeyboardEvent) => {
    const i = THEME_PRESETS.findIndex((p) => p.id === preset.id);
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const to = e.key === "Home" ? 0 : e.key === "End" ? THEME_PRESETS.length - 1 : d ? (i + d + THEME_PRESETS.length) % THEME_PRESETS.length : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(THEME_PRESETS[to]);
    row.current?.querySelector<HTMLButtonElement>(`[data-preset="${CSS.escape(THEME_PRESETS[to].id)}"]`)?.focus({ preventScroll: true });
  };

  const copy = async () => {
    try {
      await writeClipboard(themeCss(preset, settings));
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the customizer on a wider screen shows the CSS */
    }
  };

  return (
    <>
      <div className="sticky top-16 z-20 -mx-4 border-y border-foreground/[0.06] bg-background/80 py-2 backdrop-blur-md sm:-mx-6">
        <div
          ref={row}
          role="radiogroup"
          aria-label="Preset"
          onKeyDown={onKey}
          className="flex snap-x gap-1.5 overflow-x-auto scroll-px-4 px-4 [scrollbar-width:none] sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
        >
          {THEME_PRESETS.map((p) => {
            const on = p.id === preset.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-preset={p.id}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(p)}
                className={cn(
                  "flex h-10 flex-none snap-start items-center gap-2 rounded-full border bg-card px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                  on ? "border-foreground/60 shadow-[0_0_0_1px_var(--foreground)]" : "text-muted-foreground hover:text-foreground",
                  focusRing,
                )}
              >
                <Swatch preset={p} mode={settings.mode} />
                {p.name}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl aria-label="Mode" value={settings.mode} onValueChange={(v) => set({ mode: v as ThemeSettings["mode"] })} options={MODES} className={TOUCH_SEGMENTS} />
        <SegmentedControl
          aria-label="Radius"
          value={String(nearestRadius(settings.radius))}
          onValueChange={(v) => set({ radius: Number(v) })}
          options={THEME_RADII.map((r) => ({ value: String(r.value), label: r.label }))}
          className={TOUCH_SEGMENTS}
        />
        <SegmentedControl
          aria-label="Font scale"
          value={String(settings.scale)}
          onValueChange={(v) => set({ scale: Number(v) })}
          options={THEME_SCALES.map((s) => ({ value: String(s.value), label: s.label }))}
          className={TOUCH_SEGMENTS}
        />
        <Button variant="secondary" size="sm" onClick={() => void copy()} className="pointer-coarse:h-10">
          {copied ? "Copied" : "Copy CSS"}
        </Button>
        <span role="status" className="sr-only">
          {copied ? "Theme CSS copied" : ""}
        </span>
      </div>
    </>
  );
}

export function ThemePlayground() {
  const site = useSiteTheme();
  const wide = useSyncExternalStore(subscribeWide, () => wideQuery().matches, () => true);
  const [own, setOwn] = useState<Omit<ThemeSettings, "mode">>({ preset: "violet-bloom", radius: 0.875, scale: DEFAULT_THEME_SETTINGS.scale });
  // null until the visitor picks a mode: the panel follows the page's light or dark until then.
  const [mode, setMode] = useState<ThemeSettings["mode"] | null>(null);
  const settings: ThemeSettings = { ...own, mode: mode ?? site };

  const apply = ({ mode: nextMode, ...rest }: ThemeSettings) => {
    setOwn(rest);
    if (nextMode !== settings.mode) setMode(nextMode);
  };
  const change = (next: ThemeSettings) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (!doc.startViewTransition || prefersReducedMotion()) return apply(next);
    doc.startViewTransition(() => flushSync(() => apply(next)));
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-5">
      {wide ? <ThemeCustomizer value={settings} onValueChange={change} title="Theme" className="lg:sticky lg:top-20" /> : <PhoneControls settings={settings} onChange={change} />}
      <div className={BEZEL_OUTER}>
        <div className={BEZEL_INNER}>
          <ThemeScope settings={settings} className="[view-transition-name:su-theme-panel]" style={{ "--su-accent": "var(--primary)" } as CSSProperties}>
            <Showcase />
          </ThemeScope>
        </div>
      </div>
    </div>
  );
}
