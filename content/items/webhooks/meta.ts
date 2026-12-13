import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "webhooks",
  title: "Webhooks",
  description: "A console for the endpoints that receive your events. Each endpoint shows its events, delivery rate and health; the selected endpoint opens below with its signing secret, a 24 hour histogram and recent deliveries with Retry, and an inspector shows the response and the payload and headers of any delivery.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Webhooks",
      controls: [],
      registry: [
        "webhooks"
      ],
    },
    {
      title: "Controlled selection",
      controls: [],
      registry: [
        "webhooks"
      ],
    },
    {
      title: "No endpoints yet",
      controls: [],
      registry: [
        "webhooks"
      ],
    }
  ],
  registry: [
    "webhooks"
  ],
  props: [
    {
      rows: [
        {
          name: "endpointsrequired",
          type: "WebhookEndpoint[]",
          default: "required",
          description: "{ id, name, url, events, description?, paused?, createdBy?, createdAt?, apiVersion?, secretHint?, secret? }. The block adds the delivery rate and health itself. Give `secret` only if people may reveal it again; leave it out and the secret is shown once, when it is made."
        },
        {
          name: "deliveriesrequired",
          type: "WebhookDelivery[]",
          default: "required",
          description: "{ id, endpointId, event, statusCode, durationMs, at, attempt? } for every endpoint. statusCode null means no answer (timeout or refused). Anything outside 2xx is a failure."
        },
        {
          name: "eventTypesrequired",
          type: "string[]",
          default: "required",
          description: "The events the Add endpoint form offers as a multi-select."
        },
        {
          name: "selected / defaultSelected / onSelect",
          type: "string | null / string | null / (id) => void",
          default: "first endpoint",
          description: "Controlled and uncontrolled. The selected endpoint opens below the table."
        },
        {
          name: "onAdd",
          type: "(input, signal) => Promise<{ id, secret }>",
          description: "Called with { url, events, description } once the form is valid (https only, at least one event). Resolve with the new id and the signing secret, which is shown once; add the endpoint to `endpoints` yourself. Throw to show the message in the form. Without it the button is disabled."
        },
        {
          name: "onRotateSecret",
          type: "(endpoint, signal) => Promise<string>",
          description: "Asks first (the old secret stops working), then shows the new one once. Throw to show the message and keep the choice open."
        },
        {
          name: "onRetry",
          type: "(delivery, signal) => Promise<number | void>",
          description: "Offered on failures. The row shows Retrying, then Delivered (with the new status code if you resolve with one), or the message and Try again if it throws. Honour `signal`."
        },
        {
          name: "loadDelivery",
          type: "(id, signal) => Promise<DeliveryDetail>",
          description: "Loaded when a delivery is selected: { request: { payload, headers }, response: { statusCode, durationMs, body } }. The inspector shows loading, the response and the Payload and Headers JSON with a copy button, or an error with Try again."
        },
        {
          name: "asOf",
          type: "Date | string | number",
          default: "now",
          description: "The moment times, rates and the strip count back from. Fix it for tests and demos."
        },
        {
          name: "pageSize",
          type: "number",
          default: "8",
          description: "Deliveries shown before Show more."
        },
        {
          name: "description",
          type: "string",
          default: "Where your events are delivered...",
          description: "The line under the title."
        },
        {
          name: "title",
          type: "string",
          default: "Webhooks",
          description: "The name of the region for screen readers. Give each block on a page its own."
        },
        {
          name: "headingLevel",
          type: "2 | 3 | 4",
          default: "2",
          description: "The level of the block title; the selected endpoint is one level deeper and its sections two."
        },
        {
          name: "Health",
          type: "endpoint",
          description: "From the last 24 hours: Healthy when nothing failed, N failing otherwise (a watch above a 95% rate, at risk below it), Paused for a paused endpoint. The rate never rounds up to 100%."
        },
        {
          name: "Keyboard",
          type: "lists",
          description: "Up and Down move through endpoints and deliveries, Home and End jump, Enter selects. Retry and the other buttons are reached with Tab."
        },
        {
          name: "Motion",
          type: "folds and swaps",
          description: "The Add form and the rotate question fold open in 180 ms; Copy to Copied swaps text. Nothing plays on first render, and reduced motion makes all of it instant."
        },
        {
          name: "a11y",
          type: "section",
          description: "The strip has a text equivalent (delivered, failed and the worst hour). Status is an icon plus words, never colour alone. Retry, rotate and secret changes announce through a polite live region; errors use an alert."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Where people set up and watch the endpoints that receive events from your agent platform, and find out why a delivery failed.",
    "Support for an integration: look at the exact payload and response of a delivery and send it again."
  ],
  whenNotToUse: [
    "A feed of what agents are doing right now: use [Activity Feed](/docs/activity-feed).",
    "Pass and fail results for an eval run: use [Eval Suite](/docs/eval-suite).",
    "Health of one agent: use [Agent Health](/docs/agent-health)."
  ]
};

export default meta;
