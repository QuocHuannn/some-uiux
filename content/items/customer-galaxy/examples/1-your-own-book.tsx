"use client";

import { useState } from "react";
import { CustomerGalaxy, buildCustomers, type GalaxyCustomer, type GalaxyGrouping } from "@/components/ui/some-uiux/customer-galaxy/customer-galaxy";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own book and groupings";

const BOOK: GalaxyCustomer[] = buildCustomers(420, 29);

const GROUPINGS: GalaxyGrouping[] = [
  { id: "tenure", label: "Tenure", key: (c) => (c.since >= 2025 ? "Under two years" : c.since >= 2022 ? "Two to four years" : "Five years or more"), order: ["Under two years", "Two to four years", "Five years or more"] },
  { id: "size", label: "Spend band", key: (c) => (c.spend >= 5000 ? "Over $5k" : c.spend >= 500 ? "$500 to $5k" : "Under $500") },
  { id: "all", label: "Everyone" },
];

const euros = (n: number) => (n >= 10000 ? `€${(n / 1000).toFixed(n >= 1e6 ? 0 : 1)}k` : `€${Math.round(n).toLocaleString("en-IE")}`);

export default function CustomerGalaxyOwnBook() {
  const [picked, setPicked] = useState<string>("nobody");
  return (
    <>
      <CustomerGalaxy title="Renewals this quarter" description="A smaller book, grouped by how long people have been with us." customers={BOOK} groupings={GROUPINGS} defaultGrouping="tenure" formatMoney={euros} onSelectCustomer={(c) => setPicked(c ? c.name : "nobody")} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onSelectCustomer">
            <span className="text-[13px] text-muted-foreground">{picked}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
