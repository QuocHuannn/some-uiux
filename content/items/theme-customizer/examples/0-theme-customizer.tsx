"use client";

import { useId, useState } from "react";
import { DEFAULT_THEME_SETTINGS, ThemeCustomizer, ThemeScope, type ThemeSettings } from "@/components/ui/some-uiux/theme-customizer/theme-customizer";

export const title = "Theme customizer";
export const flush = true;

/*
 * The preview is plain shadcn-style markup on purpose: tokens for colour (bg-card, text-muted-foreground, bg-chart-1…) and
 * the radius scale (rounded-md, rounded-xl) for corners, which is what the copied CSS drives in a shadcn app.
 */
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const btn = `inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors ${focus}`;

const DATA = {
  week: [42, 58, 51, 74, 66, 88, 79],
  month: [61, 47, 70, 83, 64, 72, 91],
};
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const NAV = ["Overview", "Reports", "Agents", "Settings"];

function Preview() {
  const [range, setRange] = useState<"week" | "month">("week");
  const [digest, setDigest] = useState(true);
  const [name, setName] = useState("Harbor Labs");
  const [nav, setNav] = useState("Overview");
  const [notice, setNotice] = useState<string | null>(null);
  const ids = { name: useId(), digest: useId() };
  const bars = DATA[range];
  const max = Math.max(...bars);

  return (
    <div className="flex min-h-full text-sm">
      <nav aria-label="Preview" className="hidden w-44 flex-none flex-col gap-1 border-r border-sidebar-border bg-sidebar p-3 text-sidebar-foreground @2xl:flex">
        <div className="mb-3 flex items-center gap-2 px-2 pt-1 font-semibold">
          <span aria-hidden="true" className="grid size-6 place-items-center rounded-md bg-sidebar-primary text-[11px] text-sidebar-primary-foreground">
            HL
          </span>
          {name.trim() || "Workspace"}
        </div>
        {NAV.map((n) => (
          <button
            key={n}
            type="button"
            aria-current={n === nav ? "page" : undefined}
            onClick={() => setNav(n)}
            className={`rounded-md px-2 py-1.5 text-left transition-colors ${n === nav ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/60"} ${focus}`}
          >
            {n}
          </button>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 @lg:p-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold">{nav}</h3>
            <p className="text-xs text-muted-foreground">Last 7 days across every agent</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setNotice("Invite link copied.")} className={`${btn} border border-input bg-background hover:bg-accent hover:text-accent-foreground`}>
              Invite
            </button>
            <button type="button" onClick={() => setNotice("Report queued. It will be ready in a minute.")} className={`${btn} bg-primary text-primary-foreground hover:bg-primary/90`}>
              New report
            </button>
          </div>
        </header>
        <p role="status" className={notice ? "rounded-lg border bg-accent px-3 py-2 text-xs text-accent-foreground" : "sr-only"}>
          {notice}
        </p>

        <div className="grid grid-cols-1 gap-3 @md:grid-cols-3">
          {[
            ["Runs", "1,284", "+12%"],
            ["Success rate", "97.4%", "+0.6 pt"],
            ["Avg. cost", "$0.042", "−8%"],
          ].map(([label, value, delta]) => (
            <div key={label} className="rounded-xl border bg-card p-4 text-card-foreground">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">{delta} vs last period</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border bg-card p-4 text-card-foreground">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">Runs per day</p>
            <div role="radiogroup" aria-label="Range" className="inline-flex rounded-md bg-muted p-0.5">
              {(["week", "month"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={range === r}
                  onClick={() => setRange(r)}
                  className={`rounded-[calc(var(--radius)*0.6)] px-2.5 py-1 text-xs font-medium transition-colors ${range === r ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"} ${focus}`}
                >
                  {r === "week" ? "This week" : "Last month"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 flex h-32 items-end gap-2" role="img" aria-label={`Runs per day, ${range === "week" ? "this week" : "last month"}: ${bars.join(", ")}`}>
            {bars.map((b, i) => (
              <div key={DAYS[i]} className="flex h-full flex-1 flex-col justify-end gap-1.5">
                <div className="rounded-t-md transition-[height] duration-300 motion-reduce:transition-none" style={{ height: `${(b / max) * 100}%`, background: `var(--chart-${(i % 5) + 1})` }} />
                <span className="text-center text-[11px] text-muted-foreground">{DAYS[i]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 rounded-xl border bg-card p-4 text-card-foreground">
          <div className="grid gap-1.5">
            <label htmlFor={ids.name} className="text-sm font-medium">
              Workspace name
            </label>
            <input
              id={ids.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="grid gap-0.5">
              <span id={ids.digest} className="text-sm font-medium">
                Weekly digest
              </span>
              <span className="text-xs text-muted-foreground">A summary every Monday at 9:00.</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={digest}
              aria-labelledby={ids.digest}
              onClick={() => setDigest((d) => !d)}
              className={`relative inline-flex h-5 w-9 flex-none items-center rounded-full p-0.5 transition-colors ${digest ? "bg-primary" : "bg-input"} ${focus}`}
            >
              <span className={`size-4 rounded-full bg-background shadow-sm transition-transform motion-reduce:transition-none ${digest ? "translate-x-4" : ""}`} />
            </button>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setName("Harbor Labs")} className={`${btn} hover:bg-accent hover:text-accent-foreground`}>
              Reset
            </button>
            <button type="button" onClick={() => setNotice(`Saved “${name.trim() || "Workspace"}”.`)} className={`${btn} bg-secondary text-secondary-foreground hover:bg-secondary/80`}>
              Save changes
            </button>
            <button type="button" onClick={() => setNotice("Demo: nothing was deleted.")} className={`${btn} text-destructive hover:bg-destructive/10`}>
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ThemeCustomizerExample() {
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME_SETTINGS);
  return (
    <div className="@container border-t bg-muted/30 p-3 sm:p-4">
      <div className="grid items-start gap-4 @3xl:grid-cols-[320px_minmax(0,1fr)]">
        <ThemeCustomizer value={theme} onValueChange={setTheme} />
        <ThemeScope settings={theme} className="@container overflow-hidden rounded-2xl border">
          <Preview />
        </ThemeScope>
      </div>
    </div>
  );
}
