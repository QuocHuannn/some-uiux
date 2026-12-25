import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prompt-cache",
  title: "Prompt Cache",
  description:
    "A worked example of why keeping the start of a prompt identical pays off. Up to four calls are drawn as stacked bars made of the same coloured blocks (tools, instructions, reference material, history) followed by that call's own question. Call one has to read every block, so a fill crawls across the whole bar; then the blocks lift out and settle in a store on the side, whose timer ring fills up. The next calls find their blocks already stored: the blocks turn pale with one quick shine, just the question gets read, and the tokens, price and wait shown on each row drop compared with the row before. An edit button changes one block for the next call, so the match ends at that block, an amber tick marks where, and everything after it is stored again. Between calls the ring empties on a sped-up clock until the store expires, while two totals keep score of the money and time saved.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["API docs about caching", "Pricing and usage pages", "Onboarding on how to order a prompt", "Articles about latency and cost"],
  examples: [
    { title: "Prompt Cache", controls: ["Cache lifetime", "5 minutes 40 seconds", "Speed", "0.5× 1× 2×"], registry: ["prompt-cache", "segmented-control"] },
    { title: "Coding assistant", controls: [], registry: ["prompt-cache"] },
    { title: "Edge cases", controls: ["Case", "Expires between requests One request, no edit Waits for play"], registry: ["prompt-cache", "segmented-control"] },
  ],
  registry: ["prompt-cache"],
  props: [
    {
      rows: [
        { name: "Sample data", type: "-", description: "The sample shows only while none of segments, requests, model or firstToken is given. Pass one, and what is missing is left out: no costs without model, no waits without firstToken, and no round without both segments and requests." },
        { name: "segments", type: "{ id, label, tokens, color? }[]", default: "five blocks of an outdoor shop assistant, 32.7K tokens", description: "The repeated opening of every call, in order. The store matches from the first block onward and stops at the first change, so keep the steadiest blocks first. Colours come from the chart series unless given. Bars are drawn on a square-root scale and the legend prints the true counts." },
        { name: "requests", type: "{ message?, tokens, gap? }[]", default: "four shopper questions, 18 to 61 s apart", description: "At most four calls per round. tokens is the length of the call's own question, never stored; gap is how many pretend seconds passed since the call before; message appears in that row's spoken summary and in onRequest." },
        { name: "model", type: "{ name, mark?, inputPrice, cacheWritePrice, cacheReadPrice }", default: "Lumen 4 Pro at $3.00, $3.75, $0.30", description: "The heading's model line and the per-million-token prices behind every figure. The defaults are sample prices. Beside your own data without a model, no cost is shown and the costs in onRequest are 0. Set cacheWritePrice equal to inputPrice for a provider that charges nothing extra to store." },
        { name: "ttl", type: "number", default: "300", description: "How long the cache survives without use, in seconds. Each read restarts the countdown; a request after it runs out writes the prefix again." },
        { name: "changeSegment", type: "string | null", default: '"rules"', description: "Which block the edit button changes for the coming call; null removes the button." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Runs while on screen. Under reduced motion the first frame is a completed round, and nothing moves until play or Send." },
        { name: "loop", type: "boolean", default: "true", description: "After the store expires, a new round begins. When false the card halts on Expired and Play begins a new round." },
        { name: "speed", type: "number", default: "1", description: "Scales the pretend clock, the fills and the flight; 0 freezes everything." },
        { name: "firstToken", type: "({ processed, cached }) => number", default: "0.38 + processed / 36000 + cached / 450000", description: "Wait, in seconds, until the first word of the answer. The sample uses this made-up formula, exported as defaultFirstToken. Beside your own data pass one built on measured numbers; without it no wait is shown and the waits in onRequest are 0." },
        { name: "onRequest / onExpire", type: "(result) => void / () => void", description: "onRequest gets a result per settled request: its outcome (kind: write, hit or partial), timing (time, firstToken, uncachedFirstToken), token counts (cachedTokens, writtenTokens, processedTokens), costs (cost, uncachedCost), where matching stopped (breakAt), the flags changed and cold, plus index and message. onExpire fires when the cache runs out." },
        { name: "messageLabel / title", type: "string", default: '"Latest turn" / "Prompt cache"', description: "Legend name of the per-call question, and the heading (part of the group name too)." },
        { name: "className / style", type: "string / CSSProperties", description: "Applied to the outer card." },
      ],
    },
  ],
  handles: [
    "Derives every price, token count and wait from the props, so the first call honestly costs more than an unstored one and the totals admit it until enough cheap reads catch up",
    "Fills unread blocks at one constant speed, so a big handbook visibly takes longer than a short question, while stored blocks get a single shine",
    "Flies the newly stored part of the prompt from its row into the store, so storing reads as moving data rather than a colour swap",
    "Runs the ring and the countdown from one requestAnimationFrame clock that writes straight to the page; React re-renders only when an event happens, and pausing freezes the clock and the fills together",
    "Puts the store beside the calls from a 660px container and above them on narrower cards, with the three figures on a shared grid so they line up row to row",
  ],
  states: [
    { state: "Full read", moves: "A fill crosses every block at a steady rate", timing: "1.5s, linear" },
    { state: "Store", moves: "The new part lifts out and lands in the store; its blocks settle and the stored count ticks", timing: "460ms, ease out" },
    { state: "Stored read", moves: "The blocks go pale and a single shine passes; only the question fills", timing: "900ms" },
    { state: "Partial match", moves: "An amber tick rises where matching stops; the store drops what follows before rewriting it", timing: "280ms tick" },
    { state: "Figures", moves: "Tokens, price and wait count from the previous row's values", timing: "420ms" },
    { state: "Idle", moves: "The ring empties on the fast clock until Expired", timing: "about 2.6s" },
    { state: "Reduced motion", moves: "Opens on a completed round; play and Send change values directly", timing: "0ms" },
  ],
  worksWith: [
    { slug: "context-window", title: "Context Window", note: "Shows how much of a model's memory a chat uses; the stored opening counts towards it." },
    { slug: "cost-meter", title: "Cost Meter", note: "Tracks a live run's spend; this card explains why repeat calls spend less." },
    { slug: "usage-meter", title: "Usage Meter", note: "Puts real spend against a plan, a good neighbour for actual hit rates." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a group whose name marks it as a simulation, and for the sample that its prices are samples too. Each call is a list item read as one sentence covering its time, question, result, tokens taken from the store, tokens read, price and wait. Bars and ticking digits are decorative.",
        "Results are spelled out next to an icon, and stored blocks wear an outline as well as a lighter fill, so nothing depends on colour. The store's state is written in words (Empty, Writing, Reading, a countdown such as \"Expires in 3:41\", Expired). Send, the edit button, pause and reset are announced politely; automatic playback says nothing. The edit button keeps its name and reports its state with aria-pressed. Buttons that are briefly unavailable stay focusable with aria-disabled.",
      ],
    },
    {
      title: "Prices and order",
      paragraphs: [
        "Order the blocks the way a real prompt is built: tools and instructions, then reference material, then the running chat. Pass your provider's current prices. Waits show only when you supply firstToken; the sample's are invented.",
      ],
    },
  ],
  whenToUse: [
    "Docs and articles on keeping the start of a prompt unchanged so later calls cost less and answer sooner, and on why the order of its parts matters.",
    "Pricing or usage pages that show how storing, reading and expiry each move the bill.",
  ],
  whenNotToUse: [
    "Showing how much of the window a chat already fills: use [Context Window](/docs/context-window).",
    "Charting real spend over time or against a plan: use [Usage Meter](/docs/usage-meter) or a chart; this card runs a pretend clock.",
    "Helping someone pick a model: use [Model Picker](/docs/model-picker).",
  ],
};

export default meta;
