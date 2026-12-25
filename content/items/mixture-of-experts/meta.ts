import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mixture-of-experts",
  title: "Mixture of Experts",
  description:
    "A close-up of one sparse layer deciding who works on each word. A token enters on the left, a dot carries it to the gating box, and one bar per specialist rises to that specialist's share. The one or two tallest win: dots drop onto their tiles, the tiles glow in a primary and a secondary colour, their counters tick, and the dots join at a node before reaching the output chip. A specialist that has used up its room shows a dashed amber tile and lets the token go elsewhere. A switch toggles one or two specialists per token and the active size in the header follows; pointing at or tabbing to any token or specialist freezes the story on it, and a balance bar sums up how evenly the work was spread.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Model architecture pages", "Lessons on why big models stay cheap to run", "Explaining gating, capacity and balance", "Docs beside a model card"],
  examples: [
    { title: "Mixture of Experts", controls: ["Capacity", "Tight (1×) Roomy (1.5×) No limit", "Speed", "0.5× 1× 2×"], registry: ["mixture-of-experts", "segmented-control"] },
    { title: "Code tokens, top 1", controls: [], registry: ["mixture-of-experts"] },
    { title: "Edge cases", controls: ["Case", "Two experts Twelve experts Paused No tokens"], registry: ["mixture-of-experts", "segmented-control"] },
  ],
  registry: ["mixture-of-experts"],
  props: [
    {
      rows: [
        { name: "Sample data", type: "-", description: "The sample shows only while none of tokens, experts or parameters is given. Pass one, and what is missing is left out. Experts are then numbered from the scores of your tokens, and there is no figure for active weights without parameters." },
        { name: "tokens", type: "{ text, scores? }[]", default: "a fifteen-token sentence about a release", description: "Words in order, leading spaces kept. scores gives each specialist's weight in the same order as experts; any values of zero or more are rescaled. Tokens left without weights get made-up ones, always the same for the same text; pass scores to show a real model." },
        { name: "experts", type: "{ name, handles?, icon? }[]", default: "eight sample specialists", description: "Between two and twelve. handles is the one-line note shown while a specialist is inspected; icon replaces the name on narrow cards, with the initial as a fallback." },
        { name: "topK / defaultTopK / onTopKChange", type: "1 | 2", default: "2", description: "Specialists per token. Changing it recomputes the routes and starts again from the first word." },
        { name: "parameters", type: "{ total, shared, perExpert }", default: "{ total: 480, shared: 6, perExpert: 14 }", description: "In billions. Active size = shared + topK × perExpert, which is 20B or 34B in the sample. Those sizes are invented; cite the source if you show a real model." },
        { name: "capacityFactor", type: "number", default: "1", description: "Room for each specialist relative to a perfectly even split of the work; ceil(factor × tokens × topK ÷ experts). When a winner is full it is skipped, and a token whose winners are all full passes through untouched. Infinity removes the limit." },
        { name: "speed", type: "number", default: "1", description: "Pace multiplier; about 2.5 seconds per word at 1, frozen at 0." },
        { name: "paused / defaultPaused / onPausedChange", type: "boolean", default: "false", description: "State of the play button, controlled or not." },
        { name: "loop", type: "boolean", default: "true", description: "Begins again after the closing summary. Never repeats under reduced motion, where the button becomes Replay." },
        { name: "onRoute", type: "(route) => void", description: "Called as a word leaves the gate: { index, token, scores, experts (best first), weights (shares among those that took it), dropped, loads }." },
        { name: "label", type: "string", default: '"Mixture of experts routing"', description: "Name of the group for assistive technology." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer card. --su-moe-first and --su-moe-second set the two winner colours." },
      ],
    },
  ],
  handles: [
    "Works out every route, counter and skip for the whole sentence before playing, once per setting, with plain arithmetic",
    "Draws the joining lines from where the boxes really sit on the page, so they stay attached at any width and after fonts load",
    "Animates the dots from one requestAnimationFrame loop that only edits SVG attributes; React renders on phase changes alone, and the loop sleeps offscreen, in background tabs, while paused and while something is inspected",
    "Lays the story out horizontally from a 600px container, with named tiles; narrower cards stack it vertically with upright bars over icon tiles",
    "Never relies on colour alone: the winners are ordered and labelled, and a full specialist shows a warning icon, a dashed outline and the word full",
  ],
  states: [
    { state: "Word arrives", moves: "The input chip fades in, dropping 4px", timing: "180ms" },
    { state: "To the gate", moves: "A dot with a short tail glides into the gating box", timing: "340ms, ease in-out" },
    { state: "Shares", moves: "Each bar grows to its share; the winners take their colours", timing: "420ms, ease out" },
    { state: "To the specialists", moves: "Dots fall onto the winning tiles, which glow while their counters tick", timing: "440ms; 420ms tick" },
    { state: "Combine", moves: "Dots curve into the joining node and on to the output chip, which gains coloured pips", timing: "440ms" },
    { state: "Inspect or pin", moves: "Time stops where it is and the readout switches to that word or specialist", timing: "immediate" },
    { state: "Reduced motion", moves: "Opens on the summary; Replay places each word's result directly, one per beat, then stops", timing: "1.6s per word, no travel" },
  ],
  worksWith: [
    { slug: "model-card", title: "Model Card", note: "Lists one model's numbers; this diagram explains why its active size is small." },
    { slug: "speculative-decoding", title: "Speculative Decoding", note: "A different speed trick: a small model guesses ahead for a big one." },
    { slug: "token-alternatives", title: "Token Alternatives", note: "The words a model almost chose, one token at a time." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Lines, bars and dots are decorative and hidden. Every word in the sentence is a button whose name gives its winners with their shares and any skip; every specialist tile is a button whose name gives its token count, a warning once it has no room left, and whether it is the first or second choice for the word on screen. Each row takes one Tab stop and moves with the arrow keys, Home and End. Enter or Space pins; Escape lets go.",
        "Animated numbers are hidden in favour of text such as \"34B of 480B parameters active per token\". Pausing, resuming, pinning, switching between one and two specialists and replaying are announced politely; automatic playback is not.",
      ],
    },
    {
      title: "Weights and sizes",
      paragraphs: [
        "One-word specialist names read best, and custom specialists need an icon for narrow cards. A capacity factor of 1.5 or more avoids skips entirely. The default specialties, weights and sizes are invented for teaching; label them as such on the page.",
      ],
    },
  ],
  whenToUse: [
    "Explaining the low cost per token of a sparse model: just one or two experts do work for each token, and the readout of active parameters puts a number on it.",
    "Teaching how a gate picks winners, blends their outputs and copes with uneven demand, using sample or real weights.",
  ],
  whenNotToUse: [
    "Picking which model serves a request in your product: use [Model Router](/docs/model-router).",
    "Looking at the probabilities behind each generated word: use [Token Alternatives](/docs/token-alternatives).",
    "Explaining the draft-and-check speed trick: use [Speculative Decoding](/docs/speculative-decoding).",
  ],
};

export default meta;
