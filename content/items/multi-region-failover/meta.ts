import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "multi-region-failover",
  title: "Multi-Region Failover",
  description:
    "What a traffic manager does when one region breaks. Clients sit at the top, a traffic manager with a split bar in the middle and two region cards below, each with a grid of instances, its last three health checks and its load. Requests stream down as dots and take a branch by the current weight. In the primary region instances go down one by one, its requests start failing and turn red, and its checks fail; after the third failure it is taken out of rotation and its share slides over to the secondary, whose latency climbs. The broken instances are replaced, the primary passes three checks and its share ramps back gradually until the picture matches the start. Six steps can be played, paused or jumped to.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Reliability and uptime pages", "Docs on health checks and traffic weights", "Incident write-ups", "Pricing pages for multi-region plans"],
  examples: [
    { title: "Multi-Region Failover", controls: ["Speed", "0.5× 1× 2×"], registry: ["multi-region-failover", "segmented-control"] },
    { title: "Even split, small fleet", controls: [], registry: ["multi-region-failover"] },
    { title: "Edge cases", controls: ["Case", "Held Long names No controls, once"], registry: ["multi-region-failover", "segmented-control"] },
  ],
  registry: ["multi-region-failover"],
  props: [
    {
      rows: [
        { name: "hostname", type: "string", default: '"api.copperline.app"', description: "The name the traffic manager answers for, shown on it and in the description." },
        { name: "rps", type: "number", default: "4800", description: "Requests per second from all clients. Each region shows its share of it." },
        { name: "primaryShare", type: "number", default: "0.7", description: "Primary share while both regions are healthy, from 0.5 to 0.95. The ramp back ends here." },
        { name: "instances / failing", type: "number", default: "8 / 5", description: "Instances per region (4 to 12) and how many primary instances go down." },
        { name: "latency", type: "[number, number]", default: "[41, 47]", description: "Median latency of the primary and the secondary in ms. The secondary climbs about 30% while it carries everything." },
        { name: "nodes", type: 'Partial<Record<"clients" | "manager" | "primary" | "secondary", { label?, meta?, icon? }>>', default: "Clients, Traffic manager, Osaka, Sydney", description: "Rename a node, change its second line (hidden on narrow cards) or its icon. Region names also label the split and the captions." },
        { name: "title", type: "string", default: '"Regional failover"', description: "Heading; also names the group." },
        { name: "speed", type: "number", default: "1", description: "Pace multiplier. One outage and recovery takes about 18 seconds at 1; 0 holds the frame." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the story, easing to a stop; setting it back to false plays again. The reader can still press Play. On from the start, the card opens on the moment the primary is taken out." },
        { name: "autoPlay / loop", type: "boolean", default: "true / true", description: "Starts once half the card is on screen, unless the reader already used a control, and starts over after the ramp back; the last frame matches the first, so the loop has no seam." },
        { name: "controls", type: "boolean", default: "true", description: "Shows the step scrubber and the caption under it." },
        { name: "label", type: "string", description: "Your own text alternative for the drawing. Left out, it is written from the hostname, the shares and the region names." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer card. --su-failover-accent colours requests, lit routes and the primary's share (default --chart-1); --su-failover-second the secondary's share (default sky-500). Errors and health keep the status colours." },
      ],
    },
  ],
  handles: [
    "Routes a deterministic stream of requests by the weight at the moment each one reaches the traffic manager, so a replay or a jump shows exactly the same dots",
    "Keeps weights, instance states, checks, loads, latency and the error rate in step from one position in time; React re-renders only when the step changes",
    "Lays the routes out from the measured cards, so they stay attached when text wraps or the container resizes",
    "Never relies on colour alone: failed instances change their outline, checks carry a tick or a cross, and every status is a word",
    "Sleeps while scrolled away or in a background tab, eases to a stop on pause, and under reduced motion shows settled frames only, one step at a time when played",
  ],
  states: [
    { state: "Request", moves: "A dot glides to the traffic manager, then along the branch its weight picks", timing: "620ms + 760ms, ease in-out" },
    { state: "Error", moves: "A request to a broken instance turns red and fades before it lands", timing: "last 45% of its trip" },
    { state: "Instance down", moves: "One instance at a time takes a red outline", timing: "every 340ms" },
    { state: "Failover", moves: "The split bar and the branch brightness slide from the primary to the secondary", timing: "1.4s smoothstep" },
    { state: "Ramp back", moves: "The primary's share returns slowly while it warms up", timing: "2.8s smoothstep" },
    { state: "Reduced motion", moves: "Opens on the failover; Play and the steps swap settled frames without travel", timing: "2.4s per step when playing" },
  ],
  worksWith: [
    { slug: "dns-resolution", title: "DNS Resolution", note: "The lookup that gets clients to the traffic manager in the first place." },
    { slug: "payment-flow", title: "Payment Flow", note: "Another step-by-step explainer with the same scrubber." },
    { slug: "ai-service-status", title: "AI Service Status", note: "Report the real health of your regions." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawing is one image with a written description of the whole incident: the split, the failing region, the three failed checks, the shift and the gradual return. The numbers inside it change as the story plays, so they belong to that image rather than being read one by one.",
        "The steps under the drawing are buttons sharing one tab stop (the arrow keys, Home and End jump along them), each named \"Step 3 of 6\" with its title and marked aria-current while it plays. Jumping to a step reads out its caption; automatic playback says nothing.",
      ],
    },
    {
      title: "Telling the truth",
      paragraphs: [
        "The outage is a simulation. Use your real check count, weights and ramp policy so the story matches what your platform does.",
      ],
    },
  ],
  whenToUse: [
    "Reliability or infrastructure pages that explain why a second region keeps the service up.",
    "Docs on health checks, failover thresholds and slow start, one stage at a time.",
  ],
  whenNotToUse: [
    "Live region health: use [AI Service Status](/docs/ai-service-status).",
    "Connections between your product and its tools: use [Tool Beam](/docs/tool-beam).",
  ],
};

export default meta;
