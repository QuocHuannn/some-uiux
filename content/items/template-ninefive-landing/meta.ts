import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-ninefive-landing",
  title: "Agent Office Landing",
  description: "A landing page for a workspace where a team's agents keep office hours on one isometric floor, light or dark. A departures board lists who is at their desk and walks you to them; the floor pins while the scroll walks room to room and each room asks one call that changes the next; the approval desk sorts the morning's requests by a limit you set; a sign-in sheet scrubs the handoffs; desks are leased one by one; and a tour books at nine.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A launch page for a multi-agent workspace or agent ops product",
    "Showing agents at work, handing off and waiting for a person",
    "A scroll-told product walk with choices that carry forward",
    "Approval limits and per-agent pricing",
    "A brand-swappable template in light and dark",
  ],
  examples: [
    {
      title: "Agent Office Landing",
      controls: [],
      registry: ["template-ninefive-landing"],
    },
  ],
  registry: ["template-ninefive-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page. The office floor follows the theme; the board, the desk card, the log card and the lobby stay ink." },
        { name: "brand", type: "string", default: "\"Ninebell\"", description: "Name in the header, the departures board and the footer." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "ninefive-landing.tsx", description: "Every word, the rooms, the agents, the walk's stops and their choices, the desk's requests, the lease and the tour slots, at the top of the file." },
        { name: "sortDesk, handoffAt, leaseFor, clock", type: "ninefive-landing-utils.ts", description: "The desk's requests under a limit, the handoff signed in at a moment, a month for a number of desks, and minutes after nine as a clock." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: header, the hero with a departures board and the live floor, the pinned walk, the approval desk, the sign-in sheet, the lease, the tour booking and the footer.",
    "Walks you to a room from the board: each row scrolls the pinned walk to that room's stop.",
    "Carries the walk forward: merge or keep, ship behind a flag or wait, refund or credit change what the next rooms show, the chips across the top, the board, the desk queue and the last line of the sign-in sheet.",
    "Sorts the desk by a limit: everything under it went through and is logged, everything over it waits with its total, and the refund you decided on the walk shows as approved or denied.",
    "Scrubs the morning on a slider or from the list, and prices desks with the first three free.",
  ],
  states: [
    { state: "First render", moves: "The floor is drawn with its bubbles and nothing plays", timing: "none" },
    { state: "Scroll through the walk", moves: "The floor pins and the camera holds on a room, then pans to the next; agents walk with the change", timing: "follows the scroll" },
    { state: "Pick or decide", moves: "The result rises in under the choice; the chips, the board and the sheet update", timing: "short, ease-out" },
    { state: "Move a slider", moves: "Numbers roll like an odometer; desk tiles and badges change colour", timing: "travel tier" },
    { state: "Reduced motion, phones, short screens or ?still=1", moves: "The walk becomes the whole floor with its stops as cards, with the same choices", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-office", title: "Agent Office", note: "Installed with it. The live floor in the hero." },
    { slug: "office-walkthrough", title: "Office Walkthrough", note: "Installed with it. The pinned walk, room by room." },
    { slug: "slider", title: "Slider", note: "Installed with it. The desk limit, the morning and the desks." },
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. The tour's day and time." },
  ],
  notes: [],
  whenToUse: [
    "A launch page for a product that runs several agents for a team, where showing them working, handing off and asking for a yes is the pitch.",
    "A page that should let the visitor make a few calls on the way and see them carried through to the end.",
  ],
  whenNotToUse: [
    "A single-agent product with an approval step: use [Analyst Archive Landing](/docs/template-casebook-landing).",
    "A product analytics page with charts up front: use [Analytics Landing](/docs/template-analytics-landing).",
  ],
};

export default meta;
