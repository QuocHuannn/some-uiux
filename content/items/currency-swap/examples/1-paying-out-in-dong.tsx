"use client";

import { CurrencySwap } from "@/components/ui/some-uiux/currency-swap/currency-swap";

export const title = "Paying out in đồng";

const RATE: Record<string, number> = { "USD>VND": 26180, "VND>USD": 1 / 26240 };

export default function PayingOutExample() {
  return (
    <div className="mx-auto w-full max-w-[380px] py-4">
      <CurrencySwap
        title="Pay out to your bank"
        currencies={[{ code: "USD", balance: 4310.75 }, { code: "VND" }]}
        defaultAmount={1200}
        getQuote={async (from, to) => {
          await new Promise((r) => setTimeout(r, 400));
          return { rate: RATE[`${from}>${to}`]! };
        }}
        onSwap={() => new Promise((r) => setTimeout(r, 900))}
      />
    </div>
  );
}
