"use client";

import { useState } from "react";
import { FileText, Gavel, MessagesSquare, Phone, Receipt, Users } from "lucide-react";
import { TypedSearchDemo, type SearchDemoQuery, type SearchDemoResult } from "@/components/ui/some-uiux/blocks/marketing/typed-search-demo";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Typed Search Demo";

const icon = "size-4 text-muted-foreground";

const QUERIES: SearchDemoQuery<SearchDemoResult>[] = [
  {
    query: "refunds on annual plans",
    results: [
      { id: "r1", title: "Refund rules for yearly plans", meta: "Billing handbook · edited 12 Nov", icon: <FileText className={icon} /> },
      { id: "r2", title: "Decision: refund the unused months within 30 days", meta: "Decided by Ines Varga · 4 Sep", icon: <Gavel className={icon} /> },
      { id: "r3", title: "Call with the Halvorsen finance team", meta: "Thu 3 Oct · 41 min", icon: <Phone className={icon} /> },
    ],
  },
  {
    query: "who owns onboarding emails",
    results: [
      { id: "o1", title: "Lifecycle email owners", meta: "Growth wiki · edited 2 Dec", icon: <Users className={icon} /> },
      { id: "o2", title: "Thread: moving welcome mails to the product team", meta: "#growth · 18 replies", icon: <MessagesSquare className={icon} /> },
    ],
  },
  {
    query: "invoice for Kestrel Freight",
    results: [
      { id: "i1", title: "Invoice INV-2291, Kestrel Freight", meta: "Paid · 28 Nov · $4,800", icon: <Receipt className={icon} /> },
      { id: "i2", title: "Kestrel Freight renewal notes", meta: "Account plan · edited 21 Nov", icon: <FileText className={icon} /> },
      { id: "i3", title: "Kickoff call with Kestrel ops", meta: "Mon 4 Nov · 26 min", icon: <Phone className={icon} /> },
    ],
  },
];

export default function TypedSearchDemoExample() {
  const [layout, setLayout] = useState<"rows" | "cards">("rows");
  const [last, setLast] = useState(QUERIES[0]!.query);
  return (
    <div className="mx-auto w-full max-w-xl py-4">
      <TypedSearchDemo
        queries={QUERIES}
        label="Search your workspace"
        placeholder="Search docs, calls and decisions"
        trailing={<kbd className="rounded border border-border px-1.5 font-mono text-[11px] text-muted-foreground">⌘K</kbd>}
        empty="Nothing in the samples matches that."
        onQueryChange={(q) => setLast(q)}
        resultsClassName={layout === "cards" ? "grid gap-2 sm:grid-cols-2" : undefined}
      />
      <p className="mt-4 text-center font-mono text-xs text-muted-foreground">onQueryChange: {last || "—"}</p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Results">
            <SegmentedControl
              aria-label="Results"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as "rows" | "cards")}
              options={[
                { value: "rows", label: "Rows" },
                { value: "cards", label: "Cards" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
