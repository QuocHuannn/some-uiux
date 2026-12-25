"use client";

import { useState } from "react";
import { Pagination } from "@/components/ui/some-uiux/pagination";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Orders that add up";
export const flush = true;

const WHAT = ["Coffee beans, 1 kg", "Paper filters", "Two stoneware cups", "Decaf, 500 g", "Hand grinder"];
const PENCE = [2150, 480, 3600, 1275, 5900];
// 43 orders, one every six days, newest first. Counted in UTC so the dates match wherever this is read.
const ORDERS = Array.from({ length: 43 }, (_, i) => ({
  id: 3118 - i,
  day: new Date(Date.UTC(2026, 11, 18 - i * 6)),
  what: WHAT[(i * 3) % 5]!,
  pence: PENCE[(i * 3) % 5]!,
  state: i < 2 ? "On its way" : i % 7 === 4 ? "Returned" : "Delivered",
}));
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const pounds = (pence: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);
const sum = (list: typeof ORDERS) => pounds(list.reduce((n, o) => n + o.pence, 0));

export default function OrdersThatAddUpExample() {
  const [state, setState] = useState("All");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const found = ORDERS.filter((o) => state === "All" || o.state === state);
  const shown = found.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="mx-auto w-full max-w-2xl p-3 sm:py-8">
      <SegmentedControl
        aria-label="Which orders"
        size="sm"
        value={state}
        onValueChange={(next) => {
          // A shorter list may not have this page: start it from the top.
          setState(next);
          setPage(1);
        }}
        options={["All", "On its way", "Delivered", "Returned"].map((s) => ({ value: s, label: s }))}
      />
      {/* A full page's height is held while there is more than one, so the last page does not move the buttons under the pointer. */}
      <ul className="mt-3 divide-y border-y text-[13.5px]" style={{ minHeight: found.length > pageSize ? `${pageSize * 56 + 2}px` : undefined }}>
        {shown.map((o) => (
          <li key={o.id} className="flex h-14 items-center justify-between gap-4">
            <span className="min-w-0">
              <span className="block truncate font-medium">{o.what}</span>
              <span className="block truncate text-[12.5px] text-muted-foreground tabular-nums">
                {date.format(o.day)}, no. {o.id}
              </span>
            </span>
            <span className="text-right">
              <span className="block tabular-nums">{pounds(o.pence)}</span>
              <span className="block text-[12.5px] text-muted-foreground">{o.state}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap justify-between gap-x-4 py-3 text-[13px] text-muted-foreground tabular-nums">
        <span>This page {sum(shown)}</span>
        <span>
          All {found.length} orders <span className="font-medium text-foreground">{sum(found)}</span>
        </span>
      </p>
      <Pagination aria-label="Orders" page={page} onPageChange={setPage} total={found.length} pageSize={pageSize} pageSizeOptions={[5, 10, 20]} onPageSizeChange={setPageSize} noun="orders" size="sm" />
    </div>
  );
}
