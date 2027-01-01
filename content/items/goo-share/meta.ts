import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "goo-share",
  title: "Goo Share",
  description:
    "Shares of a total as glowing drops that cling to each other. Point at a row and its drop pulls free of the rest. Take hold of a drop and it stretches like honey until you let go. When the numbers change, mass leaves the drops that shrink and runs into the ones that grow. The area of every drop is its share, and a real list beside it carries each name, value and percentage.",
  section: "Components",
  category: "Data display",
  usedFor: ["A mix that shifts: power sources over a day, traffic by channel, seats by party", "Votes that come in while people watch", "One figure on a landing page or in a yearly review that should be played with"],
  examples: [
    { title: "Goo Share", controls: ["Time of day", "06:00 12:00 18:00 00:00"], registry: ["goo-share"] },
    { title: "Votes come in", controls: ["Plum and rye", "Lemon curd", "Pistachio", "Start again"], registry: ["goo-share"] },
    { title: "Any shares", controls: ["Parts", "Eight Ten Tiny ones Equal Only one None", "German numbers"], registry: ["goo-share"] },
  ],
  registry: ["goo-share"],
  props: [
    {
      rows: [
        { name: "data", type: "{ key, label, value, color? }[]", default: "required", description: "The parts, in the order of the list, up to 8 of them. With nine or more, the first seven stay and the others are poured together into one. A drop follows its key when the data changes. Zero, negative and missing values hold nothing and read 0%. An empty list, or a total of zero, shows the empty ring." },
        { name: "label", type: "string", default: "required", description: "What the whole is. It names the chart for screen readers; write a visible title yourself." },
        { name: "unit / format", type: "string / (value, item) => string", default: "- / the locale's number", description: "How an amount is written in the list. Without format, amounts from a trillion on are written short, such as 1.2T." },
        { name: "locale", type: "string", default: '"en-US"', description: "Locale of amounts and percentages. It is never taken from the machine, so the server and the browser write the same text." },
        { name: "decimals", type: "number", default: "0", description: "Decimal places of the percentages, 0 to 3. They are rounded by largest remainder, so they always add up to 100. A part that is there but rounds to nothing reads <1%." },
        { name: "activeKey / defaultActiveKey / onActiveChange", type: "string | null", description: "The part that is held apart, controlled or not. A press on its row or its drop pins and unpins it." },
        { name: "draggable", type: "boolean", default: "true", description: "Drops can be dragged. Dragging is play: it never changes a value." },
        { name: "marks", type: "boolean", default: "true", description: "Percentages on the drops that have room for them. The ink is near black or white, whichever can be read on the drop's colour." },
        { name: "restLabel", type: "string", default: '"Other"', description: "Name of the last part when there are more than eight." },
        { name: "empty", type: "ReactNode", default: '"No data"', description: "Shown in the ring while there is nothing to share out." },
        { name: "stageClassName / className", type: "string", description: "Classes for the drawing, such as a height, and for the whole. From 560px of room the list stands beside the drawing, below that under it." },
      ],
    },
  ],
  handles: [
    "Keeps the whole whole: while mass is on its way, drops, beads and threads together still hold exactly 100%.",
    "Draws true areas: with the joints counted in, each drop covers its share of the picture to within a percentage point.",
    "Takes its colours from the theme's chart colours, with mixes of them for parts five to seven, in light and dark.",
    "Changes its mind in the middle: new numbers while beads are flying are planned from what each drop holds at that moment.",
    "Stops drawing once the goo lies still, off screen and in a hidden tab, and gives its graphics context back when it is far away.",
    "Hands the keyboard's focus to the next row when new data takes the focused one away.",
    "Draws the same drops as SVG where there is no WebGL2 or the graphics context is lost.",
  ],
  states: [
    { state: "First on screen", moves: "The drops swell up and press together", timing: "about 1.5s" },
    { state: "Point at, focus or pin a row", moves: "Its drop pulls a thread, tears free and stands apart; the others step back", timing: "about 1s" },
    { state: "Drag a drop", moves: "It stays on its neighbours by threads, and springs back when you let go or press Escape", timing: "follows the hand" },
    { state: "New numbers", moves: "Beads of mass run from drops that shrink to drops that grow; the drops count along", timing: "1 to 2s" },
    { state: "No data", moves: "The drops dry up and a ring the size of the whole is left", timing: "about 0.7s" },
    { state: "Reduced motion", moves: "Everything lies in its final place at once; reading a row only dims the others, and nothing can be dragged", timing: "none" },
  ],
  worksWith: [
    { slug: "waffle-chart", title: "Waffle Chart", note: "For shares people should be able to count." },
    { slug: "share-bar", title: "Share Bar", note: "For shares that are compared closely, in one line." },
    { slug: "chart", title: "Chart", note: "A donut, where the chart should stay in the background." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The list is the chart. Each row is a button that reads its name, amount and percentage, and says whether it is pinned. Tab walks the rows, Enter or Space pins one, Escape lets it go. The drawing is hidden from screen readers and has nothing the list does not have.",
        "Colour is never the only link between a drop and its row: reading one lights up the other, and the larger drops carry their percentage.",
        "On a touch screen a finger that moves up or down scrolls the page, also over a drop; a drag starts sideways.",
      ],
    },
  ],
  whenToUse: ["Two to six parts of one whole, where the change between two states is the story.", "A single chart with room around it."],
  whenNotToUse: ["Close comparisons: people read lengths better than areas. Use [Share Bar](/docs/share-bar).", "Several in one dashboard: each uses its own graphics context.", "Many small parts: a drop under about 4% has no number on it, and the eye cannot rank it. Use a list or a [Chart](/docs/chart).", "Values that do not add up to a whole."],
};

export default meta;
