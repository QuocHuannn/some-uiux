import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "live-visitors",
  title: "Live Visitors",
  description:
    "One tile for who is on the site right now. The visitor count rolls digit by digit, arrivals blink onto a dotted world map (sign-ups with a stronger ring and the city's name for a moment), the most viewed pages re-sort with each bar sized against the top page, and the latest sign-ups and upgrades slide in at the top of a short list. It shows only the data you stream in; Pause holds the current snapshot, and a dropped socket keeps the last data under an amber status.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["A realtime tile on an admin or growth dashboard", "Watching traffic and sign-ups on a launch day", "A live view next to a campaign"],
  examples: [{ title: "Live Visitors", controls: ["Live", "Dropped", "Connecting"], registry: ["live-visitors", "segmented-control"] }],
  registry: ["live-visitors"],
  props: [
    {
      rows: [
        { name: "count", type: "number", description: "How many visitors are here at this moment. Assistive tech gets the plain number in a sentence, not the animated digits." },
        { name: "pages", type: "LivePage[]", description: "{ path, visitors } for pages with readers. The card sorts them, lists the top pageRows with each bar sized against the top page, and glides rows to their new place." },
        { name: "pings", type: "LivePing[]", description: "{ id, lat, lon, strong?, label? }: a rolling window of recent arrivals (5 to 8 seconds). New ids blink in with a ring, removed ids fade out; strong ones get a heavier ring and show label (a city) for 2s." },
        { name: "events", type: "LiveEvent[]", description: "{ id, label, place, country?, time, timeLabel? }, newest first: past-tense labels (\"Created a workspace\"), the place in words, a two-letter country chip, time already phrased (\"now\", \"12s\") and in words for screen readers. No personal data." },
        { name: "connection", type: '"live" | "connecting" | "reconnecting"', default: '"live"', description: "While connecting, grey placeholders hold the layout. While reconnecting, the last numbers stay up and the status dot turns amber." },
        { name: "paused / defaultPaused / onPausedChange", type: "boolean / boolean / (paused) => void", default: "– / false", description: "Pause holds the snapshot shown when it was pressed, whatever keeps arriving; use the callback to pause your subscription too." },
        { name: "pauseButton", type: "boolean", default: "true", description: "Shows the Pause / Resume button; turn it off when your page already has a way to hold the stream." },
        { name: "label", type: "(count) => string", default: '"visitor right now" / "visitors right now"', description: "The phrase that follows the count, such as \"members in the editor\"." },
        { name: "pageRows / eventRows", type: "number", default: "4 / 4", description: "Rows in each list." },
        { name: "title / tag", type: "string", default: '"Live visitors" / –', description: "The card's accessible name, and a small tag beside the status such as \"Demo stream\"." },
      ],
    },
  ],
  handles: [
    "Rolls the count to each new value in fixed-width digits, so the number never jumps sideways",
    "Blinks arrivals onto a dotted world map and fades them out when they leave the window; sign-ups ring harder and show their city for a moment",
    "Keeps the most viewed pages sorted, gliding rows to their new place while the bars ease to the new share",
    "Slides new sign-ups in at the top of the list and drops the oldest",
    "Pauses on demand and holds the snapshot; shows Connecting placeholders and an amber Reconnecting status without hiding the card",
  ],
  states: [
    { state: "Count", moves: "Changed digits roll up or down, right to left", timing: "280ms" },
    { state: "Arrival", moves: "The dot grows in and one ring spreads and fades; a sign-up's city tag fades in and out", timing: "240ms, ring 900ms, tag 2s" },
    { state: "Leaving dot", moves: "Fades out", timing: "400ms" },
    { state: "Pages re-sort", moves: "Rows glide to their new place; bars ease to the new width", timing: "410ms spring / 300ms" },
    { state: "New sign-up", moves: "The row grows in at the top", timing: "410ms" },
    { state: "Live dot", moves: "A soft pulse while live and on screen", timing: "1.6s loop" },
    { state: "Reduced motion", moves: "No rolls, rings, glides or pulse; every update still lands", timing: "instant" },
  ],
  worksWith: [
    { slug: "dotted-map", title: "Dotted Map", note: "The full map with markers, arcs and tooltips." },
    { slug: "realtime-stream", title: "Realtime Stream", note: "One live measure over time." },
    { slug: "bar-list", title: "Bar List", note: "A longer ranked list of pages or sources." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its title. The number is spoken once, as a sentence (\"74 visitors right now\"); count changes, arrivals and new rows are not announced, so a screen reader is not flooded. A polite status confirms Pause and Resume.",
        "Pause is a toggle button (aria-pressed) whose name says what it will do. The status is a dot with a word (Live, Paused, Connecting, Reconnecting), never colour alone. Each sign-up is one sentence for screen readers, with the place and the time in words; the country chip is decorative, and so is the map, whose content is in the lists.",
      ],
    },
  ],
  whenToUse: ["A realtime view of visitors and conversions on a dashboard or launch page."],
  whenNotToUse: ["Longer-range traffic history belongs in a chart such as [Area Trend Card](/docs/area-trend-card).", "Exact geography or per-country numbers: use [Choropleth Explorer](/docs/choropleth-explorer) or a table."],
};

export default meta;
