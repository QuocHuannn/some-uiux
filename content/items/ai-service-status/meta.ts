import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-service-status",
  title: "AI Service Status",
  description: "A status page for an AI product's own services. An overall state, one uptime bar per service, the response time of the one you select, and a timeline of incidents, including traffic failing over to a second model.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "AI Service Status",
      controls: [],
      registry: [
        "ai-service-status"
      ],
    },
    {
      title: "During an incident",
      controls: [],
      registry: [
        "ai-service-status"
      ],
    },
    {
      title: "Controlled selection",
      controls: [],
      registry: [
        "ai-service-status"
      ],
    },
    {
      title: "Checks on a countdown",
      controls: ["Failure", "Make the next check fail"],
      registry: [
        "ai-service-status",
        "switch"
      ],
    }
  ],
  registry: [
    "ai-service-status"
  ],
  props: [
    {
      rows: [
        {
          name: "titlerequired",
          type: "string",
          default: "required",
          description: "The product, e.g. Northwind AI. It is the small line over the overall state."
        },
        {
          name: "servicesrequired",
          type: "StatusService[]",
          default: "required",
          description: "{ id, name, description?, days, state?, latency, secondary? }. days is the uptime bar (usually 90, oldest first); latency is { p50, p95, target } with 24 hourly points, the same count for every service so a switch can animate."
        },
        {
          name: "incidentsrequired",
          type: "StatusIncident[]",
          default: "required",
          description: "{ id, title, severity: minor | major | critical, startedAt, durationMinutes?, services, updates[] } in any order, shown newest first. The last update tells whether it is over: Investigating, Identified, Monitoring or Resolved. Updates are collapsed once resolved."
        },
        {
          name: "selected / defaultSelected / onSelect",
          type: "string / string / (id) => void",
          default: "first service",
          description: "Controlled and uncontrolled. Click a service, press Enter on its bar, or click a day to select it."
        },
        {
          name: "now",
          type: "Date | string | number",
          default: "now",
          description: "The moment Updated and an open incident count from. Fix it for tests and demos."
        },
        {
          name: "action",
          type: "ReactNode",
          description: "A control at the right of the header, e.g. a subscribe button. The demo uses it for Simulate incident."
        },
        {
          name: "incidentLimit",
          type: "number",
          default: "4",
          description: "Incidents shown before Show older."
        },
        {
          name: "refresh",
          type: "{ onRefresh: (signal) => Promise<{ services?, incidents? } | void>; every?: number | null }",
          description: "Opt-in. The header counts down to the next check (default every 30 s; null only checks on Check now). onRefresh returns fresh services and incidents, or nothing when you update the props yourself. Starting a check cancels any check still in flight; a throw keeps the last results, says so in amber and tries again within 10 s. The countdown pauses whenever the card scrolls out of view or the browser tab is in the background."
        },
        {
          name: "latencyInRow",
          type: "boolean",
          default: "false",
          description: "Opt-in. Shows each service's latest p50 response time (412 ms, 1.38 s) between its state and its uptime, from 640 px wide."
        },
        {
          name: "Overall state",
          type: "overallState()",
          description: "The worst of every service's state and the incidents still running. Minor is Degraded performance; major and critical are Major outage. A service's state is the one you give it, or the running incidents that name it."
        },
        {
          name: "daysFromIncidents",
          type: "(end, count, incidents, serviceId, from?) => UptimeDay[]",
          description: "Works the day bars out of your incidents, so the bars and the timeline cannot disagree. A long incident spreads over the days it ran."
        },
        {
          name: "Motion",
          type: "chart",
          description: "Selecting another service moves p50, p95, the target and the scale to the new values in 280 ms. A fold opens each incident's updates. With reduced motion both are instant."
        },
        {
          name: "a11y",
          type: "section",
          description: "Each bar row is one tab stop with a computed summary. The chart has a text summary and a hidden table of all 24 hours; arrow keys read it point by point. Status is always a mark plus words, never colour alone."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A public or internal status page for an AI product: is it up, which service is slow, what happened and when.",
    "Watching the model providers or services you depend on from inside your product, checked again on a countdown.",
    "Showing that traffic failed over from one model to another, with the updates in order."
  ],
  whenNotToUse: [
    "How one agent is doing, with a score and a next step: use [Agent Health](/docs/agent-health).",
    "Many agents over time in one view: use [Agent Fleet](/docs/agent-fleet).",
    "Day by day status for a single service, no page around it: use [Uptime Bar](/docs/uptime-bar)."
  ]
};

export default meta;
