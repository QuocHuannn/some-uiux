"use client";

import { useEffect, useState } from "react";
import { HouseholdBudgetTemplate } from "@/components/ui/some-uiux/blocks/templates/household-budget/household-budget";
import type { Household } from "@/components/ui/some-uiux/blocks/templates/household-budget/household-budget-data";

export const title = "Short before payday";
export const flush = true;

/** Paid every two weeks, and the furnace man came on Thursday. The board is empty until something comes back out of a pot. */
const TREMBLAY: Household = {
  name: "Solène & Marcus",
  locale: "en-CA",
  currency: "CAD",
  timeZone: "America/Toronto",
  people: [
    { id: "solene", name: "Solène" },
    { id: "marcus", name: "Marcus" },
  ],
  share: 6000,
  account: 172840,
  pay: { next: "2027-02-12", every: "two weeks", amount: 264000 },
  lastPay: { day: "2027-01-29", loaf: 71000 },
  pots: [
    { id: "cabin", name: "A week at the cabin", amount: 61000, goal: 90000, note: "August, if the road is open", enamel: 5 },
    { id: "tires", name: "Winter tires", amount: 38500, goal: 80000, note: "Next set in October", enamel: 6 },
    { id: "hockey", name: "Hockey fees", amount: 24000, goal: 24000, note: "Due in September", enamel: 2 },
  ],
  bills: [
    { id: "b1", name: "Phone, both of them", amount: 9660, due: "2027-02-08", every: "month" },
    { id: "b2", name: "Daycare", amount: 18200, due: "2027-02-08", every: "week" },
    { id: "b3", name: "Hydro", amount: 24190, due: "2027-02-10", every: "month" },
    { id: "b4", name: "Mortgage", amount: 148500, due: "2027-02-15", every: "month" },
  ],
  purchases: [
    { id: "p1", day: "2027-02-04", shop: "Furnace repair, Lachine", amount: 41800, paidBy: "joint", sorted: { to: "loaf", took: 0 } },
    { id: "p2", day: "2027-02-03", shop: "Groceries on Notre-Dame", amount: 13265, paidBy: "marcus", sorted: { to: "split", took: 0 } },
    { id: "p3", day: "2027-02-01", shop: "Snow shovel", amount: 3899, paidBy: "solene", sorted: { to: "split", took: 0 } },
  ],
  sizes: {},
  settled: [],
};

export default function Example() {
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

  if (where === "frame") return <HouseholdBudgetTemplate household={TREMBLAY} today="2027-02-05" defaultPerson="marcus" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Short before payday preview" src={`/preview/template-household-budget/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
