import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-signalpost-landing",
  title: "Signalpost Landing",
  description: "An editorial landing page for a creator launch network, light or dark. Type your website and the live dispatch card builds a lineup with rates you can lock, a three-step workflow walks brief, lineup and wave on a dark stage, pixel edges dissolve one section into the next, a launch intensity dial and a buyer-role audit size the wave, a fanned deck of creator cards filters by channel, and the price follows a voices slider before an ultramarine close.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A creator, influencer or launch network page",
    "A hero form that personalises the whole page with the visitor's domain",
    "A step-by-step workflow with a live panel per step",
    "A marketplace roster shown as a fanned card deck",
    "A brand-swappable template in light and dark",
  ],
  examples: [{ title: "Signalpost Landing", controls: [], registry: ["template-signalpost-landing"] }],
  registry: ["template-signalpost-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page. Dark turns the paper to ink with a blue glow behind the dispatch card; the closing stays ultramarine." },
        { name: "brand", type: "string", default: "\"crier\"", description: "Wordmark in the header and the footer." },
        { name: "domain", type: "string", default: "\"lumenpad.dev\"", description: "The product the demo lineup is built for, until the visitor types their own website in the hero." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "signalpost-landing.tsx", description: "Every word, the nav, the logo row, the workflow steps and the footer, at the top of the file. The roster is CREATORS, the launch waves WAVES and the buyer roles AUDIENCE, just below it." },
        { name: "cleanDomain, lineupTotals, wavePrice, INTENSITIES, pixelEdge", type: "signalpost-landing-utils.ts", description: "A typed website as a bare domain, the lineup's spend and reach, the price of a wave, the four launch intensities and the seeded cells of a pixel edge." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: header, hero with the website form and the live dispatch card, a drifting logo row, the workflow on a dark stage, velocity cards, the roster deck, pricing and an ultramarine close.",
    "Keeps one shared state: the typed domain renames the lineup everywhere; the voices locked on the dispatch card are the ones approved in step 02, marked In lineup in the deck and counted in the closing.",
    "Switches the workflow panel between Brief, Lineup and Wave as vertical tabs with arrow keys; Counter marks an offer sent and the wave can be armed.",
    "Fans eight creator cards on desktop and turns them into a snap-scrolling row on a phone; a channel filter re-fans the deck.",
    "Draws the pixel edges between sections from a seeded generator, so they match on the server and in the browser.",
  ],
  states: [
    { state: "First render", moves: "Everything is in place and nothing plays", timing: "none" },
    { state: "Build lineup", moves: "The page scrolls to the workflow on the Brief step, named for the typed domain", timing: "smooth scroll" },
    { state: "Workflow step", moves: "The panel's body slides up into place", timing: "360ms, ease-out" },
    { state: "Pick a card", moves: "The card lifts out of the fan and straightens", timing: "320ms, ease-out" },
    { state: "Logo row", moves: "Drifts left while on screen; hovering pauses it", timing: "48s a loop" },
    { state: "Reduced motion or ?still=1", moves: "The logo row holds still and every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "site-header", title: "Site Header", note: "Installed with it. The sticky header." },
    { slug: "slider", title: "Slider", note: "Installed with it. Creators in your wave." },
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. The channel filter and the plan switch." },
  ],
  notes: [],
  whenToUse: [
    "A launch page for a marketplace of creators or partners, where the visitor's own domain makes the lineup feel built for them.",
    "An editorial, serif-led page that still shows a working product: lock voices, approve a lineup, arm a wave.",
  ],
  whenNotToUse: [
    "A developer access or API key product: use [Agent Badge Landing](/docs/template-agent-badge-landing).",
    "A whole agent runtime with deploys, traces and guardrails: use [Platform Landing](/docs/template-platform-landing).",
  ],
};

export default meta;
