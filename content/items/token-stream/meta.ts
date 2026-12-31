import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "token-stream",
  title: "Token Stream",
  description: "Text arriving token by token, like a model's reply. Plays itself, or follows your real stream. The newest words sit on a soft wash that cools as the next ones land, and the caret glides along the line.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Token Stream",
      controls: [
        "Model",
        "Standard Fast",
        "Replay"
      ],
      registry: [
        "token-stream"
      ],
    },
    {
      title: "A stream that stalls",
      controls: [
        "Stream again",
        "Let it go on"
      ],
      registry: [
        "token-stream"
      ],
    }
  ],
  registry: [
    "token-stream"
  ],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The reply. It splits into LLM-like tokens (words, long words in 3–4 letter pieces)."
        },
        {
          name: "simulate",
          type: "boolean",
          default: "true",
          description: "Play the text out by itself. false: you grow text as chunks arrive; new words rise into place."
        },
        {
          name: "streaming",
          type: "boolean",
          description: "With simulate={false}: the reply is still arriving. Shows the caret and the wash; when the stream waits, both stay where it stopped."
        },
        {
          name: "speed",
          type: "number",
          default: "32",
          description: "Tokens per second, with jitter and a beat after punctuation."
        },
        {
          name: "delay / loop",
          type: "number (ms)",
          default: "300 / -",
          description: "Wait before starting; replay this long after the end."
        },
        {
          name: "caret",
          type: "boolean",
          default: "true",
          description: "A thin caret while tokens arrive. It takes no room in the line, so it never moves the text."
        },
        {
          name: "trail",
          type: "boolean",
          default: "true",
          description: "The wash behind the newest four words, mixed from the text's own colour. Set --su-tok-tint for another colour. Turn it off where the text already sits on a highlight."
        },
        {
          name: "startComplete",
          type: "boolean",
          default: "false",
          description: "Start with the whole text shown, then replay on loop. For posters and previews."
        },
        {
          name: "onDone",
          type: "() => void",
          description: "Called when the whole text is out."
        },
        {
          name: "Accessibility",
          type: "-",
          description: "Screen readers get the full text once; the animated layer is aria-hidden. prefers-reduced-motion shows the final text. Pauses offscreen, in hidden tabs and on paused."
        }
      ]
    }
  ],
  handles: [
    "Raises each new word into place on a wash that fades over the last four words, and moves it on as the next ones land.",
    "Keeps the wash and the caret where they are when the stream waits, so a stall reads as a pause and not as the end.",
    "Glides the caret along the line and starts it fresh on the next one, without ever moving the text.",
    "Draws only the last words as elements and the rest as plain text, so a long reply costs no more per token than a short one.",
    "Leaves a selection alone: what the reader selected stays selected while the reply grows and when it ends."
  ],
  states: [
    { state: "First render", moves: "With simulate, nothing until the delay is over; with startComplete or a text that is already there, the words stand still", timing: "none" },
    { state: "A word lands", moves: "It rises 0.3em and fades in on the wash; the three words before it cool a step", timing: "280ms, ease out" },
    { state: "The caret", moves: "Glides to the end of the new word; on a new line it is simply there", timing: "180ms, ease out" },
    { state: "The stream ends", moves: "The wash fades out, the caret goes, and the text becomes plain text", timing: "280ms, ease out" },
    { state: "Reduced motion", moves: "The whole text at once, no caret and no wash", timing: "0ms" }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Text that should arrive token by token with a caret, like a model's reply, or following a real stream."
  ],
  whenNotToUse: [
    "A full answer with sources and actions: use [AI Answer](/docs/ai-answer).",
    "Marketing copy that types and retypes phrases: use [Typewriter](/docs/typewriter)."
  ]
};

export default meta;
