"use client";
/** @registry name="template-site-analytics" type="block" title="Site analytics" description="A web analytics screen on the App Shell: sites in the switcher, saved views, a range menu and CSV export; four KPI tabs over one chart you inspect day by day and drag to zoom, with the previous period on demand; pages, channels and regions that filter everything when clicked; and a sortable table per dimension. Demo data, replace it with yours." */

/**
 * SiteAnalyticsTemplate: a product analytics screen on the App Shell. Every figure is derived from the daily series and
 * the row shares in site-analytics-data.ts: a filter multiplies the series by the share of the rows it keeps, so the
 * KPIs, the chart and the other cards all follow. Swap the data file for your own source.
 *
 * The window scrolls and the sidebar and topbar stick (layout "page"). Put it in a box with layout="fill".
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AppShell, type SidebarNode } from "../app-shell/app-shell";
import { Button } from "../../button";
import { Menu } from "../../menu";
import { SegmentedControl } from "../../segmented-control";
import { Switch } from "../../switch";
import { UserMenu } from "../../user-menu";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { DAYS, RANGES, SAMPLE_SITES, SAMPLE_TODAY, SAMPLE_VIEWS, seeded, type SavedView, type SiteData, type SiteDimension, type SiteMetric, type SiteRow } from "./site-analytics-data";

export type { SavedView, SiteData, SiteDimension, SiteMetric, SiteRow } from "./site-analytics-data";

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const NAV: SidebarNode[] = [
  { id: "overview", label: "Overview", href: "#/overview", icon: glyph("M2.5 13.5h11M4 11V7M8 11V3.5M12 11V6") },
  { id: "page", label: "Pages", href: "#/pages", icon: glyph("M4 2.5h5l3 3v8H4zM9 2.5v3h3") },
  { id: "channel", label: "Channels", href: "#/channels", icon: glyph("M2.5 8h3l2-4.5 2 9 2-4.5h2") },
  { id: "region", label: "Regions", href: "#/regions", icon: glyph("M8 13.5s4.5-3.6 4.5-7.5a4.5 4.5 0 0 0-9 0c0 3.9 4.5 7.5 4.5 7.5zM8 7.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z") },
];

const DIMS: { id: SiteDimension; label: string; noun: string; column: string }[] = [
  { id: "page", label: "Pages", noun: "Page", column: "Page" },
  { id: "channel", label: "Channels", noun: "Channel", column: "Channel" },
  { id: "region", label: "Regions", noun: "Region", column: "Region" },
];

const METRICS: { id: SiteMetric; label: string; good: "up" | "down" }[] = [
  { id: "people", label: "People", good: "up" },
  { id: "sessions", label: "Sessions", good: "up" },
  { id: "orders", label: "Orders", good: "up" },
  { id: "conversion", label: "Conversion", good: "up" },
];

const int = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dayOf = (i: number) => dayFmt.format(new Date(SAMPLE_TODAY - (DAYS - 1 - i) * 86400000));
const fmtMetric = (m: SiteMetric, v: number, short = false) => (m === "conversion" ? `${(v * 100).toFixed(2)}%` : short && v >= 10000 ? compact.format(v) : int.format(Math.round(v)));

type Filter = { dim: SiteDimension; value: string };

/** How much of the traffic (f) and of the orders (o) the filters keep. */
interface Scale {
  f: number;
  o: number;
}

/** A row of a dimension with its figures for a range. */
interface RowValue extends SiteRow {
  value: number;
  people: number;
  sessions: number;
  orders: number;
}

interface SiteMath {
  day: (m: SiteMetric, i: number, s?: Scale) => number;
  total: (m: SiteMetric, a: number, b: number, s?: Scale) => number;
  rows: (dim: SiteDimension, m: SiteMetric, a: number, b: number) => RowValue[];
}

