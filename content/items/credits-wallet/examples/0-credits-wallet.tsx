"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { CreditsWallet, type AutoRecharge, type CreditGrant, type CreditPack, type LedgerEntry, type LedgerKind } from "@/components/ui/some-uiux/credits-wallet/credits-wallet";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Credits wallet";

const PACKS: CreditPack[] = [
  { id: "p25", price: 2500, credits: 2500 },
  { id: "p100", price: 10000, credits: 10000, bonus: 500, popular: true },
  { id: "p500", price: 50000, credits: 50000, bonus: 5000 },
];

const GRANTS: CreditGrant[] = [
  // Usage spends grants first, soonest expiry first: the Dec 9 usage took 1,810 of the referral grant, the Dec 11 usage
  // took 1,150 of the trial credit. Everything before Dec 7 came out of purchased credits.
  { id: "g1", label: "Team trial credit", amount: 2000, remaining: 850, expiresAt: "2026-12-21T00:00:00Z" },
  { id: "g2", label: "Referral: Northbeam Labs joined", amount: 2000, remaining: 190, expiresAt: "2027-03-01T00:00:00Z" },
];

/** November's balance: 3,200 purchased credits and 580 left on a beta grant that lapses on Dec 1. */
const OPENING = 3780;
const HISTORY: [string, LedgerKind, string, number][] = [
  ["2026-12-01T00:00:00Z", "expiry", "Beta tester grant ended", -580],
  ["2026-12-01T09:12:00Z", "topup", "10,500 credits pack, card ending 4242", 10500],
  ["2026-12-03T23:59:00Z", "usage", "Dec 1–3 · 3.4M tokens, 4 agents", -1720],
  ["2026-12-04T14:41:00Z", "usage", "Eval run · Support replies v7, 1,200 cases", -2380],
  ["2026-12-06T23:59:00Z", "usage", "Dec 4–6 · 3.1M tokens, 4 agents", -1560],
  ["2026-12-07T10:20:00Z", "grant", "Referral: Northbeam Labs joined", 2000],
  ["2026-12-09T23:59:00Z", "usage", "Dec 7–9 · 3.6M tokens, 5 agents", -1810],
  ["2026-12-10T16:05:00Z", "refund", "Failed run refunded · Repo migration", 240],
  ["2026-12-10T18:00:00Z", "grant", "Team trial credit", 2000],
  ["2026-12-11T23:59:00Z", "usage", "Dec 10–11 · 2.3M tokens, 5 agents", -1150],
];

function build(): LedgerEntry[] {
  let balance = OPENING;
  return HISTORY.map(([at, kind, description, amount], i) => {
    balance += amount;
    return { id: `e${i}`, at, kind, description, amount, balance };
  }).reverse();
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function CreditsWalletExample() {
  const [ledger, setLedger] = useState<LedgerEntry[]>(build);
  const [auto, setAuto] = useState<AutoRecharge>({ enabled: false, threshold: 2000, packId: "p100" });
  const [result, setResult] = useState<"ok" | "error">("ok");
  const [level, setLevel] = useState<"healthy" | "low" | "empty">("healthy");
  const balance = ledger[0]?.balance ?? 0;

  // Entries added after the first render get times after the history, minute by minute.
  const add = (kind: LedgerKind, description: string, amount: number) =>
    setLedger((l) => {
      const b = l[0]?.balance ?? 0;
      const n = l.length - HISTORY.length;
      const at = new Date(Date.parse("2026-12-12T09:00:00Z") + n * 60_000).toISOString();
      return [{ id: `n${l.length}`, at, kind, description, amount, balance: b + amount }, ...l];
    });

  const toLevel = (next: "healthy" | "low" | "empty") => {
    setLevel(next);
    const base = build();
    setLedger(base);
    if (next === "healthy") return;
    const target = next === "low" ? 1240 : 0;
    add("usage", next === "low" ? "Batch run · Contract review, 16M tokens" : "Batch run · Full repo index, 19M tokens", target - base[0]!.balance);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-5xl px-1 py-6 sm:px-0">
        <CreditsWallet
          workspace={{ name: "Fieldnote AI · Support team", mark: "FN" }}
          balance={balance}
          dailyBurn={560}
          grants={level === "healthy" ? GRANTS : []}
          ledger={ledger}
          packs={PACKS}
          autoRecharge={auto}
          today="2026-12-12T00:00:00Z"
          custom={{ min: 1000, max: 500000 }}
          paymentMethod="the card ending 4242"
          onTopUp={async (t) => {
            await wait(900);
            if (result === "error") return { ok: false, error: "Your bank declined the card ending 4242. Nothing was charged." };
            const credits = t.kind === "pack" ? t.pack.credits + (t.pack.bonus ?? 0) : t.credits;
            add("topup", `${credits.toLocaleString("en-US")} credits ${t.kind === "pack" ? "pack" : "top-up"}, card ending 4242`, credits);
            return { ok: true };
          }}
          onAutoRechargeChange={async (next) => {
            await wait(600);
            if (result === "error") return { ok: false, error: "Couldn't save. Your settings are unchanged." };
            setAuto(next);
            return { ok: true };
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Result">
            <SegmentedControl
              size="sm"
              aria-label="Payment and save result"
              value={result}
              onValueChange={(v) => setResult(v as "ok" | "error")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Balance">
            <SegmentedControl
              size="sm"
              aria-label="Balance"
              value={level}
              onValueChange={(v) => toLevel(v as "healthy" | "low" | "empty")}
              options={[
                { value: "healthy", label: "Healthy" },
                { value: "low", label: "Low" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
