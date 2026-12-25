"use client";

import { useEffect, useState } from "react";
import { HouseholdBudgetTemplate } from "@/components/ui/some-uiux/blocks/templates/household-budget/household-budget";
import type { Household } from "@/components/ui/some-uiux/blocks/templates/household-budget/household-budget-data";

export const title = "A whole month, in yen";
export const flush = true;

/** Five days after payday, in a currency without cents: 23 thin slices, two of them already cut thicker. */
const OSAKA: Household = {
  name: "Haruka & Lin",
  locale: "en-US",
  currency: "JPY",
  timeZone: "Asia/Tokyo",
  people: [
    { id: "haruka", name: "Haruka" },
    { id: "lin", name: "Lin" },
  ],
  share: 5000,
  account: 413110,
  pay: { next: "2027-05-25", every: "month", amount: 486000 },
  lastPay: { day: "2027-04-23", loaf: 176000 },
  pots: [
    { id: "wedding", name: "Yui’s wedding in June", amount: 60000, goal: 90000, note: "Envelope, train, one night", enamel: 4 },
    { id: "key", name: "Key money for a bigger flat", amount: 214000, goal: 400000, note: "By next spring", enamel: 3 },
    { id: "bikes", name: "Bikes", amount: 0, note: "Empty since the new chain", enamel: 1 },
  ],
  bills: [
    { id: "b1", name: "Water", amount: 6240, due: "2027-05-10", every: "month" },
    { id: "b2", name: "Gas and electric", amount: 14870, due: "2027-05-17", every: "month" },
    { id: "b3", name: "Rent", amount: 98000, due: "2027-05-26", every: "month" },
  ],
  purchases: [
    { id: "p1", day: "2027-05-02", shop: "Tenjinbashi fishmonger", amount: 1480, paidBy: "joint" },
    { id: "p2", day: "2027-05-01", shop: "Hardware store, bike pump", amount: 2750, paidBy: "joint" },
  ],
  sizes: { "2027-05-08": 14000, "2027-05-15": 12000 },
  settled: [],
};

/** The household comes from a bank that takes its time, and the first change is refused: somebody else was faster. */
function bankInOsaka() {
  let saved = false;
  return {
    load: async () => {
      await new Promise((done) => setTimeout(done, 900));
      return OSAKA;
    },
    onSave: async () => {
      await new Promise((done) => setTimeout(done, 600));
      if (saved) return;
      saved = true;
      throw new Error("Lin changed something at the same moment, so this wasn’t saved. Try it again.");
    },
  };
}

export default function Example() {
  const [bank] = useState(bankInOsaka);
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") return <HouseholdBudgetTemplate load={bank.load} onSave={bank.onSave} today="2027-05-02" defaultPerson="haruka" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="A whole month in yen preview" src={`/preview/template-household-budget/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
