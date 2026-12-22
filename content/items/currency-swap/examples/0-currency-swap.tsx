"use client";

import { useState } from "react";
import { CurrencySwap, type SwapCurrency } from "@/components/ui/some-uiux/currency-swap/currency-swap";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Currency Swap";

/** What one euro buys. Made up for the demo. */
const PER_EURO: Record<string, number> = { EUR: 1, USD: 1.0842, GBP: 0.8371, JPY: 163.24, SEK: 11.318 };
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)));
  });

export default function CurrencySwapExample() {
  const [wallet, setWallet] = useState<SwapCurrency[]>([
    { code: "EUR", balance: 1840.5 },
    { code: "SEK", balance: 3200 },
    { code: "GBP", balance: 96.2 },
    { code: "USD", balance: 0 },
    { code: "JPY", balance: 24500 },
  ]);
  const [offline, setOffline] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[380px] py-4">
      <CurrencySwap
        currencies={wallet}
        defaultAmount={250}
        getQuote={async (from, to, signal) => {
          await wait(500, signal);
          if (offline) throw new Error("offline");
          // The market moves a little between two quotes.
          const drift = 1 + Math.sin(Date.now() / 7000) * 0.0012;
          return { rate: (PER_EURO[to]! / PER_EURO[from]!) * drift, fee: 0.004, validFor: 20 };
        }}
        onSwap={async ({ from, to, pay, get }) => {
          await wait(1100);
          if (offline) throw new Error("The bank did not answer. Nothing was taken.");
          setWallet((all) => all.map((c) => (c.code === from ? { ...c, balance: c.balance! - pay } : c.code === to ? { ...c, balance: c.balance! + get } : c)));
        }}
      />
      <ExamplePanel>
        <div>
          <Button size="sm" variant="secondary" aria-pressed={offline} className={offline ? PRESSED : UNPRESSED} onClick={() => setOffline(!offline)}>
            Bank is offline
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
