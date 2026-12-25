import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "response-stats",
  title: "Response Stats",
  description: "A stats strip under one assistant message for one model call: which model answered and how the call went, time to first token, speed with a sparkline, output tokens and cost rolling as it streams, and Details with a phase ribbon and a token table priced per million.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Chat messages", "Model playgrounds", "Eval logs", "Cost per answer", "Latency"],
  examples: [
    { title: "Response Stats", controls: ["Outcome", "Done Stopped Failed"], registry: ["response-stats"] },
    { title: "Sample runs", controls: [], registry: ["response-stats"] },
    { title: "Done, with Details open", controls: [], registry: ["response-stats"] },
    { title: "Failed, with Retry", controls: [], registry: ["response-stats"] },
    { title: "Still frames", controls: [], registry: ["response-stats"] },
  ],
  registry: ["response-stats"],
  props: [
    {
      rows: [
        { name: "status", type: "\"waiting\" | \"streaming\" | \"done\" | \"stopped\" | \"failed\"", description: "Where the call is. Leave out this and the five props below to play the sample runs; of a call you do pass, what is missing shows as a dash or not at all." },
        { name: "model", type: "string", description: "The model's name. Its logo comes from the model icons when the name matches one." },
        { name: "usage", type: "{ input, output, cached?, reasoning? }", description: "Tokens so far. Cached is input read from a prompt cache; reasoning is thinking the model did not show." },
        { name: "pricing", type: "{ input, output, cached?, reasoning? }", description: "US dollars per million tokens. Cached falls back to input, reasoning to output." },
        { name: "timings", type: "{ queue?, firstToken?, reasoning?, total?, rates? }", default: "{}", description: "Milliseconds from send. reasoning is how long it thought after the first token. rates is the speed series; measured while it streams when left out." },
        { name: "error", type: "string", description: "Why it failed: shown under the head and in the announcement." },
        { name: "defaultExpanded", type: "boolean", default: "false", description: "Details open on first render, with no entrance." },
        { name: "expanded / onExpandedChange", type: "boolean / (open) => void", description: "Controlled Details." },
        { name: "onRetry", type: "() => void", description: "Shows Retry when the call failed." },
        { name: "icon", type: "ReactNode", default: "model logo", description: "A mark of your own instead of the model's logo." },
        { name: "className", type: "string", description: "On the outer section." },
      ],
    },
  ],
  handles: [
    "Works out speed and cost from what the stream already gives you: token counts, prices per million and a few timestamps. Speed is read live from the last second of counts and settles on the exact average from first token to end.",
    "Rolls the counting cells (speed, output tokens, cost) on the motion lib's odometer, so only the digits that change turn, and lands on the exact numbers the moment the call ends.",
    "Says where the call is in words and a glyph: waiting, streaming, done in 3.6s, stopped at 1.9s, or failed with the reason and a Retry button.",
    "Opens Details in place: a phase ribbon where queue, first token, reasoning and output take their share of the time, the first token is pinned, and the output phase is drawn as its own speed profile.",
    "Lists every kind of token (input, cached input, output, reasoning) with its price per million and its cost, cached falling back to the input price and reasoning to the output price.",
    "Announces one sentence when the call settles and nothing while it streams, so a screen reader is not read every tick.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the values given are shown as they are", timing: "none" },
    { state: "Streaming", moves: "Speed, output tokens and cost roll only the digits that change, carried from the right", timing: "420ms, ease out" },
    { state: "Done", moves: "The check draws in; the numbers settle on the exact values", timing: "180ms, ease out" },
    { state: "Failed", moves: "The glyph shakes once and the X draws; Retry appears", timing: "280ms, ease out" },
    { state: "Details opens or closes", moves: "The panel unfolds in place", timing: "180ms open, 120ms close, ease out" },
    { state: "Phase ribbon while streaming", moves: "Segments resize to their share of the time", timing: "280ms, ease in-out" },
    { state: "Reduced motion", moves: "Every change is instant; sample runs show one settled call", timing: "0ms" },
  ],
  worksWith: [
    { slug: "cost-meter", title: "Cost Meter", note: "The live bill of a whole run with a budget." },
    { slug: "context-window", title: "Context Window", note: "Sits beside it in a chat header for how full the context is." },
    { slug: "model-picker", title: "Model Picker", note: "Picks the model whose calls this strip reports." },
    { slug: "message-actions", title: "Message Actions", note: "The row of actions that sits next to it under an answer." },
    { slug: "chart", title: "Chart", note: "Its Sparkline draws the speed in the strip." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The strip is a labelled section (\"Atlas 5 response stats\") and the cells are a description list, so each value is read with its name.",
        "Rolling digits are hidden from assistive tech; the plain number is read instead. The sparkline is an image with its first and last speed in its name.",
        "One polite sentence is announced when the call settles (\"Atlas 5: Done in 3.6s. 412 output tokens at 204 tokens per second, $0.0190.\"), never while it streams.",
        "Details is a button with aria-expanded and aria-controls; the panel is a region with a table whose rows and columns have headers. Retry is a plain button and shows only on a failed call.",
        "Status is said in words, not by colour alone. Reduced motion makes every change instant.",
      ],
    },
  ],
  whenToUse: ["Under each assistant message in a chat or playground: which model answered, how fast the first token came, its speed, tokens and cost.", "Comparing calls in a model playground or an eval log, where each answer keeps its own receipt with the phase timings and a token table."],
  whenNotToUse: ["The live bill of a whole agent run against a budget: use [Cost Meter](/docs/cost-meter).", "How full the model's context is and what fills it: use [Context Window](/docs/context-window).", "Spend and credits across many runs against a plan: use [Usage Meter](/docs/usage-meter)."],
};

export default meta;