/** Totals of the series between two day indices (inclusive), scaled by the filters. */
function useSiteMath(site: SiteData, filters: Filter[]): SiteMath {
  return useMemo(() => {
    const scale = (except?: SiteDimension): Scale => {
      let f = 1;
      let o = 1;
      for (const d of DIMS) {
        if (d.id === except) continue;
        const kept = filters.filter((x) => x.dim === d.id).map((x) => x.value);
        if (!kept.length) continue;
        const rows = site.rows[d.id].filter((r) => kept.includes(r.name));
        f *= rows.reduce((a, r) => a + r.share, 0);
        o *= rows.reduce((a, r) => a + r.share * r.convert, 0);
      }
      return { f, o };
    };
    const all = scale();
    const day = (m: SiteMetric, i: number, s = all) => {
      if (m === "people") return site.people[i] * s.f;
      if (m === "sessions") return site.sessions[i] * s.f;
      if (m === "orders") return site.orders[i] * s.o;
      return site.sessions[i] ? (site.orders[i] * s.o) / (site.sessions[i] * s.f || 1) : 0;
    };
    const total = (m: SiteMetric, a: number, b: number, s = all): number => {
      if (m === "conversion") return total("orders", a, b, s) / (total("sessions", a, b, s) || 1);
      let t = 0;
      for (let i = Math.max(0, a); i <= Math.min(DAYS - 1, b); i++) t += day(m, i, s);
      return t;
    };
    /** One dimension's rows for a range, with the other dimensions' filters applied. */
    const rows = (dim: SiteDimension, m: SiteMetric, a: number, b: number) => {
      const s = scale(dim);
      return site.rows[dim].map((r) => {
        const rs = { f: s.f * r.share, o: s.o * r.share * r.convert };
        return { ...r, value: total(m, a, b, rs), people: total("people", a, b, rs), sessions: total("sessions", a, b, rs), orders: total("orders", a, b, rs) };
      });
    };
    return { day, total, rows };
  }, [site, filters]);
}

/** A monotone cubic path through points, so the line never overshoots a day. */
function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  const n = pts.length;
  const d: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0] || 1));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  let p = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (pts[i + 1][0] - pts[i][0]) / 3;
    p += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + m[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - m[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return p;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const s of [1, 2, 2.5, 5, 10]) if (s * p >= v) return s * p;
  return 10 * p;
}

export interface SiteAnalyticsTemplateProps {
  /** "page": the window scrolls. "fill": the screen fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a screen shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  labelPrefix?: string;
  /** Sites in the switcher. Default: the two sample sites. */
  sites?: SiteData[];
  /** Saved views in the sidebar. */
  views?: SavedView[];
  defaultSite?: string;
  /** "7d", "28d", "90d" or "ytd". Default "28d". */
  defaultRange?: string;
  defaultMetric?: SiteMetric;
  /** Live visitors in the sidebar footer, ticking every 4 seconds. Default true. */
  live?: boolean;
  className?: string;
}

