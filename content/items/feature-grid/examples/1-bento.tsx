"use client";

import { FeatureGrid, type Feature } from "@/components/ui/some-uiux/blocks/marketing/feature-grid";

export const title = "Bento";
export const flush = true;

const QUEUE: [string, string, "ok" | "warn" | "bad", string, string][] = [
  ["Canvasly", "Annual seat", "ok", "Matched", "$144.00"],
  ["Metrocab", "Airport ride", "warn", "Receipt missing", "$38.20"],
  ["Deli Co", "Team lunch", "bad", "Over policy", "$86.50"],
  ["Cloud", "October usage", "ok", "Matched", "$1,204.19"],
  ["Skyway", "SFO to JFK", "ok", "Matched", "$412.80"],
  ["Rideshare", "Client dinner ride", "warn", "Receipt missing", "$24.10"],
  ["Harbor Inn", "Lisbon, 2 nights", "ok", "Matched", "$388.00"],
  ["Pagebook", "Team plan", "ok", "Matched", "$96.00"],
  ["Meet", "Pro, 12 seats", "ok", "Matched", "$199.80"],
  ["Marriott", "Berlin, 1 night", "bad", "Over policy", "$212.00"],
  ["Staples", "Printer paper", "warn", "Receipt missing", "$31.40"],
];
const DOT = { ok: "bg-emerald-500", warn: "bg-amber-500", bad: "bg-red-500" };

const CLOSE: [string, number][] = [["Mar", 9.5], ["Apr", 8.5], ["May", 8], ["Jun", 6.5], ["Jul", 5.5], ["Aug", 4.5], ["Sep", 4], ["Oct", 3]];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 flex-none text-emerald-600 dark:text-emerald-400">
    <path d="M3 8.5 6.5 12 13 4.5" />
  </svg>
);

const FEATURES: Feature[] = [
  {
    title: "One queue for everything",
    text: "Matched, missing and over-policy items, with the receipt beside each charge.",
    size: "lg",
    visual: (
      <div className="absolute top-4 -right-px -bottom-px left-6 overflow-hidden">
        <div className="flex size-full text-left text-[13px]">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-baseline justify-between gap-4 border-b py-3 pr-6 pl-0">
              <span className="font-semibold">Review queue</span>
              <span className="text-muted-foreground tabular-nums">October · 11 items</span>
            </div>
            <ul className="flex flex-col">
              {QUEUE.map(([who, what, tone, state, amount]) => (
                <li key={who} className="flex items-center gap-3 border-b py-3 pr-6 pl-0 last:border-b-0">
                  <span aria-hidden="true" className={`size-2 flex-none rounded-full ${DOT[tone]}`} />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-semibold">{who}</span> <span className="text-muted-foreground">{what}</span>
                  </span>
                  <span className="hidden w-32 text-muted-foreground sm:block">{state}</span>
                  <span className="w-20 text-right tabular-nums">{amount}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    ),
  },
  {
    title: "Approvals in chat",
    text: "Approve or ask from the message.",
    visual: (
      <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-center gap-3 px-4 py-3 text-[12px] leading-[18px]">
        <div className="flex gap-2.5">
          <span className="grid size-6 flex-none place-items-center rounded-md bg-foreground text-[10.5px] font-semibold text-background">N</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="truncate">
              <span className="font-semibold">Dana Ito</span> <span className="text-muted-foreground">Hotel, Lisbon ·</span> <span className="font-medium tabular-nums">€412.80</span>
            </span>
            <span className="flex gap-1">
              <span className="rounded bg-foreground px-2 leading-[22px] font-medium text-background">Approve</span>
              <span className="rounded bg-background px-2 leading-[22px] text-muted-foreground shadow-sm">Ask</span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="grid size-6 flex-none place-items-center rounded-md bg-indigo-500/15 text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300">MK</span>
          <span className="truncate">
            <span className="font-semibold">Mira K.</span> <span className="text-muted-foreground">approved · 09:14</span>
          </span>
        </div>
      </div>
    ),
  },
  {
    title: "Days to close",
    text: "Median days to close the books, by month, after switching.",
    size: "tall",
    visual: (
      <div aria-hidden="true" className="absolute inset-0 flex flex-col gap-3 px-5 pt-4 pb-4">
        <div className="flex flex-col">
          <span className="text-[22px] leading-7 font-semibold tracking-tight tabular-nums">3 days</span>
          <span className="text-[12px] text-muted-foreground">median close in October</span>
        </div>
        <ul className="flex flex-1 flex-col justify-around border-l border-foreground/20 text-[11.5px] tabular-nums">
          {CLOSE.map(([m, d], i) => {
            const last = i === CLOSE.length - 1;
            return (
              <li key={m} className="flex items-center gap-2">
                <span className={`h-1.5 rounded-r-[2px] ${last ? "bg-indigo-500 dark:bg-indigo-400" : "bg-foreground/15"}`} style={{ width: `${(d * 6.2).toFixed(1)}%` }} />
                <span className={last ? "font-semibold whitespace-nowrap text-foreground" : "whitespace-nowrap text-muted-foreground"}>
                  {m} · {d}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    ),
  },
  {
    title: "Per diems",
    text: "Daily allowances by country, prorated.",
    visual: (
      <dl aria-hidden="true" className="absolute inset-x-4 top-1.5 flex flex-col text-[12.5px]">
        {[["Portugal", "€49"], ["Germany", "€28"], ["Japan", "¥6,400"]].map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-foreground/10 py-1.5 last:border-b-0">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    ),
  },
  {
    title: "Audit trail",
    text: "Every edit, approval and export, with who and when.",
    size: "wide",
    visual: (
      <ul aria-hidden="true" className="absolute inset-x-5 top-1.5 flex flex-col text-[12.5px]">
        {[["09:14", "Dana Ito approved", "Hotel, Lisbon · €412.80"], ["09:16", "Policy check passed", "Travel · under €500"], ["02:00", "Exported to Ledgerly", "142 expenses"]].map(([t, a, b]) => (
          <li key={t} className="flex items-baseline gap-3 border-b border-foreground/10 py-1.5 last:border-b-0">
            <span className="w-10 flex-none font-mono text-[12px] text-muted-foreground tabular-nums">{t}</span>
            <span className="flex-none font-medium">{a}</span>
            <span className="min-w-0 truncate text-muted-foreground">{b}</span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: "Nightly exports",
    text: "Coded expenses go to Ledgerly, Northbook or Tallybook every night.",
    size: "wide",
    visual: (
      <ul aria-hidden="true" className="absolute inset-x-5 top-1.5 flex flex-col text-[12.5px]">
        {[["Ledgerly", "142 expenses", "02:00"], ["Northbook", "38 expenses", "02:04"], ["Tallybook", "17 expenses", "02:05"]].map(([n, c, t]) => (
          <li key={n} className="flex items-center gap-3 border-b border-foreground/10 py-1.5 last:border-b-0">
            <Check />
            <span className="flex-1 font-medium">{n}</span>
            <span className="text-muted-foreground tabular-nums">{c}</span>
            <span className="w-10 text-right font-mono text-[12px] text-muted-foreground tabular-nums">{t}</span>
          </li>
        ))}
      </ul>
    ),
  },
];

export default function FeatureGridBentoExample() {
  return <FeatureGrid variant="bento" spacing="tight" align="start" title="See the whole month at a glance" features={FEATURES} />;
}
