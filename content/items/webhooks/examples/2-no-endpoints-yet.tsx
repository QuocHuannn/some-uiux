"use client";

import { useState } from "react";
import { Webhooks, type WebhookEndpoint } from "@/components/ui/some-uiux/webhooks/webhooks";
import { AS_OF, EVENT_TYPES, newSecret, sleep } from "./0-webhooks";

export const title = "No endpoints yet";

export default function WebhooksEmpty() {
  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>([]);
  return (
    <Webhooks
      title="Webhooks, no endpoints"
      endpoints={endpoints}
      deliveries={[]}
      eventTypes={EVENT_TYPES}
      asOf={AS_OF}
      onAdd={async (input, signal) => {
        await sleep(800, signal);
        const secret = newSecret();
        const id = `ep_new${endpoints.length}`;
        setEndpoints((all) => [...all, { id, name: new URL(input.url).hostname, url: input.url, events: input.events, description: input.description || undefined, secretHint: secret.slice(-4) }]);
        return { id, secret };
      }}
    />
  );
}
