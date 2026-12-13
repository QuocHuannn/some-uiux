import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "security-checkpoint",
  title: "Security Checkpoint",
  description: "A guard card for a security or guardrails feature. Lanes of traffic stream in from the left: allowed requests pass behind the card and carry on, blocked ones stop at its edge on a marked dot.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Guardrails feature card", "Prompt injection filter", "Secret redaction", "Security section of a landing page"],
  examples: [
    {
      title: "Security Checkpoint",
      controls: ["Traffic", "Calm Mixed Under attack", "Speed", "0.5× 1× 2×", "Colour", "Pause"],
      registry: ["security-checkpoint"],
    },
    {
      title: "Bento with a gateway",
      controls: [],
      registry: ["security-checkpoint", "gateway-illustration"],
    },
  ],
  registry: ["security-checkpoint"],
  props: [
    {
      rows: [
        { name: "title / subtitle", type: "string", default: "\"Guardrails\" / \"Security checkpoint\"", description: "The card's header: bold first words, then the rest in a quieter tone." },
        { name: "message", type: "ReactNode", default: "a line about screening requests", description: "What the guard checks, under the header." },
        { name: "icon", type: "ReactNode", default: "shield", description: "A 16px mark before the header, in the traffic colour." },
        { name: "lanes", type: "(\"allow\" | \"block\")[]", default: "allow, block × 3", description: "The lanes, top to bottom (2 to 8). Allowed lanes run behind the card and on; blocked lanes stop at its edge on a dot." },
        { name: "color", type: "string", default: "accent", description: "Colour of allowed traffic and the icon: a theme token (\"primary\", \"chart-2\"…), a CSS variable or any CSS colour. Blocked traffic is always the destructive colour." },
        { name: "speed", type: "number", default: "1", description: "Playback speed, 0.25 to 4. 1 is about 3 seconds for a blocked request to reach the card." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the traffic. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "label", type: "string", description: "Accessible description. Default reads the card and counts the allowed and blocked lanes." },
        { name: "className", type: "string", description: "On the root: full width, at least 200px tall, transparent so it takes the card's surface." },
        { name: "Motion", type: "-", description: "CSS only, transforms and opacity: lanes draw in, the card settles, then requests travel each lane and a blocked one pings on its dot. Pauses offscreen and in hidden tabs; reduced motion shows the still lanes and dots." },
      ],
    },
  ],
  handles: [
    "Draws lanes of traffic behind a card that names the guard: allowed lanes pass under the card and on, blocked lanes end at its edge.",
    "Sends requests along every lane at its own steady pace; a blocked request is absorbed at the card and its dot pings.",
    "Marks a blocked lane with a dot at the card's edge, so allowed and blocked differ by shape, not only colour.",
    "Draws the lanes in from the left and settles the card on first show, then loops.",
    "Takes your header, message, icon, lane pattern and colour; the card keeps its width on wide cards and narrows on a phone.",
    "Is one image to assistive tech, with a label that reads the card and counts the lanes.",
  ],
  states: [
    { state: "First show", moves: "Lanes draw in from the left one after another; the card fades and scales in; the dots appear", timing: "1s per lane, 80ms stagger" },
    { state: "Allowed request", moves: "A bright head runs the lane, under the card and out to the right", timing: "4.4–6.8s at 1×, linear" },
    { state: "Blocked request", moves: "A bright head runs to the card's edge and fades; the dot pings", timing: "2.6–4s at 1×" },
    { state: "Header", moves: "Three dots pulse in turn, like a check in progress", timing: "1.2s loop" },
    { state: "Paused / offscreen / hidden tab", moves: "Everything holds", timing: "none" },
    { state: "Reduced motion", moves: "Lanes, dots and card, still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "gateway-illustration", title: "Gateway Illustration", note: "A pair of feature cards: the guard next to routing and fallbacks." },
    { slug: "access-denied", title: "Access Denied", note: "The page a blocked person sees; this card explains the guard on your marketing site." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The drawing is decorative: role=\"img\" with a label that includes the card's text, so the card is read once and nothing in it takes focus.",
        "Blocked lanes end on a dot at the card's edge and allowed lanes carry on, so the difference is in the shape as well as the colour.",
        "Motion is CSS transforms and opacity. It pauses offscreen, in hidden tabs and with `paused`; prefers-reduced-motion shows the still scene.",
      ],
    },
  ],
  whenToUse: [
    "A feature card or landing section about guardrails, prompt-injection filtering, secret redaction or abuse protection.",
  ],
  whenNotToUse: [
    "A real verification or interstitial page that people wait on: build a page with real status and a way forward.",
    "Real counts of blocked requests: use a stat or a chart.",
  ],
};

export default meta;
