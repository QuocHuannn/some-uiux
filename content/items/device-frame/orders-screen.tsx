import type { ReactNode } from "react";

/** The demo screen shared by the device examples: an orders table on a soft accent backdrop, and a small notch. */
const ROWS: [string, string, string, string][] = [
  ["#4821", "Wool scarf, grey", "EUR 39.00", "Refund"],
  ["#4817", "Desk lamp", "EUR 64.50", "Shipped"],
  ["#4815", "Ceramic mug, set of 2", "EUR 24.00", "Refund"],
  ["#4809", "Notebook set", "EUR 18.00", "Delivered"],
  ["#4806", "Wool socks", "EUR 12.50", "Delivered"],
  ["#4802", "Linen shirt", "EUR 52.00", "Delivered"],
  ["#4798", "Travel kettle", "EUR 41.00", "Shipped"],
  ["#4791", "Desk organiser", "EUR 29.90", "Delivered"],
  ["#4786", "Reading light", "EUR 33.00", "Delivered"],
  ["#4780", "Canvas tote", "EUR 16.00", "Delivered"],
];

export function OrdersScreen({ inset = "inset-x-[10%] top-[16%] bottom-[9%]", priceCol = true, rowPy = 10 }: { inset?: string; priceCol?: boolean; rowPy?: number }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-muted"
    >
      <div className={`absolute flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-[0_12px_32px_-16px_rgb(0_0_0/.35)] ${inset}`}>
        <div className="flex flex-none items-center gap-2 border-b border-border px-4 py-2.5">
          <span className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
          </span>
          <span className="ml-2 text-[13px] font-medium">Orders</span>
          <span className="ml-auto text-[12px] text-muted-foreground">2 refunds waiting</span>
        </div>
        <div className="min-h-0 flex-1 divide-y divide-border overflow-hidden">
          {ROWS.map(([id, name, price, status]) => (
            <div key={id} className="flex items-center gap-3 px-4 text-[12.5px]" style={{ paddingBlock: rowPy }}>
              <span className="w-12 flex-none tabular-nums text-muted-foreground">{id}</span>
              <span className="min-w-0 flex-1 truncate">{name}</span>
              {priceCol && <span className="tabular-nums text-muted-foreground">{price}</span>}
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${status === "Refund" ? "bg-amber-500/12 text-amber-700 dark:text-amber-300" : "bg-foreground/[.06] text-muted-foreground"}`}>{status}</span>
            </div>
          ))}
        </div>
        {priceCol && (
          <div className="flex flex-none items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[12px] text-muted-foreground">
            <span>10 of 128 orders</span>
            <span>Refunded this week EUR 412.00</span>
          </div>
        )}
        {!priceCol && <div className="flex-none border-t border-border bg-muted/40 px-4 py-2 text-[12px] text-muted-foreground">10 of 128 orders</div>}
      </div>
    </div>
  );
}

const Bars = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="text-[#2dd4bf]">
    <path d="M3 4.5h10M3 8h8M3 11.5h9.5" />
  </svg>
);

/** A notch with curved shoulders (laptop), or a floating island (phone). */
export function MiniNotch({ shape, children }: { shape: "notch" | "island"; children?: ReactNode }) {
  if (shape === "island")
    return (
      <div className="mt-2 flex h-9 w-[124px] items-center justify-between rounded-full bg-black px-4 text-[13px] text-white">
        <Bars />
        <span className="tabular-nums">0:42</span>
      </div>
    );
  return (
    <div className="flex w-[294px] flex-col rounded-b-[22px] bg-black pl-3.5 pr-[11.75px] pb-3 pt-px text-white">
      <div className="flex h-8 items-center justify-between text-[13px]">
        <span className="flex items-center font-medium">
          <svg viewBox="0 0 12 10" width="12" height="10" fill="none" stroke="#2dd4bf" strokeWidth="1.4" aria-hidden="true" className="mr-[8.75px]">
            <path d="M3.5 .7H.9v8.6h2.6M8.5 .7h2.6v8.6H8.5" />
            <circle cx="6" cy="5" r=".9" fill="#2dd4bf" stroke="none" />
          </svg>
          Checking policy
        </span>
        <span className="tabular-nums text-white/70">0:44</span>
      </div>
      <div className="mt-[2px] flex justify-between pr-[22.75px] pl-[21.75px] text-[12.5px] text-white/55">
        <span>Step 2 of 3</span>
        <span>Checking policy</span>
      </div>
      <div className="mt-[5px] flex h-3 gap-[3px] pr-[25.25px] pl-[21px]">
        {Array.from({ length: 45 }, (_, i) => (
          <span key={i} className={`flex-1 rounded-[0.5px] ${i < 30 ? "bg-[#2dd4bf]" : "bg-white/20"}`} />
        ))}
      </div>
      {children}
    </div>
  );
}

export const MENU = {
  left: (
    <>
      <span className="font-semibold">Orders</span>
      <span className="text-muted-foreground">File</span>
      <span className="text-muted-foreground">Edit</span>
      <span className="text-muted-foreground">View</span>
    </>
  ),
  right: <span>Tue 9:41</span>,
};