export function SiteAnalyticsTemplate({ layout = "page", embedded, labelPrefix, sites = SAMPLE_SITES, views = SAMPLE_VIEWS, defaultSite, defaultRange = "28d", defaultMetric = "people", live = true, className }: SiteAnalyticsTemplateProps) {
  const uid = useId();
  const [siteId, setSiteId] = useState(defaultSite ?? sites[0]?.id ?? "");
  const site = sites.find((s) => s.id === siteId) ?? sites[0];
  const [page, setPage] = useState<"overview" | SiteDimension>("overview");
  const [viewId, setViewId] = useState<string | null>(null);
  const [rangeId, setRangeId] = useState(defaultRange);
  const [zoom, setZoom] = useState<[number, number] | null>(null);
  const [metric, setMetric] = useState<SiteMetric>(defaultMetric);
  const [compare, setCompare] = useState(false);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [announce, setAnnounce] = useState("");
  const [exported, setExported] = useState(false);
  const exportTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(exportTimer.current), []);
  const math = useSiteMath(site, filters);

  const range = RANGES.find((r) => r.id === rangeId) ?? RANGES[1];
  const end = DAYS - 1;
  const [a, b] = zoom ?? [end - range.days + 1, end];
  const span = b - a + 1;
  const rangeText = zoom ? `${dayOf(a)} – ${dayOf(b)}` : range.label;

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href]")) e.preventDefault();
  };

  const toggleFilter = (dim: SiteDimension, value: string) => {
    const on = filters.some((f) => f.dim === dim && f.value === value);
    const next = on ? filters.filter((f) => !(f.dim === dim && f.value === value)) : [...filters, { dim, value }];
    setFilters(next);
    setViewId(null);
    const noun = DIMS.find((d) => d.id === dim)?.noun ?? dim;
    setAnnounce(on ? `Removed filter: ${noun} is ${value}.` : `Added filter: ${noun} is ${value}.`);
  };
  const applyView = (v: SavedView) => {
    setViewId(v.id);
    setFilters(v.filters);
    setRangeId(v.range);
    setZoom(null);
    setPage("overview");
    setAnnounce(`${v.name}: ${RANGES.find((r) => r.id === v.range)?.label ?? v.range}, ${v.filters.length} filter${v.filters.length === 1 ? "" : "s"}.`);
  };

  const exportCsv = () => {
    const lines: string[] = [];
    if (page === "overview") {
      lines.push(["date", ...METRICS.map((m) => m.id)].join(","));
      for (let i = a; i <= b; i++) lines.push([new Date(SAMPLE_TODAY - (DAYS - 1 - i) * 86400000).toISOString().slice(0, 10), ...METRICS.map((m) => (m.id === "conversion" ? math.day("conversion", i).toFixed(4) : Math.round(math.day(m.id, i))))].join(","));
    } else {
      lines.push([page, "people", "sessions", "orders"].join(","));
      for (const r of math.rows(page, "people", a, b)) lines.push([`"${r.name.replace(/"/g, '""')}"`, Math.round(r.people), Math.round(r.sessions), Math.round(r.orders)].join(","));
    }
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${site.name}-${page}-${rangeId}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExported(true);
    setAnnounce(`Downloaded ${page === "overview" ? span + " days" : DIMS.find((d) => d.id === page)?.label.toLowerCase()} as CSV.`);
    window.clearTimeout(exportTimer.current);
    exportTimer.current = window.setTimeout(() => setExported(false), 2000);
  };

  const groups = views.length
    ? [{ id: "views", label: "Saved views", items: views.map((v) => ({ id: `view:${v.id}`, label: v.name, href: `#/views/${v.id}`, icon: glyph(v.filters.some((f) => f.dim === "channel") ? "M2.5 8h3l2-4.5 2 9 2-4.5h2" : v.filters.some((f) => f.dim === "region") ? "M8 13.5s4.5-3.6 4.5-7.5a4.5 4.5 0 0 0-9 0c0 3.9 4.5 7.5 4.5 7.5z" : "M4 2.5h5l3 3v8H4z"), count: undefined })) }]
    : [];
  const pageLabel = page === "overview" ? "Overview" : (DIMS.find((d) => d.id === page)?.label ?? "");

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        onHome={() => setPage("overview")}
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        workspaces={sites.map((s) => ({ id: s.id, name: s.name, description: `${compact.format(s.people[end])} people today` }))}
        workspace={site.id}
        onWorkspaceChange={(id) => {
          setSiteId(id);
          setFilters([]);
          setViewId(null);
          setZoom(null);
          setAnnounce(`Switched to ${sites.find((s) => s.id === id)?.name ?? id}.`);
        }}
        nav={NAV}
        active={viewId ? `view:${viewId}` : page}
        onSelect={(n) => {
          if (n.id.startsWith("view:")) {
            const v = views.find((x) => `view:${x.id}` === n.id);
            if (v) applyView(v);
          } else {
            setPage(n.id as "overview" | SiteDimension);
            setViewId(null);
          }
        }}
        groups={groups}
        sidebarFooter={live ? <LiveNow seed={site.id.length * 7 + 3} base={Math.round(site.people[end] / 70)} /> : undefined}
        breadcrumb={[{ label: site.name, href: "#/overview" }, { label: pageLabel }]}
        user={<UserMenu user={{ name: "Mirte Jansen", email: "mirte@fernhouse.shop" }} items={[{ id: "profile", label: "Profile" }, { id: "sites", label: "Manage sites" }]} onSignOut={() => {}} sheet="never" />}
      >
        <div className="@container mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 sm:p-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 id={`${uid}-title`} tabIndex={-1} className="text-[22px] leading-8 font-semibold tracking-[-0.01em] outline-none">
                {pageLabel}
              </h1>
              <p className="text-[13px] text-muted-foreground">
                {site.name} · {rangeText}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Menu
                aria-label="Date range"
                role="listbox"
                align="end"
                trigger={
                  <Button variant="secondary" size="sm" icon={glyph("M3 4.5h10v9H3zM3 7h10M6 3v2.5M10 3v2.5")}>
                    <span className="@max-[520px]:hidden">{zoom ? "Custom range" : range.label}</span>
                    <span className="@min-[521px]:hidden">{zoom ? "Custom" : range.short}</span>
                  </Button>
                }
                items={RANGES.map((r) => ({ id: r.id, label: r.label, kind: "radio" as const, checked: !zoom && r.id === rangeId }))}
                onSelect={(item) => {
                  setRangeId(item.id);
                  setZoom(null);
                  setViewId(null);
                  setAnnounce(`${RANGES.find((r) => r.id === item.id)?.label}.`);
                }}
              />
              <Button variant="secondary" size="sm" onClick={exportCsv} icon={glyph(exported ? "M3.5 8.5l3 3 6-7" : "M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10")} aria-label={exported ? "Exported" : "Export CSV"}>
                <span className="inline-block w-[5.5ch] text-left @max-[520px]:hidden">{exported ? "Saved" : "Export"}</span>
              </Button>
            </div>
          </header>

          {filters.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filters">
              {filters.map((f) => {
                const noun = DIMS.find((d) => d.id === f.dim)?.noun ?? f.dim;
                return (
                  <button
                    key={`${f.dim}:${f.value}`}
                    type="button"
                    aria-label={`Remove filter: ${noun} is ${f.value}`}
                    onClick={(e) => {
                      const next = (e.currentTarget.nextElementSibling ?? e.currentTarget.previousElementSibling) as HTMLElement | null;
                      toggleFilter(f.dim, f.value);
                      requestAnimationFrame(() => (next && next.isConnected ? next : document.getElementById(`${uid}-kpis`)?.querySelector<HTMLElement>("[aria-selected=true]"))?.focus());
                    }}
                    className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border bg-muted/60 pr-1.5 pl-2.5 text-[12.5px] hover:bg-muted", focusRing)}
                  >
                    <span className="text-muted-foreground">{noun} is</span>
                    <span className="font-medium">{f.value}</span>
                    <span aria-hidden="true" className="grid size-4 place-items-center rounded-full text-muted-foreground [&_svg]:size-3">
                      {glyph("M4.5 4.5l7 7M11.5 4.5l-7 7")}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setFilters([]);
                  setViewId(null);
                  setAnnounce("Filters cleared.");
                  requestAnimationFrame(() => document.getElementById(`${uid}-kpis`)?.querySelector<HTMLElement>("[aria-selected=true]")?.focus());
                }}
                className={cn("h-7 rounded-full px-2 text-[12.5px] text-muted-foreground hover:text-foreground", focusRing)}
              >
                Clear all
              </button>
            </div>
          )}

          {page === "overview" ? (
            <>
              <KpiChart uid={uid} metric={metric} setMetric={setMetric} compare={compare} setCompare={setCompare} math={math} a={a} b={b} zoomed={!!zoom} setZoom={setZoom} rangeLabel={rangeText} />
              <div className="grid grid-cols-1 gap-4 @[640px]:grid-cols-2 @[1000px]:grid-cols-3">
                {DIMS.map((d) => (
                  <Breakdown
                    key={d.id}
                    dim={d.id}
                    label={d.label}
                    metric={metric}
                    rows={math.rows(d.id, metric, a, b)}
                    filters={filters}
                    onToggle={toggleFilter}
                    onMore={() => {
                      // The card (and the button pressed) is replaced by the table: hand focus to the new page title.
                      setPage(d.id);
                      requestAnimationFrame(() => document.getElementById(`${uid}-title`)?.focus());
                    }}
                  />
                ))}
              </div>
            </>
          ) : (
            <DimTable dim={page} rows={math.rows(page, "people", a, b)} filters={filters} onToggle={toggleFilter} />
          )}
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
        </div>
      </AppShell>
    </div>
  );
}

