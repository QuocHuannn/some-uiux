import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "code-runner",
  title: "Code Runner",
  description: "A code cell an agent wrote that the reader can run: the code with line numbers, Run and Stop (Cmd or Ctrl+Enter runs too), a live timer, streamed output with stderr in red, the exit code and time, and Clear.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Let the reader run a snippet the agent wrote", "Show a script's output as it streams", "Show why a run failed", "Check a calculation in place"],
  examples: [
    { title: "Code Runner", controls: [], registry: ["code-runner"] },
    { title: "Failed run", controls: [], registry: ["code-runner"] },
    { title: "Long output, streaming", controls: [], registry: ["code-runner"] },
  ],
  registry: ["code-runner"],
  props: [
    {
      rows: [
        { name: "code / language / filename", type: "string", description: "The code, coloured by the Code Block tokenizer. The header shows the filename, else the language." },
        { name: "state", type: "\"idle\" | \"running\" | \"success\" | \"error\" | \"stopped\"", description: "idle shows only the code and Run. The other states show the output panel and a status in words next to an icon." },
        { name: "output", type: "string | { text, stream? }[]", description: "Everything printed so far. Lines with stream \"stderr\" are red. While running the panel follows the newest line until the reader scrolls up." },
        { name: "startedAt", type: "number", description: "ms since epoch; the header counts the time while running." },
        { name: "durationMs / exitCode", type: "number / number | null", description: "Shown once the run ends: \"Ran in 1.71 s\" or \"Failed · exit 1 · 86 ms\"." },
        { name: "onRun / onStop / onClear", type: "() => void", description: "Run (Run again after a run) and Cmd/Ctrl+Enter anywhere in the cell; Stop while running; Clear next to the output. Leave one out to hide it." },
        { name: "lineNumbers / collapseAfter", type: "boolean / number", default: "true / 16", description: "Line numbers in the code, and folding long code behind Show N more lines." },
        { name: "outputHeight", type: "number", default: "220", description: "How tall the output grows before it scrolls." },
        { name: "actions", type: "ReactNode", description: "Extra header controls, before Copy and Run." },
      ],
    },
  ],
  handles: [
    "Shows the code with colours and line numbers, a Copy button in the header, and Run or Run again.",
    "Runs on Cmd or Ctrl+Enter from anywhere inside the cell, and says so in the button's tooltip and aria-keyshortcuts.",
    "Swaps Run for Stop while running, counts the time in the header and streams output with a blinking caret, following the newest line.",
    "Colours stderr lines red and ends with the outcome in words: Ran in 1.71 s, Failed · exit 1, Stopped.",
    "Announces only the start and the end of a run, and Clear empties the output.",
  ],
  states: [
    { state: "Run ends", moves: "A check draws, or a cross shakes once", timing: "base / slow" },
    { state: "Running", moves: "Spinner and a blinking caret after the output", timing: "loops; still with reduced motion" },
  ],
  worksWith: [
    { slug: "code-block", title: "Code Block", note: "Code to read or copy, not run." },
    { slug: "agent-terminal", title: "Agent Terminal", note: "Shell commands rather than a code cell." },
  ],
  notes: [
    {
      title: "Running code",
      paragraphs: [
        "The block executes nothing. onRun should send the code to a sandbox you control (a worker, a container, a remote runner) and feed the state, output and timings back. Never evaluate agent-written code in the page itself.",
      ],
    },
  ],
  whenToUse: ["A snippet an agent wrote that the reader may run to check a result.", "The output of a script the agent runs, shown with its code."],
  whenNotToUse: ["Code to copy, not run: use [Code Block](/docs/code-block).", "Several shell commands with approvals: use [Agent Terminal](/docs/agent-terminal)."],
};

export default meta;
