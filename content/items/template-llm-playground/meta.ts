import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-llm-playground",
  title: "LLM Playground",
  description:
    "A prompt playground for a model gateway: chat, complete, insert and edit modes, a model picker, temperature, maximum length and top P, and presets you load, save, share and delete. The answer streams in with Stop, the run lands in History, and View code turns the current settings into a request a developer can paste.",
  section: "Templates",
  category: "AI apps",
  usedFor: ["Prompt playgrounds in an AI platform", "Trying models side by side before shipping", "Prompt presets a team shares", "Developer consoles for a model gateway", "Internal tools to tune a system prompt"],
  examples: [{ title: "LLM Playground", controls: [], registry: ["template-llm-playground"] }],
  registry: ["template-llm-playground"],
  props: [
    {
      rows: [
        { name: "models", type: "ModelOption[]", default: "six fictional models", description: "What the Model Picker offers. A disabled model blocks Submit and says why." },
        { name: "presets", type: "Preset[]", default: "six presets", description: "Each preset holds a full PlaygroundState: mode, model, system prompt, messages or prompt, instruction and the three settings. Built-in presets can be copied but not deleted." },
        { name: "defaultPreset", type: "string | null", default: "the first preset", description: "The preset loaded first. null starts with an empty chat." },
        { name: "onGenerate", type: "(request) => AsyncIterable<string> | Promise<string>", default: "a stand-in", description: "Your model call. Return text chunks as they arrive, or the whole answer. The request has the whole state, the preset id and an AbortSignal for Stop." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For an app inside another page: no main landmark of its own, and unique landmark names." },
      ],
    },
  ],
  handles: [
    "Switches between Chat (a system prompt and an editable conversation), Complete, Insert (text with an [insert] gap) and Edit (input and instruction), each with the right editor.",
    "Picks a model with Model Picker and sets temperature, maximum length and top P with sliders that explain what they do.",
    "Says why Submit is off: no model, an unavailable model, an empty prompt, a missing [insert] or instruction.",
    "Streams the answer with a caret, stops on Stop or Escape, cuts it at the maximum length and says so, and reports tokens and time. Under reduced motion the answer appears whole.",
    "Adds the chat answer to the conversation; offers Add to text, Apply or Use as input for the other modes.",
    "Loads presets from a menu, marks them Edited, resets them, saves a copy or updates your own, shares a link with Copy, and deletes your own after a confirmation.",
    "Checks a finished chat answer against the \"Never …\" and \"Do not …\" rules of the system prompt with a plain word match, and names the rule and the word when one may be broken (switch it off under Answer check).",
    "Shows the request as TypeScript, Python or cURL in a sheet with the current settings, and keeps a History of runs you can bring back.",
    "Moves the settings into a sheet below 1024px and Save, View code and Share into the menu on a phone.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the first preset is loaded", timing: "none" },
    { state: "Submit", moves: "The caret blinks, then the answer grows word by word", timing: "about 30ms a word" },
    { state: "Stop or the maximum length", moves: "The caret goes and the status says why it stopped", timing: "none" },
    { state: "Sheets and dialogs", moves: "Slide in from the edge or fade up", timing: "180-280ms, ease out" },
    { state: "Reduced motion", moves: "The answer appears whole when it is done; the caret holds still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "model-picker", title: "Model Picker", note: "The model in the settings." },
    { slug: "slider", title: "Slider", note: "Temperature, maximum length and top P." },
    { slug: "code-block", title: "Code Block", note: "View code." },
    { slug: "sheet", title: "Sheet", note: "Settings on smaller screens, View code and History." },
    { slug: "menu", title: "Menu", note: "Presets and more actions." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The status line under the prompt is a polite live region: it says why Submit is off, when the model starts writing and how the run ended, without reading every word of the answer.",
        "Cmd or Ctrl+Enter submits from anywhere in the app and Escape stops a run; every message has a labelled role button and a remove button.",
      ],
    },
  ],
  whenToUse: ["A playground where people try prompts and settings against your models and keep the good ones as presets.", "A developer console that hands over the exact request as code."],
  whenNotToUse: ["A chat product for end users: use a chat template.", "Comparing two answers side by side: use [Model Arena](/docs/model-arena)."],
};

export default meta;