/* ── KPI tabs and the chart ── */

function KpiChart({
  uid,
  metric,
  setMetric,
  compare,
  setCompare,
  math,
  a,
  b,
  zoomed,
  setZoom,
  rangeLabel,
}: {
  uid: string;
  metric: SiteMetric;
  setMetric: (m: SiteMetric) => void;
  compare: boolean;
  setCompare: (on: boolean) => void;
  math: SiteMath;
  a: number;
  b: number;
  zoomed: boolean;
  setZoom: (z: [number, number] | null) => void;
  rangeLabel: string;
}) {
  const span = b - a + 1;
  const tabsRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [inspect, setInspect] = useState<number | null>(null);
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [said, setSaid] = useState("");
  const drag = useRef<{ from: number; id: number } | null>(null);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  // A new range or metric drops the inspected day and any selection.
  const key = `${a}-${b}-${metric}`;
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setInspect(null);
    setSel(null);
  }

  const H = 220;
  const padL = 44;
  const padR = 12;
  const padT = 12;
  const padB = 26;
  const values = Array.from({ length: span }, (_, i) => math.day(metric, a + i));
  const prev = compare ? Array.from({ length: span }, (_, i) => math.day(metric, a - span + i)) : [];
  const max = niceMax(Math.max(...values, ...prev, 0) * 1.05);
  const iw = Math.max(1, w - padL - padR);
  const x = (i: number) => padL + (span < 2 ? iw / 2 : (i / (span - 1)) * iw);
  const y = (v: number) => padT + (1 - v / max) * (H - padT - padB);
  const line = smoothPath(values.map((v, i) => [x(i), y(v)]));
  const area = line ? `${line}L${x(span - 1).toFixed(1)},${(H - padB).toFixed(1)}L${x(0).toFixed(1)},${(H - padB).toFixed(1)}Z` : "";
  const prevLine = compare ? smoothPath(prev.map((v, i) => [x(i), y(v)])) : "";
  const ticks = [0, 0.5, 1].map((t) => max * t);
  const labels = Array.from(new Set([0, Math.round((span - 1) / 3), Math.round(((span - 1) * 2) / 3), span - 1]));

  const totals = METRICS.map((m) => {
    const now = math.total(m.id, a, b);
    const before = math.total(m.id, a - span, b - span);
    return { ...m, now, change: before ? (now - before) / before : 0 };
  });
  const indexAt = (clientX: number) => {
    const r = boxRef.current!.getBoundingClientRect();
    return Math.max(0, Math.min(span - 1, Math.round(((clientX - r.left - padL) / iw) * (span - 1))));
  };
  const readDay = (i: number) => `${dayOf(a + i)}: ${fmtMetric(metric, values[i])} ${METRICS.find((m) => m.id === metric)?.label.toLowerCase()}${compare ? `, previous period ${fmtMetric(metric, prev[i])}` : ""}.`;

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const cur = inspect ?? span - 1;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const d = e.key === "ArrowLeft" ? -1 : 1;
      const next = Math.max(0, Math.min(span - 1, cur + d));
      if (e.shiftKey) {
        const anchor = sel ? (sel[0] === cur ? sel[1] : sel[0]) : cur;
        const s: [number, number] = [Math.min(anchor, next), Math.max(anchor, next)];
        setSel(s);
        setSaid(`Selected ${dayOf(a + s[0])} to ${dayOf(a + s[1])}, ${s[1] - s[0] + 1} days. Enter zooms in.`);
      } else {
        setSel(null);
        setSaid(readDay(next));
      }
      setInspect(next);
    } else if (e.key === "Home" || e.key === "End") {
      const next = e.key === "Home" ? 0 : span - 1;
      setInspect(next);
      setSel(null);
      setSaid(readDay(next));
    } else if (e.key === "Enter" && sel && sel[1] > sel[0]) {
      setZoom([a + sel[0], a + sel[1]]);
      setSaid(`Zoomed to ${dayOf(a + sel[0])} – ${dayOf(a + sel[1])}.`);
    } else if (e.key === "Escape" && (sel || inspect !== null)) {
      setSel(null);
      setInspect(null);
    } else if (e.key === "Escape" && zoomed) {
      setZoom(null);
      setSaid("Zoom reset.");
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const i = indexAt(e.clientX);
    drag.current = { from: i, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    setSel(null);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const i = indexAt(e.clientX);
    setInspect(i);
    const d = drag.current;
    if (d && d.id === e.pointerId && i !== d.from) setSel([Math.min(d.from, i), Math.max(d.from, i)]);
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    const i = indexAt(e.clientX);
    if (Math.abs(i - d.from) >= 1) {
      const s: [number, number] = [Math.min(d.from, i), Math.max(d.from, i)];
      setZoom([a + s[0], a + s[1]]);
      setSel(null);
      setSaid(`Zoomed to ${dayOf(a + s[0])} – ${dayOf(a + s[1])}.`);
    }
  };

  const metricLabel = METRICS.find((m) => m.id === metric)?.label ?? metric;
  const ins = inspect !== null && inspect < span ? inspect : null;
  return (
    <section aria-label="Key figures" className="overflow-hidden rounded-2xl border bg-card">
      <div
        id={`${uid}-kpis`}
        ref={tabsRef}
        role="tablist"
        aria-label="Metric"
        className="grid grid-cols-2 border-b @[640px]:grid-cols-4"
        onKeyDown={(e) => {
          const i = METRICS.findIndex((m) => m.id === metric);
          const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          const to = e.key === "Home" ? 0 : e.key === "End" ? METRICS.length - 1 : d ? (i + d + METRICS.length) % METRICS.length : -1;
          if (to < 0) return;
          e.preventDefault();
          setMetric(METRICS[to].id);
          tabsRef.current?.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus();
        }}
      >
        {totals.map((t) => {
          const on = t.id === metric;
          const up = t.change >= 0;
          const good = up === (t.good === "up");
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${uid}-tab-${t.id}`}
              aria-selected={on}
              aria-controls={`${uid}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setMetric(t.id)}
              className={cn("flex min-w-0 flex-col items-start gap-0.5 border-r px-4 py-3 text-left transition-colors duration-(--su-dur-fast) last:border-r-0 @max-[639px]:[&:nth-child(2)]:border-r-0 @max-[639px]:[&:nth-child(-n+2)]:border-b", on ? "bg-muted/70" : "hover:bg-muted/40", focusRing, "focus-visible:-outline-offset-2")}
            >
              <span className="text-[12.5px] text-muted-foreground">{t.label}</span>
              <span className="text-[22px] leading-7 font-semibold tracking-tight tabular-nums">{fmtMetric(t.id, t.now, true)}</span>
              <span className={cn("inline-flex items-center gap-0.5 text-[12px] tabular-nums", good ? STATE_TEXT.finished : STATE_TEXT.failed)}>
                <span aria-hidden="true">{up ? "↑" : "↓"}</span>
                {up ? "+" : "−"}
                {Math.abs(t.change * 100).toFixed(1)}%<span className="sr-only"> against the period before</span>
              </span>
            </button>
          );
        })}
      </div>
      <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${metric}`} className="px-3 pt-3 pb-2 sm:px-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12.5px] text-muted-foreground">
            {metricLabel} per day, {rangeLabel}
          </p>
          <div className="flex items-center gap-3">
            {zoomed && (
              <button
                type="button"
                onClick={() => {
                  // This button goes away with the zoom: keep focus on the chart.
                  setZoom(null);
                  boxRef.current?.focus();
                }}
                className={cn("h-7 rounded-md px-2 text-[12.5px] font-medium hover:bg-muted", focusRing)}
              >
                Reset zoom
              </button>
            )}
            <Switch checked={compare} onCheckedChange={setCompare} label={<span className="text-[12.5px]">Previous period</span>} />
          </div>
        </div>
        <div
          ref={boxRef}
          tabIndex={0}
          role="img"
          aria-label={`${metricLabel} per day, ${rangeLabel}: ${fmtMetric(metric, math.total(metric, a, b))} in total.`}
          aria-describedby={`${uid}-chart-keys`}
          onKeyDown={onKey}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => (drag.current = null)}
          onPointerLeave={() => !drag.current && setInspect(null)}
          className="relative h-[220px] cursor-crosshair touch-pan-y rounded-md outline-none select-none focus-visible:ring-2 focus-visible:ring-ring @max-[520px]:h-[180px]"
        >
          {w > 0 && (
            <svg width={w} height={H} className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${w} ${H}`} preserveAspectRatio="none" aria-hidden="true">
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke="currentColor" className="text-border" strokeDasharray={t ? "3 4" : undefined} />
                  <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                    {metric === "conversion" ? fmtMetric(metric, t) : compact.format(t)}
                  </text>
                </g>
              ))}
              {labels.map((i) => (
                <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === span - 1 ? "end" : "middle"} className="fill-muted-foreground text-[11px]">
                  {dayOf(a + i)}
                </text>
              ))}
              {sel && <rect x={x(sel[0])} y={padT} width={Math.max(1, x(sel[1]) - x(sel[0]))} height={H - padT - padB} className="fill-[color-mix(in_srgb,var(--chart-1)_14%,transparent)]" />}
              <path d={area} className="fill-[color-mix(in_srgb,var(--chart-1)_12%,transparent)] transition-opacity duration-(--su-dur)" />
              {prevLine && <path d={prevLine} fill="none" stroke="var(--chart-2)" strokeWidth="1.5" strokeDasharray="4 4" />}
              <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth="2" />
              {ins !== null && (
                <g>
                  <line x1={x(ins)} x2={x(ins)} y1={padT} y2={H - padB} stroke="currentColor" className="text-foreground/30" />
                  <circle cx={x(ins)} cy={y(values[ins])} r="4" fill="var(--card)" stroke="var(--chart-1)" strokeWidth="2" />
                </g>
              )}
            </svg>
          )}
          {ins !== null && w > 0 && (
            <div aria-hidden="true" className="pointer-events-none absolute top-1 rounded-lg border bg-popover px-2.5 py-1.5 text-[12px] whitespace-nowrap text-popover-foreground shadow-md" style={{ left: Math.min(Math.max(x(ins) - 70, 0), w - 150) }}>
              <span className="block font-medium">{dayOf(a + ins)}</span>
              <span className="block tabular-nums">
                {fmtMetric(metric, values[ins])} {metricLabel.toLowerCase()}
              </span>
              {compare && <span className="block text-muted-foreground tabular-nums">Before: {fmtMetric(metric, prev[ins])}</span>}
            </div>
          )}
        </div>
        <p id={`${uid}-chart-keys`} className="mt-1 text-[11.5px] text-muted-foreground">
          Pick a stretch of days with the pointer, or Shift + arrows and Enter, to see it up close. Arrows read one day; Escape clears.
        </p>
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
      </div>
    </section>
  );
}

