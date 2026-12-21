import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-playground",
  title: "Agent Playground",
  description: "A compact place to try an agent: edit the prompt (or open it full size), pick the model and set the temperature on a ruler slider with Precise, Balanced and Creative stops, then run it. The run can be stopped, its steps show as a trace, two runs sit side by side in Compare, and Restore brings back the settings of the last good run.",
  section: "Blocks",
  category: "Agents",
  usedFor: ["Agent settings page", "Prompt tuning", "Model comparison", "Internal tool sandbox"],
  examples: [
    { title: "Agent Playground", controls: ["Fail next run"], registry: ["agent-playground"] },
    { title: "Compare two runs", controls: [], registry: ["agent-playground"] },
  ],
  registry: ["agent-playground"],
  props: [
    {
      rows: [
        { name: "onRun", type: "(input, signal, report) => Promise<string>", description: "Runs the agent and resolves with its answer. Call report({ label, detail?, phase? }) for each step (phase: think, read, tool or write) and stop when signal aborts. A rejection shows Failed with Retry. Without it the playground echoes the prompt." },
        { name: "models", type: "readonly string[]", default: "[\"Default\"]", description: "The model names in the picker. A value that is not in the list falls back to the first." },
        { name: "modelDetails", type: "Record<string, { icon?, description? }>", description: "A glyph and a one-line description per model, shown in the picker." },
        { name: "samples", type: "readonly string[]", description: "Prompts that Try another cycles through." },
        { name: "value / defaultValue / onChange", type: "PlaygroundInput", description: "{ model, temperature, prompt }, controlled or not. Temperature is clamped to 0–1." },
        { name: "initialResult / previousResult", type: "PlaygroundResult", description: "A finished run to start from, and the one before it, so Output and Compare have something to show on load." },
        { name: "renderOutput", type: "(result) => ReactNode", description: "Draw the answer your way (markdown, a table). Default: plain text that keeps line breaks." },
        { name: "name / note / avatar", type: "string / string / ReactNode", default: "\"Agent playground\" / \"Connected\" or \"Local echo\" / a model glyph", description: "The header: what the agent is, one line under it, and its mark." },
        { name: "announce", type: "boolean", default: "true", description: "Read the status line to screen readers. Turn it off when several playgrounds share a page." },
        { name: "className", type: "string", description: "Class on the card." },
      ],
    },
  ],
  handles: [
    "Runs on the button or Cmd/Ctrl+Enter from anywhere in the card; the same button turns into Stop while it runs and into Retry after a failure.",
    "Cancels a run through an AbortSignal: a stopped or superseded run can never overwrite the result on screen.",
    "Keeps the last good result when a run fails or is stopped, and says so in the status line.",
    "Notices when the prompt, model or temperature drift from the run on screen and offers Restore.",
    "Shows each reported step live in Trace with the prompt and settings it ran with, and two runs side by side in Compare with their time, model and temperature.",
    "Lets the temperature be dragged on a ruler, typed as a number (Enter keeps, Escape reverts) or set from three stops.",
    "Copies the answer, and opens the prompt in a larger editor with a character count.",
  ],
  states: [
    { state: "Ready", moves: "Nothing moves", timing: "none" },
    { state: "Running", moves: "A large phase glyph in Output, the current step in Trace, the button reads Stop", timing: "until onRun settles" },
    { state: "Completed", moves: "The answer replaces the glyph and a check shows by the time", timing: "base" },
    { state: "Stopped or failed", moves: "The last result stays; the status line says why", timing: "none" },
    { state: "Draft changed", moves: "Restore appears in place of the time", timing: "none" },
    { state: "Reduced motion", moves: "Still glyphs; the temperature readout changes without rolling", timing: "none" },
  ],
  worksWith: [
    { slug: "template-llm-playground", title: "LLM Playground", note: "The full-screen version, with history, variables and side-by-side models." },
    { slug: "agent-loader", title: "Agent Loader", note: "The phase glyphs in Output and Trace." },
    { slug: "slider", title: "Slider", note: "The temperature control is the Slider with ruler on." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The status line is a polite live region (opt out with announce); while a run is on screen it reads the step, then Completed, Stopped or Failed. Trace rows say In progress or Done in words, not only with the glyph.",
        "The run button names its shortcut with aria-keyshortcuts. Controls that vanish once pressed (Restore, Use settings, the last Try another) hand focus to the run button or the prompt, so the keyboard never falls to the page.",
      ],
    },
    {
      title: "Wiring a backend",
      paragraphs: ["Pass the signal to fetch and call report as your stream reports tool calls or reasoning summaries. Resolve with the final text; reject with an Error to show Failed."],
    },
  ],
  whenToUse: [
    "Letting people tune one agent's prompt, model and temperature and see what changes.",
    "A sandbox card on an agent's settings page or in an internal tool.",
  ],
  whenNotToUse: [
    "A full workspace with saved prompts, variables and several models at once: use [LLM Playground](/docs/template-llm-playground).",
    "A chat with the agent: use the chat blocks.",
  ],
};

export default meta;
