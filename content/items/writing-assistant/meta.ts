import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "writing-assistant",
  title: "Writing Assistant",
  description: "A compact writing helper for editors and sidebars: the cloud Agent Avatar as its face, rewrites as a word-level diff you accept or discard, dictation, and the host's selected text handed in and out.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Writing Assistant",
      controls: [],
      registry: [
        "writing-assistant"
      ],
    },
    {
      title: "Dictation",
      controls: [],
      registry: [
        "writing-assistant"
      ],
    },
    {
      title: "Rewrite as a diff",
      controls: [],
      registry: [
        "writing-assistant"
      ],
    },
    {
      title: "Your accent",
      controls: [],
      registry: [
        "writing-assistant"
      ],
    }
  ],
  registry: [
    "writing-assistant"
  ],
  props: [
    {
      rows: [
        {
          name: "selection",
          type: "string",
          default: "\"\"",
          description: "The text highlighted in your editor. Rewrite actions act on it and are disabled when it is empty. The card shows what it is working on."
        },
        {
          name: "respond",
          type: "(message, { selection, action, signal }) => string | Promise<string> | AsyncIterable<string>",
          default: "stand-in",
          description: "Your model call. For a rewrite action return the whole new text; a plain message may stream chunks. signal aborts when the person stops or sends again. Without it a small stand-in answers only while selection is left out; with your own text there are no chips and no message field until you pass it. sampleRespond (in writing-assistant-utils) is that stand-in, for demos."
        },
        {
          name: "onAccept",
          type: "(text, { action, original }) => void",
          description: "The person accepted a rewrite or inserted a draft: replace the selection with text in your editor."
        },
        {
          name: "onUndo",
          type: "(original) => void",
          description: "The person undid an accepted rewrite: put original back. Without it Undo calls onAccept with the original."
        },
        {
          name: "suggestions",
          type: "{ id, label, action?, prompt? }[]",
          default: "Shorten, Fix the tone, Polish, Translate, Draft a reply",
          description: "Chips under the greeting. An action rewrites the selection (built in: shorten, fix-tone, polish, translate; any other string is passed to respond). Without an action the chip sends its prompt as a message."
        },
        {
          name: "name / tagline / greeting / placeholder",
          type: "string / string / ReactNode / string",
          default: "\"Margin\" / \"Writing help in your draft\"",
          description: "All overridable. The name also labels the avatar and the region."
        },
        {
          name: "speech",
          type: "\"auto\" | \"simulate\"",
          default: "\"auto\"",
          description: "auto dictates with the Web Speech API in the page language and hides the button where the browser has none; if recognition fails, the words heard so far stay. The sample plays a take instead. simulate always plays it. The dictated words land in the message box, ready to edit."
        },
        {
          name: "lang / simulatedTake",
          type: "string / string",
          default: "page language",
          description: "Dictation language (BCP 47) and the words of the sample take."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Holds the avatar still."
        },
        {
          name: "Theming",
          type: "-",
          description: "The glow, buttons, level bars, diff underline and avatar follow --su-accent, which defaults to --primary. Light and dark follow the page theme."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Enter sends, Shift+Enter adds a line, Cmd or Ctrl+Enter accepts the open rewrite, Escape discards it or stops dictating. Everything is reachable with Tab; the mic is a toggle (aria-pressed) and new messages and state changes are announced politely."
        },
        {
          name: "Motion",
          type: "-",
          description: "The avatar listens while you dictate, thinks while it writes, speaks while a draft streams, smiles when you accept and looks worried on an error. Reduced motion holds still poses and static level bars. The card follows its own width (container queries), down to a narrow sidebar."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A writing helper docked beside an editor, a CRM note or an email composer: rewrite the highlighted text and hand the result back.",
    "Dictating a first draft, then tightening it with one tap.",
    "A narrow sidebar or sheet: the card follows the width of its host."
  ],
  whenNotToUse: [
    "A full conversation with history and attachments: use [Chat Composer](/docs/chat-composer).",
    "An inline suggestion inside the text itself: use [Inline Diff](/docs/diff).",
    "A face with no writing job: use [Agent Avatar](/docs/agent-avatar)."
  ]
};

export default meta;
