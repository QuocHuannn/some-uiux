import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-catalogue-landing",
  title: "Catalogue Landing",
  description: "A landing page for a made-up card catalogue of a team's decisions, on a photographed cabinet: ask in the hero and the matching index cards stand up, turn the first one over for the call it came from, pull a drawer by kind, let an agent read the same cards over MCP and scrub the year to see which decisions were replaced. Light and dark.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A knowledge or search product that people and agents both read",
    "A decision log or team memory product page",
    "An MCP launch page where the agent cites the same records",
    "A warm, photographed brand page in light and dark",
  ],
  examples: [{ title: "Catalogue Landing", controls: [], registry: ["template-catalogue-landing"] }],
  registry: ["template-catalogue-landing"],
  props: [
    {
      rows: [
        { name: "brand", type: "string", default: "\"Shelfmark\"", description: "Name in the header, the footer and the giant closing wordmark." },
        { name: "accent", type: "string", default: "index-tab blue", description: "The one accent: the tab on the card that holds the answer, cited cards and kickers. On walnut a lighter blue from CONFIG.accentNight." },
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "Follows the host page's theme, or keeps one. The cabinet photo has a birch and a walnut version." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "Data", type: "constants in the files", description: "CONFIG (copy, colours) in the page; the cards, kinds, sample questions and answers in catalogue-landing-utils. Demo text, avatars and generated photos only." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page on one photographed card catalogue: birch by day, walnut by night, typewritten index cards and one index-tab blue for the card that holds the answer.",
    "Picks the cards from the question asked at the cabinet (a sample one or your own): the first is opened and turned over for the call it came from, with who was in the room.",
    "Pulls a drawer by kind (decisions, promises, calls, specs, incidents, contracts) and fans its cards on hover.",
    "Shows an agent asking the same question over MCP: it waits for you to allow its read scope, then cites the same cards.",
    "Scrubs the year on a date strip and greys out the cards a newer decision replaced.",
    "Holds the sample search still on its first question under reduced motion and ?still=1.",
  ],
  states: [
    { state: "First render", moves: "Objects pop into the headline once", timing: "one pass" },
    { state: "Sample questions", moves: "The question types itself and its cards rise in; Pause stops it", timing: "typing, then a stagger" },
    { state: "Turn a card", moves: "The card flips to its back", timing: "420ms" },
    { state: "Reduced motion or ?still=1", moves: "The first question holds still, cards stand without motion", timing: "0ms" },
  ],
  worksWith: [
    { slug: "typed-search-demo", title: "Typed Search Demo", note: "Installed with it. The cabinet search that types its sample questions." },
    { slug: "inline-object-headline", title: "Inline Object Headline", note: "Installed with it. The drawer photo inside the hero line." },
    { slug: "tool-call-card", title: "Tool Call Card", note: "Installed with it. The agent's MCP call." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "Installed with it. Allowing the agent's read scope." },
  ],
  notes: [],
  whenToUse: [
    "Launching a knowledge or search product that people and their agents both read: the visitor asks in the hero, then an agent asks the same question over MCP and cites the same cards.",
    "A warm page on a photographed object, with one accent colour and drawers by kind.",
  ],
  whenNotToUse: ["Meeting transcripts that turn into tasks: use [Meeting Notes Landing](/docs/template-meeting-notes-landing).", "Analytics answered as charts: use [Analytics Landing](/docs/template-analytics-landing)."],
};

export default meta;
