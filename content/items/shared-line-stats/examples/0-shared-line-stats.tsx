"use client";

import { SharedLineStats } from "@/components/ui/some-uiux/shared-line-stats/shared-line-stats";

export const title = "Shared Line Stats";
export const flush = true;

const DAYS = ["Mon 4 Jan", "Tue 5 Jan", "Wed 6 Jan", "Thu 7 Jan", "Fri 8 Jan", "Sat 9 Jan", "Sun 10 Jan", "Mon 11 Jan", "Tue 12 Jan", "Wed 13 Jan", "Thu 14 Jan", "Fri 15 Jan", "Sat 16 Jan", "Sun 17 Jan"];
const orders = [31, 34, 29, 38, 52, 66, 58, 36, 41, 39, 47, 61, 78, 71];
const basket = [24.1, 23.6, 24.9, 25.2, 27.8, 31.4, 30.2, 25.1, 26, 25.4, 26.7, 29.9, 33.5, 32.1];
const returns = [4, 6, 5, 7, 5, 3, 4, 8, 6, 5, 4, 3, 2, 3];
const sum = (all: number[]) => all.reduce((a, b) => a + b, 0);

export default function SharedLineStatsExample() {
  return (
    <div className="mx-auto w-full max-w-lg px-3 py-8">
      <SharedLineStats
        title="Shop"
        period="Last 14 days"
        points={DAYS}
        stats={[
          { id: "orders", label: "Orders", values: orders, value: sum(orders), change: 0.184 },
          { id: "basket", label: "Basket", values: basket, value: 28.42, change: 0.061, format: { style: "currency", currency: "EUR", minimumFractionDigits: 2 }, color: "var(--chart-3)" },
          { id: "returns", label: "Returns", values: returns, value: sum(returns), change: -0.12, good: "down", color: "var(--chart-5)" },
        ]}
      />
    </div>
  );
}
