"use client";

import { RouteCompare } from "@/components/ui/some-uiux/route-compare/route-compare";

export const title = "Carriers for a parcel desk";

export default function CarriersExample() {
  return (
    <div className="mx-auto w-full max-w-[460px] py-4">
      <RouteCompare
        title="Carriers next week"
        source="Parcels"
        costLabel="a parcel"
        targets={[
          { id: "van", label: "Own van", detail: "Inside the ring road", color: "var(--foreground)" },
          { id: "bike", label: "Cargo bikes", detail: "Centre, under 8 kg", color: "var(--chart-3)" },
          { id: "post", label: "Post", detail: "Everything else", color: "var(--chart-4)" },
        ]}
        strategies={[
          { id: "now", label: "This week", shares: { van: 310, bike: 40, post: 212 }, cost: 6.35, facts: [{ label: "Next day", value: "81%" }] },
          { id: "bikes", label: "More bikes", shares: { van: 150, bike: 236, post: 176 }, cost: 5.1, facts: [{ label: "Next day", value: "86%" }] },
          { id: "post", label: "Post only", shares: { post: 1 }, cost: 4.4, facts: [{ label: "Next day", value: "58%" }] },
        ]}
        current="now"
        defaultValue="bikes"
        formatCost={(n) => `€${n.toFixed(2)}`}
      />
    </div>
  );
}
