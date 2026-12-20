"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { SavedViews, type SavedView } from "@/components/ui/some-uiux/saved-views/saved-views";

export const title = "Saved Views";

type Status = "all" | "open" | "review" | "shipped";
interface Filters {
  status: Status;
  sort: "newest" | "total";
}
const ORDERS = [
  { id: "#4821", who: "Harbor Coffee Co.", status: "review", total: 1240 },
  { id: "#4820", who: "Lindqvist Bikes", status: "open", total: 318 },
  { id: "#4818", who: "Okafor Studio", status: "shipped", total: 2290 },
  { id: "#4815", who: "Petrov & Daughters", status: "review", total: 96 },
  { id: "#4811", who: "Camden Field Kitchen", status: "open", total: 5410 },
  { id: "#4807", who: "Yuki Ceramics", status: "shipped", total: 742 },
] as const;
const VIEWS: SavedView<Filters>[] = [
  { id: "all", name: "All orders", isDefault: true, data: { status: "all", sort: "newest" } },
  { id: "review", name: "Needs review", data: { status: "review", sort: "newest" } },
  { id: "big", name: "Biggest first", isLocked: true, data: { status: "all", sort: "total" } },
];

export default function SavedViewsExample() {
  const [views, setViews] = useState(VIEWS);
  const [activeId, setActiveId] = useState("all");
  const [filters, setFilters] = useState<Filters>(VIEWS[0]!.data!);
  const rows = useMemo(() => {
    const list = ORDERS.filter((o) => filters.status === "all" || o.status === filters.status);
    return filters.sort === "total" ? [...list].sort((a, b) => b.total - a.total) : list;
  }, [filters]);
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-3 p-4 sm:p-5">
      <SavedViews
        aria-label="Order views"
        views={views}
        onViewsChange={setViews}
        activeId={activeId}
        onActiveChange={(id) => {
          setActiveId(id);
          const v = views.find((x) => x.id === id);
          if (v?.data) setFilters(v.data);
        }}
        currentData={filters}
        onReset={(v) => v.data && setFilters(v.data)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl aria-label="Status" size="sm" value={filters.status} onValueChange={(s) => setFilters((f) => ({ ...f, status: s as Status }))} options={[{ value: "all", label: "All" }, { value: "open", label: "Open" }, { value: "review", label: "Review" }, { value: "shipped", label: "Shipped" }]} />
        <Select aria-label="Sort" size="sm" className="w-auto" value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as Filters["sort"] }))} options={[{ value: "newest", label: "Newest first" }, { value: "total", label: "Biggest first" }]} />
      </div>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card text-[13px]">
        {rows.length === 0 && <li className="px-3 py-6 text-center text-muted-foreground">No orders match.</li>}
        {rows.map((o) => (
          <li key={o.id} className="flex min-w-0 items-center gap-3 px-3 py-2">
            <span className="w-12 flex-none font-mono text-[12px] text-muted-foreground">{o.id}</span>
            <span className="min-w-0 flex-1 truncate">{o.who}</span>
            <span className="hidden w-16 flex-none text-[12px] text-muted-foreground capitalize sm:block">{o.status}</span>
            <span className="w-16 flex-none text-right tabular-nums">${o.total.toLocaleString("en-US")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
