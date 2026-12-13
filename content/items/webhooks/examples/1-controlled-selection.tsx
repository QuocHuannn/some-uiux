"use client";

import { useRef, useState } from "react";
import { Webhooks } from "@/components/ui/some-uiux/webhooks/webhooks";
import { AS_OF, DELIVERIES, ENDPOINTS, EVENT_TYPES, caption, loadDetail, sleep } from "./0-webhooks";

export const title = "Controlled selection";

export default function WebhooksControlled() {
  const [selected, setSelected] = useState<string | null>("ep_evals");
  const tries = useRef(0);
  return (
    <div className="flex flex-col gap-3">
      <p className={caption}>
        Selected from your page: <span className="text-foreground">{selected}</span>
      </p>
      <Webhooks
        title="Webhooks, controlled"
        endpoints={ENDPOINTS}
        deliveries={DELIVERIES}
        eventTypes={EVENT_TYPES}
        selected={selected}
        onSelect={setSelected}
        asOf={AS_OF}
        onAdd={async (input, signal) => {
          await sleep(800, signal);
          return { id: "ep_new", secret: "whsec_demo" + input.url.length };
        }}
        loadDelivery={loadDetail}
        onRetry={async (_d, signal) => {
          await sleep(900, signal);
          if (tries.current++ % 2 === 0) throw new Error("Still 503");
          return 200;
        }}
      />
    </div>
  );
}
