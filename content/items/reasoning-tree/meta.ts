import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reasoning-tree",
  title: "Reasoning Tree",
  description:
    "Shows a model exploring several lines of thought before settling on one. From a single question, a few ideas branch out. Every idea gets a rating bar and a number that ticks up; the ones that rate poorly turn grey and their links shrink back, while the best few grow ideas of their own, three levels deep at most. Once the search runs out of levels, the route from the question to the strongest final idea lights up link by link and that idea gains a check. A beam control from 1 to 3 sets how many ideas survive each level: at 1 the search is greedy and stops at a decent plan, at 2 it finds the better one hiding under a weaker first idea. The ratings are invented for the example.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Explaining tree-of-thought and beam search", "Docs on spending more compute at answer time", "Showing greedy versus wider search", "Recapping how an agent compared plans"],
  examples: [
    { title: "Reasoning Tree", controls: ["Speed", "0.5× 1× 2×"], registry: ["reasoning-tree", "segmented-control"] },
    { title: "Trip planner", controls: [], registry: ["reasoning-tree"] },
    { title: "Edge cases", controls: ["Case", "One level Long text Waits, beam 3 No controls, repeats"], registry: ["reasoning-tree", "segmented-control"] },
  ],
  registry: ["reasoning-tree"],
  props: [
    {
      rows: [
        { name: "question / questionDetail", type: "string", default: "a cloud cost question", description: "The root text (clamped at three lines) and an optional longer version used for the tooltip and the accessible name." },
        { name: "thoughts", type: "{ id?, label, text?, score?, children? }[]", default: "three cost-cutting ideas", description: "First-level ideas, each with up to two levels of children beneath it. label is what the node shows; text is the full sentence; score is a rating between 0 and 0.99. Anything nested deeper than three levels is ignored." },
        { name: "beamWidth / defaultBeamWidth / onBeamWidthChange", type: "number", default: "2", description: "Ideas kept per level, between 1 and 3. Changing it recomputes the search and plays it from the top." },
        { name: "seed", type: "number", default: "7", description: "Used to invent ratings for ideas that have none; the same tree with the same seed always behaves identically." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Starts the first time the tree comes into view, unless the reader already used a control. Reduced motion shows the finished search instead." },
        { name: "loop", type: "boolean", default: "false", description: "Runs the search again four seconds after it ends, unless paused." },
        { name: "speed", type: "number", default: "1", description: "Pace multiplier; a three-level search lasts roughly seven seconds at 1, and 0 freezes it." },
        { name: "controls", type: "boolean", default: "true", description: "Hides the footer (playback buttons and beam control) when false." },
        { name: "model", type: "{ name; mark? } | null", default: 'for the sample, { name: "Lumen 4 Pro" }', description: "Named in the header ahead of the title; null drops it." },
        { name: "title", type: "string", default: '"Branch search"', description: "Header text, also used in the group name." },
        { name: "onAnswer", type: "({ answer, path, beamWidth }) => void", description: "Runs when a search finishes, receiving the winning thought, the route to it starting at depth 1, and the beam width used." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer card. --su-reasoning-tree-accent recolours surviving ideas and the winning route; the final idea is always green with a check." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of question, questionDetail or thoughts is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Computes the whole search up front as a pure function of the tree and the beam setting, then plays it back one event at a time",
    "Shows four columns (question plus three levels, each heading counting its survivors) on cards 670px and wider, and an indented list joined by elbow lines on narrower ones",
    "Holds the tree's full height from the first frame so the card never grows mid-search; in the list layout, each newly added line slides the lines beneath it down",
    "Ticks each rating with the kit odometer in step with its bar",
    "Treats the tree as a single Tab stop with arrow-key movement, falls back to the question if the focused idea disappears, and shows the full sentence in a tooltip beside whichever idea is focused or hovered",
  ],
  states: [
    { state: "Branch out", moves: "New ideas fade in a few milliseconds apart as their links grow from the parent", timing: "280ms" },
    { state: "Rate", moves: "Bars extend and numbers tick together", timing: "640ms ease out" },
    { state: "Cut", moves: "Weak ideas grey out and their links shrink back; survivors' bars take the accent", timing: "280ms" },
    { state: "Winning route", moves: "Links light one after another and each idea on the route gains a ring", timing: "about 760ms" },
    { state: "Answer", moves: "The final idea dips once and gets a check", timing: "280ms" },
    { state: "Reduced motion", moves: "Shows the finished search; each step applies immediately", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-loop", title: "Agent Loop", note: "Covers the other half of agent behaviour: calling tools and checking results." },
    { slug: "thinking-state", title: "Thinking State", note: "Follows a real agent's steps live, once this card has explained the idea." },
    { slug: "speculative-decoding", title: "Speculative Decoding", note: "Works at the level of single tokens rather than whole ideas." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Ideas are tree items with their level and position, inside a tree that takes one Tab stop. Up and down move within a column on wide cards, or line by line in the list layout; right goes to the strongest visible child, left to the parent, Home to the question and End to the answer. Each name reads the full thought, then its score once it has one, then where it stands: waiting for a score, scored, kept, cut, on the winning route, or the answer. The answer also carries a check, so state never rests on colour.",
        "A polite live region speaks when you step or pause and when the answer is reached; playback on its own stays silent.",
      ],
    },
    {
      title: "Writing a tree",
      paragraphs: [
        "About three first-level ideas with two children each reads well. To make the beam control meaningful, hide the best final idea under a first-level idea that rates a little lower than its rival, so beam 1 misses it and beam 2 finds it. Tell readers nearby that the scores are made up for the example.",
      ],
    },
  ],
  whenToUse: [
    "Teaching material on tree-of-thought prompting, beam search and other ways of spending extra compute on searching through reasoning steps.",
    "Letting readers compare a greedy search with a wider one by changing the beam width and watching the outcome change.",
  ],
  whenNotToUse: [
    "Following a real agent's steps as they arrive: use [Thinking State](/docs/thinking-state) or [Agent Plan](/docs/agent-plan).",
    "Explaining how an agent calls tools and checks its work: use [Agent Loop](/docs/agent-loop).",
    "Looking at single tokens: use [Speculative Decoding](/docs/speculative-decoding) or [Token Alternatives](/docs/token-alternatives).",
  ],
};

export default meta;
