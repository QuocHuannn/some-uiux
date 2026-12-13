import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gateway-illustration",
  title: "Gateway Illustration",
  description: "A small drawing of an AI gateway for a feature or bento card. One endpoint fans out to providers and each request goes to the next one in turn, or providers sit on a ring and a light runs to the one in use and on to a fallback when a call fails.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["AI gateway feature card", "Model routing section", "Fallback and retries", "Pricing page bento"],
  examples: [
    {
      title: "Gateway Illustration",
      controls: ["Variant", "Endpoint Route", "Providers", "2 3 4", "Speed", "0.5× 1× 2×", "Failover", "Pause"],
      registry: ["gateway-illustration"],
    },
    {
      title: "Feature cards",
      controls: [],
      registry: ["gateway-illustration"],
    },
  ],
  registry: ["gateway-illustration"],
  props: [
    {
      rows: [
        {
          name: "variant",
          type: "\"endpoint\" | \"route\"",
          default: "\"endpoint\"",
          description: "endpoint: one endpoint on the left, the gateway, and 2 to 4 providers fanning out on the right; requests go to each provider in turn. route: 3 providers on a ring round the gateway; a light runs to the provider in use, and on to the next when a call fails.",
        },
        {
          name: "providers",
          type: "{ name: string; icon?: ReactNode }[]",
          default: "Aster, Borealis, Cirrus, Delta",
          description: "The providers. endpoint takes 2 to 4, route takes the first 3. The bubble shows the name's first letter, or your icon.",
        },
        {
          name: "failover",
          type: "boolean",
          default: "false",
          description: "endpoint only: every third request fails on its provider (a red cross) and is retried on the next (a green check).",
        },
        {
          name: "hub / hubLabel",
          type: "ReactNode / string",
          default: "routing glyph / \"Gateway\"",
          description: "Your gateway's mark in the middle, and its name for the label.",
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Playback speed, 0.25 to 4. 1 is about one request every 2 seconds.",
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Holds the drawing. It also holds offscreen, in hidden tabs and with prefers-reduced-motion.",
        },
        {
          name: "label",
          type: "string",
          description: "Accessible description. Default names the gateway, the providers and what the drawing shows.",
        },
        {
          name: "className",
          type: "string",
          description: "On the root. It is 264 × 120 in proportion, up to 528px wide, and scales with its container.",
        },
        {
          name: "Motion",
          type: "-",
          description: "SVG with CSS animations (dash offsets, transforms, opacity); one timer starts each request. Pauses offscreen and in hidden tabs. Reduced motion: the still drawing.",
        },
      ],
    },
  ],
  handles: [
    "Draws an endpoint, the gateway and its providers in theme colours, with each route in an agent palette colour.",
    "Sends one request at a time: a pulse runs in along the endpoint, the gateway pings, and a pulse runs out to the next provider, which lights with a check.",
    "With `failover`, shows a failed call (a red cross) and its retry on the next provider.",
    "In the route variant, turns a light round the ring to the primary, and on to the fallback and the last resort when calls fail.",
    "Takes 2 to 4 providers, each with a monogram or your icon, and your gateway's mark in the middle.",
    "Scales with its card: sizes are in container units, so the drawing keeps its proportions from a phone card to a wide section.",
    "Is one image to assistive tech, with a label that names the providers and the behaviour.",
  ],
  states: [
    { state: "Request in", moves: "A pulse runs along the endpoint into the gateway, which pings", timing: "1s at 1×, ease in-out" },
    { state: "Routed", moves: "A pulse runs out to a provider; its bubble lights and shows a check", timing: "0.9s, then 1.3s badge" },
    { state: "Failed call", moves: "The bubble lights red with a cross; the next hop leaves the gateway", timing: "0.6s pause" },
    { state: "Route variant", moves: "The light turns clockwise round the ring to the provider in use", timing: "0.7–2.8s, by the angle" },
    { state: "Paused / offscreen / hidden tab", moves: "Everything holds", timing: "none" },
    { state: "Reduced motion", moves: "The still drawing: routes, providers and the light at the primary", timing: "0ms" },
  ],
  worksWith: [
    { slug: "model-orbit", title: "Model Orbit", note: "Model Orbit shows which model an agent uses; Gateway Illustration shows how a gateway spreads and retries calls." },
    { slug: "tool-beam", title: "Tool Beam", note: "Tool Beam for the tools an app connects to; this for the model providers behind one endpoint." },
    { slug: "security-checkpoint", title: "Security Checkpoint", note: "A pair of feature cards: routing next to the guard that filters requests." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The drawing is decorative: role=\"img\" with a label that names the gateway, the providers and what the drawing shows. Nothing in it takes focus.",
        "Pass or fail is never colour alone: a failed call shows a cross, a successful one a check.",
        "Motion is CSS on the SVG and the bubbles. It pauses offscreen, in hidden tabs and with `paused`; with prefers-reduced-motion it is the still drawing.",
      ],
    },
  ],
  whenToUse: [
    "A feature or bento card about model routing, load balancing or fallbacks in an AI product.",
    "A pricing or landing section that needs a quiet, living picture of one endpoint and many providers.",
  ],
  whenNotToUse: [
    "Real traffic or provider health: use a chart or a status table.",
    "Showing which model an agent is using right now: use [Model Orbit](/docs/model-orbit).",
  ],
};

export default meta;
