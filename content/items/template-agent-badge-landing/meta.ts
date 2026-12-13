import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-agent-badge-landing",
  title: "Agent Badge Landing",
  description: "A pegboard landing page for access control for AI agents, light or dark. The hero badge hangs next to a printed turnstile log: toggle its scopes and Run again replays the agent's calls one by one. One API call prints a badge from two sliders, a call outside the scopes asks for a one-time pass, Pull takes a badge off the wall, every check is written down in order, and the price is per badge on the wall.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "An agent identity, permissions or API key product page",
    "A hero you can operate: scopes that change what the next run lets through",
    "An SDK page with code that follows two sliders",
    "Per-unit pricing on a slider",
    "A brand-swappable template in light and dark",
  ],
  examples: [{ title: "Agent Badge Landing", controls: [], registry: ["template-agent-badge-landing"] }],
  registry: ["template-agent-badge-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page. Dark turns the pegboard to walnut under a warm lamp; the paper logs stay cream." },
        { name: "brand", type: "string", default: "\"Lanyard\"", description: "Name in the header, on every badge's issuer band, in the code and the footer." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "agent-badge-landing.tsx", description: "Every word, the issuer, the agent and its scopes, the logo wall and the footer, at the top of the file. The calls a run makes are CALLS and the badges on the wall are WALL, just below it." },
        { name: "runChecks, monthlyPrice, issueCode, wallAt", type: "agent-badge-landing-utils.ts", description: "Which calls a badge lets through, the price of a wall of badges, the TypeScript or curl that issues a badge, and the logo wall after n swaps." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: header, the badge and the turnstile on a pegboard, a logo wall, Print a badge, the turnstile's ask, the wall of badges, the check log, the price and a closing peg.",
    "Keeps one shared state: the scopes toggled on the hero badge decide what the turnstile lets in below; passes granted, calls kept out and badges pulled are written into the check log; the closing badge is the hero badge back on its peg.",
    "Replays a run one check every 600ms with IN and OUT stamps, and ends the badge on the last call turned away.",
    "Writes the issue call in TypeScript or curl from the Expires in and Spend cap sliders, and draws the badge they make.",
    "Draws the pegboard, its holes and the J hooks in CSS and SVG, so there are no photos to replace.",
  ],
  states: [
    { state: "First render", moves: "The last run is on the paper and nothing plays", timing: "none" },
    { state: "Run again", moves: "The paper clears, then one check is stamped in every 600ms", timing: "600ms a check, ease-out" },
    { state: "Allow once or Keep out", moves: "The call's row turns, the next ask slides in and a line lands in the log", timing: "short, ease-out" },
    { state: "Pull", moves: "The badge drops a little and fades to its dashed outline", timing: "short, ease-out" },
    { state: "Logo wall", moves: "One name swaps every 2.6s while on screen; Pause stops it", timing: "520ms blur-in" },
    { state: "Reduced motion or ?still=1", moves: "A run finishes at once and the logo wall holds still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-badge", title: "Agent Badge", note: "Installed with it. Every badge on the page." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "Installed with it. The turnstile's ask for a one-time pass." },
    { slug: "code-block", title: "Code Block", note: "Installed with it. The issue call, with Wrap and Copy." },
    { slug: "slider", title: "Slider", note: "Installed with it. Expires in, Spend cap and the badge count." },
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. The language tabs and the log filter." },
  ],
  notes: [],
  whenToUse: [
    "A launch page for agent access, permissions or scoped API keys, where the visitor toggles what an agent may do and watches the next run obey it.",
    "A developer product page that pairs a code sample with the object it creates, both driven by the same controls.",
  ],
  whenNotToUse: [
    "A page for a whole agent runtime with deploys, traces and guardrails: use [Platform Landing](/docs/template-platform-landing).",
    "A marketing page for a creator or launch network: use [Signalpost Landing](/docs/template-signalpost-landing).",
  ],
};

export default meta;
