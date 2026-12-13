"use client";

import { useMemo } from "react";
import { JsonInspector } from "@/components/ui/some-uiux/json-inspector/json-inspector";

export const title = "Thousands of lines";

const CARRIERS = ["DHL", "UPS", "FedEx", "PostNL", "DPD"];
const STATUS = ["label_created", "in_transit", "delivered", "returned"];

export default function ThousandsExample() {
  const value = useMemo(
    () => ({
      exported: "2026-11-19T06:00:00Z",
      count: 5000,
      shipments: Array.from({ length: 5000 }, (_, i) => ({ id: `shp_${String(i + 1).padStart(5, "0")}`, carrier: CARRIERS[i % CARRIERS.length], status: STATUS[i % STATUS.length], weight_g: 200 + ((i * 37) % 4800), city: ["Lyon", "Brno", "Porto", "Graz", "Turku"][i % 5] })),
    }),
    [],
  );
  return <div className="px-0.5 py-4"><JsonInspector value={value} label="shipments-export.json" meta={<span className="text-[12px] text-muted-foreground">5,000 items</span>} height={320} /></div>;
}
