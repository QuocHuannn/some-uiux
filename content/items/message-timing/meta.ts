import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "message-timing",
  title: "Message Timing",
  description: "How long a reply took, as a quiet chip under it (2.41 s · 86 tok/s) that ticks live while streaming and opens a breakdown: time to first token, writing time, speed, tokens, chunks and model.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Model playgrounds and evals", "Showing speed to power users", "Debugging slow replies"],
  examples: [{ title: "Message Timing", controls: [], registry: ["message-timing", "message-actions"] }],
  registry: ["message-timing"],
  props: [
    {
      rows: [
        { name: "firstToken / total", type: "number (ms)", description: "From sending to the first token, and to the last. Leave total out while streaming." },
        { name: "streaming / startedAt", type: "boolean / epoch ms", description: "While streaming the chip pulses and ticks from startedAt." },
        { name: "outputTokens / inputTokens / chunks", type: "number", description: "Rows in the breakdown; output tokens also give the speed." },
        { name: "model", type: "string", description: "Which model answered, shown in the breakdown." },
        { name: "showSpeed", type: "boolean", default: "true", description: "Tokens per second in the chip once done." },
        { name: "side / className", type: "\"top\" | \"bottom\" / string", default: "\"top\"", description: "Where the breakdown opens, and classes for the chip." }
      ]
    }
  ],
  handles: [
    "Shows the total time and the speed in a small mono chip, and nothing until there is something to show.",
    "Ticks the elapsed time ten times a second while streaming, with a pulsing dot, and pauses ticking in a hidden tab.",
    "Opens a breakdown on click or Enter: a bar of waiting versus writing time, then first token, writing, total, speed, tokens, chunks and model.",
    "Works out tokens per second over the writing time only, so a slow first token does not drag the speed down."
  ],
  states: [
    { state: "Streaming", moves: "The dot pulses and the time ticks", timing: "100ms ticks" },
    { state: "Breakdown opens", moves: "The panel fades and rises", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "The dot stays still", timing: "0ms" }
  ],
  worksWith: [
    { slug: "message-actions", title: "Message Actions", note: "Sit the chip at the end of the same line." },
    { slug: "model-arena", title: "Model Arena", note: "Compare speed per model side by side." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The chip is a button named with the full sentence (\"Took 2.41 s, 86 tokens per second. Show timing details\").",
        "- The breakdown is a labelled dialog that closes on Escape or an outside click and returns focus to the chip.",
        "- Values are a description list, so each number is read with its label."
      ]
    }
  ],
  whenToUse: ["Products where speed matters to the people using them: playgrounds, evals, developer tools."],
  whenNotToUse: ["Cost and token budgets across a run: use [Cost Meter](/docs/cost-meter)."]
};

export default meta;
