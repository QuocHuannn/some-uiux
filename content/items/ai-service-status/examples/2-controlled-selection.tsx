"use client";

import { useMemo, useState } from "react";
import { AiServiceStatus } from "@/components/ui/some-uiux/ai-service-status/ai-service-status";
import { NOW, PAST, caption, makeServices } from "./0-ai-service-status";

export const title = "Controlled selection";

export default function AiServiceStatusControlled() {
  const [selected, setSelected] = useState("tool-gateway");
  const services = useMemo(() => makeServices(PAST), []);
  return (
    <div className="flex flex-col gap-3">
      <p className={caption}>
        Selected from outside: <span className="text-foreground">{selected}</span>
      </p>
      <AiServiceStatus title="Northwind AI" services={services} incidents={PAST} now={NOW} selected={selected} onSelect={setSelected} />
    </div>
  );
}