/* ── Breakdown cards ── */

function Breakdown({ dim, label, metric, rows, filters, onToggle, onMore }: { dim: SiteDimension; label: string; metric: SiteMetric; rows: RowValue[]; filters: Filter[]; onToggle: (d: SiteDimension, v: string) => void; onMore: () => void }) {
  const [sort, setSort] = useState<"top" | "rising">("top");
  const kept = filters.filter((f) => f.dim === dim).map((f) => f.value);
  const list = [...rows].sort((p, q) => (sort === "top" ? q.value - p.value : q.convert - p.convert)).slice(0, 6);
  const max = Math.max(...list.map((r) => r.value), 1e-9);
  const metricLabel = METRICS.find((m) => m.id === metric)?.label ?? metric;
  return (
    <section aria-label={label} className="flex min-w-0 flex-col rounded-2xl border bg-card">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <h2 className="text-[13.5px] font-semibold">{label}</h2>
        <SegmentedControl
          aria-label={`${label} order`}
          size="sm"
          value={sort}
          onValueChange={(v) => setSort(v as "top" | "rising")}
          options={[
            { value: "top", label: "Most" },
            { value: "rising", label: "Best converting" },
          ]}
        />
      </div>
      <div className="flex justify-between px-4 pt-2 text-[11.5px] text-muted-foreground">
        <span>{DIMS.find((d) => d.id === dim)?.column}</span>
        <span>{metricLabel}</span>
      </div>
      <ul className="flex flex-col gap-0.5 p-2">
        {list.map((r) => {
          const on = kept.includes(r.name);
          const dim0 = kept.length > 0 && !on;
          return (
            <li key={r.name}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${r.name}: ${fmtMetric(metric, r.value)} ${metricLabel.toLowerCase()}. ${on ? "Filtered on" : "Filter on"} this ${DIMS.find((d) => d.id === dim)?.noun.toLowerCase()}.`}
                onClick={() => onToggle(dim, r.name)}
                className={cn("relative flex w-full items-center gap-2 overflow-hidden rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-muted/60", on && "ring-1 ring-foreground/25", dim0 && "opacity-55", focusRing)}
              >
                <span aria-hidden="true" className="absolute inset-y-0.5 left-0.5 rounded-md bg-[color-mix(in_srgb,var(--chart-1)_12%,transparent)] transition-[width] duration-(--su-dur-slow) motion-reduce:transition-none" style={{ width: `calc(${((r.value / max) * 100).toFixed(2)}% - 4px)` }} />
                {r.code && <span className="relative w-6 flex-none font-mono text-[11px] text-muted-foreground">{r.code}</span>}
                <span className="relative min-w-0 flex-1 truncate">{r.name}</span>
                <span className="relative tabular-nums">{fmtMetric(metric, r.value, true)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto border-t px-4 py-2">
        <button type="button" onClick={onMore} className={cn("rounded-md text-[12.5px] font-medium text-muted-foreground hover:text-foreground", focusRing)}>
          All {label.toLowerCase()} ({rows.length})
        </button>
      </div>
    </section>
  );
}

/* ── A dimension as a table ── */

function DimTable({ dim, rows, filters, onToggle }: { dim: SiteDimension; rows: RowValue[]; filters: Filter[]; onToggle: (d: SiteDimension, v: string) => void }) {
  type Col = "name" | "people" | "sessions" | "orders" | "conversion";
  const [sort, setSort] = useState<{ col: Col; dir: 1 | -1 }>({ col: "people", dir: -1 });
  const [q, setQ] = useState("");
  const d = DIMS.find((x) => x.id === dim)!;
  const kept = filters.filter((f) => f.dim === dim).map((f) => f.value);
  const val = (r: RowValue, c: Col) => (c === "name" ? r.name : c === "conversion" ? r.orders / (r.sessions || 1) : r[c]);
  const list = rows
    .filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((p, s) => {
      const va = val(p, sort.col);
      const vb = val(s, sort.col);
      return (typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
    });
  const cols: { id: Col; label: string; hide?: string }[] = [
    { id: "name", label: d.column },
    { id: "people", label: "People" },
    { id: "sessions", label: "Sessions", hide: "@max-[560px]:hidden" },
    { id: "orders", label: "Orders", hide: "@max-[420px]:hidden" },
    { id: "conversion", label: "Conversion" },
  ];
  return (
    <section aria-label={d.label} className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="text-[14px] font-semibold">All {d.label.toLowerCase()}</h2>
        <label className="relative">
          <span className="sr-only">Search {d.label.toLowerCase()}</span>
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground [&_svg]:size-3.5">
            {glyph("M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM13.5 13.5 10.6 10.6")}
          </span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${d.label.toLowerCase()}`} className={cn("h-8 w-[200px] rounded-lg border bg-background pr-2 pl-8 text-[13px] placeholder:text-muted-foreground", focusRing)} />
        </label>
      </div>
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b text-left text-[12px] text-muted-foreground">
            {cols.map((c) => {
              const on = sort.col === c.id;
              return (
                <th key={c.id} scope="col" aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={cn("px-2 py-1.5 font-normal first:pl-4 last:pr-4", c.id !== "name" && "text-right", c.hide)}>
                  <button
                    type="button"
                    onClick={() => setSort({ col: c.id, dir: on ? (sort.dir === 1 ? -1 : 1) : c.id === "name" ? 1 : -1 })}
                    className={cn("inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground", on && "text-foreground", focusRing)}
                  >
                    {c.label}
                    <span aria-hidden="true" className={cn("text-[10px]", !on && "opacity-0")}>
                      {sort.dir === 1 ? "▲" : "▼"}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {list.map((r) => {
            const on = kept.includes(r.name);
            return (
              <tr key={r.name} className={cn("border-b last:border-b-0", on && "bg-muted/60")}>
                <th scope="row" className="py-1 pr-2 pl-2 text-left font-normal">
                  <button type="button" aria-pressed={on} onClick={() => onToggle(dim, r.name)} className={cn("flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-muted", focusRing)}>
                    {r.code && <span className="w-6 flex-none font-mono text-[11px] text-muted-foreground">{r.code}</span>}
                    <span className="truncate">{r.name}</span>
                    {on && <span className="ml-auto flex-none text-[11px] text-muted-foreground">Filtered</span>}
                  </button>
                </th>
                <td className="px-2 py-1 text-right tabular-nums">{int.format(Math.round(r.people))}</td>
                <td className="px-2 py-1 text-right tabular-nums @max-[560px]:hidden">{int.format(Math.round(r.sessions))}</td>
                <td className="px-2 py-1 text-right tabular-nums @max-[420px]:hidden">{int.format(Math.round(r.orders))}</td>
                <td className="py-1 pr-4 pl-2 text-right tabular-nums">{((r.orders / (r.sessions || 1)) * 100).toFixed(2)}%</td>
              </tr>
            );
          })}
          {list.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                Nothing matches “{q}”.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

/* ── Live visitors in the sidebar footer ── */

function LiveNow({ seed, base }: { seed: number; base: number }) {
  const [bars, setBars] = useState<number[]>(() => {
    const rand = seeded(seed);
    return Array.from({ length: 30 }, () => Math.round(base * (0.7 + rand() * 0.6)));
  });
  const ref = useRef<HTMLDivElement>(null);
  const rand = useRef(seeded(seed + 1));
  const tick = useCallback(() => setBars((list) => [...list.slice(1), Math.max(1, Math.round(list[list.length - 1] * (0.85 + rand.current() * 0.3)))]), []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = false;
    let id = 0;
    const sync = () => {
      window.clearInterval(id);
      if (seen && !document.hidden) id = window.setInterval(tick, 4000);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(id);
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [tick]);
  const max = Math.max(...bars, 1);
  const now = bars[bars.length - 1];
  return (
    <div ref={ref} className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-2.5">
      <div className="flex items-center justify-between text-[12.5px]">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
          On the site now
        </span>
        <span className="font-semibold tabular-nums">{now}</span>
      </div>
      <div aria-hidden="true" className="flex h-7 items-end gap-[2px]">
        {bars.map((v, i) => (
          <span key={i} className={cn("flex-1 rounded-[1px]", i === bars.length - 1 ? "bg-[color:var(--chart-1)]" : "bg-[color-mix(in_srgb,var(--foreground)_22%,transparent)]")} style={{ height: `${Math.max(8, (v / max) * 100).toFixed(1)}%` }} />
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">Last two minutes, newest on the right</p>
    </div>
  );
}

export default SiteAnalyticsTemplate;
