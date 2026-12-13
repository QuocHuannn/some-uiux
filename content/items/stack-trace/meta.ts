import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stack-trace",
  title: "Stack Trace",
  description: "An error and its stack, parsed: the error type and message, the frame where it was thrown, your frames as links to the file and line, runs of library frames folded, and Copy. Reads Node, browser and Python traces.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show the error a command or test hit", "Jump from a frame to the file and line", "Hand an error to the agent to fix", "Read a Python traceback"],
  examples: [
    { title: "Stack Trace", controls: ["Library frames", "Fold Show Hide"], registry: ["stack-trace"] },
    { title: "Python traceback, folded", controls: [], registry: ["stack-trace"] },
    { title: "Long message, many frames", controls: [], registry: ["stack-trace"] },
  ],
  registry: ["stack-trace"],
  props: [
    {
      rows: [
        { name: "trace", type: "string", description: "The trace as printed: Node and Chromium (`at fn (file:line:col)`), Firefox and Safari (`fn@file:line:col`) or a Python `Traceback`. Lines before the first frame are the message." },
        { name: "parsed", type: "ParsedStack", description: "Your own parse instead of `trace`: { type, message, frames, origin, flavor }. `parseStack(trace)` is exported." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean", default: "true", description: "Whether the frames show. The header always names the error and where it was thrown." },
        { name: "internal", type: "\"fold\" | \"show\" | \"hide\"", default: "\"fold\"", description: "Library and runtime frames (node_modules, node:, site-packages …). fold puts each run behind one \"N library frames\" row; show lists them dimmed; hide drops them and says how many." },
        { name: "frameHref", type: "(frame) => string | undefined", description: "Turns a frame's file and line into a link, e.g. to the editor or the repository." },
        { name: "onFrameClick", type: "(frame) => void", description: "Turns a frame's file and line into a button when there is no frameHref." },
        { name: "copy / onCopy", type: "boolean / (trace) => void", default: "true", description: "The Copy button copies the trace as given." },
        { name: "maxHeight", type: "number | string", description: "Caps the frame list and scrolls inside it." },
        { name: "actions", type: "ReactNode", description: "Extra header controls after Copy, such as Ask to fix." },
      ],
    },
  ],
  handles: [
    "Parses Node, Chromium, Firefox, Safari and Python traces into the error type, a message that may span lines, and frames with function, file, line and column.",
    "Marks the frame where the error was thrown: the first of your frames for JavaScript, the last for Python, with a red edge and the words \"Thrown here\".",
    "Tells your frames from library ones and folds each run of library frames behind one row, or shows them dimmed, or hides them with a count.",
    "Turns each file and line into a link or a button, and shows the source line Python prints under its frames.",
    "Clamps a long message to two lines in the header and prints it in full above the frames.",
    "Copies the trace with a Copy button that says Copied and announces it politely.",
  ],
  states: [
    { state: "Frames open or close", moves: "The list folds by height", timing: "base; instant with reduced motion" },
    { state: "Library fold opens", moves: "The run of frames unfolds under its row", timing: "base" },
    { state: "Copied", moves: "Copy reads Copied, then goes back", timing: "1.6 s" },
  ],
  worksWith: [
    { slug: "agent-terminal", title: "Agent Terminal", note: "The command whose output held this trace." },
    { slug: "test-results", title: "Test Results", note: "A failed test's error, parsed." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The header is a button with aria-expanded that controls the frames; Copy sits next to it, not inside it. The frame list is an ordered list labelled \"Frames, where it was thrown first\", and the thrown frame says so in words, not only in red.",
      ],
    },
  ],
  whenToUse: ["An error the agent hit while running code or tests, where the reader wants the file and line.", "Handing a failure back to the agent with the frames it needs."],
  whenNotToUse: ["Raw command output with an error somewhere inside it: use [Agent Terminal](/docs/agent-terminal).", "A tool call that failed with a one-line error: use [Tool Call Card](/docs/tool-call-card)."],
};

export default meta;
