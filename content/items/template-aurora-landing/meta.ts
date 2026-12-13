import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-aurora-landing",
  title: "Aurora Inference Landing",
  description: "A landing page for a low-latency inference cloud, light or dark below a hero that is always a polar night. Northern lights hang behind the headline and four numbers; pick a model and pin a region and every latency, the price and the code sample in TypeScript, Python or cURL follow. Platform cards, serverless or dedicated pricing and a bento footer close it.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["An inference API or GPU cloud page", "Live per-region latency for a model", "A copyable request in three languages", "Usage or dedicated pricing on one switch", "A brand-swappable template in light and dark"],
  examples: [{ title: "Aurora Inference Landing", controls: [], registry: ["template-aurora-landing"] }],
  registry: ["template-aurora-landing"],
  props: [
    {
      rows: [
        { name: "brand", type: "string", default: "\"Nordlys\"", description: "Name in the header, the code panel and the footer." },
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page below the hero; light or dark keeps one. The aurora hero stays night in both." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG, MODELS, REGIONS", type: "aurora-landing.tsx", description: "Every word, the API base, key name and region header, the plans and footer; the models with their base TTFT, decode, cache hit and price; the regions with the milliseconds each adds." },
        { name: "latencyAt, snippet", type: "aurora-landing-utils.ts", description: "The TTFT of a model in a region, and the streaming request for a model and region in TypeScript, Python or cURL." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: a night hero under Aurora curtains with four headline numbers, live routing telemetry, three platform cards, pricing and Footer Bento.",
    "Keeps one state for the telemetry: the model tabs and the pinned region change the four tiles, every region's latency and the code sample together.",
    "Shows the request in TypeScript, Python or cURL with the chosen model id and region header, and copies it with a Copied confirmation.",
    "Switches the plans between serverless and dedicated GPU prices.",
  ],
  states: [
    { state: "First render", moves: "The curtains are drawn and the numbers are set; nothing counts up", timing: "none" },
    { state: "Pick a model or a region", moves: "Tiles, region latencies and the code change at once", timing: "instant" },
    { state: "Copy", moves: "The button reads Copied, then Copy again", timing: "1.6s" },
    { state: "Reduced motion or ?still=1", moves: "The curtains hold still and stop following the pointer", timing: "0ms" },
  ],
  worksWith: [
    { slug: "aurora", title: "Aurora", note: "Installed with it. The curtains behind the hero." },
    { slug: "footer-bento", title: "Footer Bento", note: "Installed with it. The footer with release and status tiles." },
  ],
  notes: [],
  whenToUse: [
    "A developer inference cloud, model API or GPU host that sells on latency and regions.",
    "A page whose product proof is a live panel: choose a model and a region, read the numbers, copy the request.",
  ],
  whenNotToUse: [
    "A calm consumer writing product: use [Meadow Journal Landing](/docs/template-meadow-landing).",
    "A sales CRM for revenue teams: use [SaaS CRM Landing](/docs/template-saas-crm-landing).",
  ],
};

export default meta;
