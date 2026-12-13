import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voice-bar",
  title: "Voice Bar",
  description: "The chat composer in voice mode: the transcript types in as you talk, + on the left, the mic and close on the right, send once there is text, and a strip of dots along the bottom edge that listens, thinks and speaks with the agent.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Voice mode", "Dictation", "Voice agents", "Hands-free input", "Phone composers"],
  examples: [{ title: "Voice Bar", controls: ["State", "Idle Listening Thinking Speaking Done", "Size", "Web Phone", "Colours", "Accent Gradient"], registry: ["voice-bar"] }],
  registry: ["voice-bar", "voice-dots"],
  props: [
    {
      rows: [
        { name: "state / level", type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\" | \"done\" / number", default: "\"idle\" / 0", description: "Controlled by your app. state drives the dots, the placeholder and the status line; level is the voice loudness 0 to 1: the mic while listening (useMicLevel), the reply's output while speaking." },
        { name: "transcript / value / defaultValue / onValueChange", type: "string / string / string / (v) => void", default: "\"\"", description: "transcript: the words so far; new words type in and the line stays while the agent thinks and speaks. value: the text in the box, as in Chat Composer; at done, move the transcript here so send lights up." },
        { name: "onMic / onClose / onSubmit", type: "() => void / () => void / (message: ComposerMessage) => void", description: "The mic button (and Esc while listening): start or stop. The close button: leave voice mode. Enter or send; the bar never submits by itself." },
        { name: "onAttach / actions", type: "(kind: \"file\" | \"image\" | \"folder\" | \"link\") => void / ReactNode", description: "The + menu / extra buttons before close." },
        { name: "labels / size / dots", type: "Partial<Record<state, string>> / \"web\" | \"phone\" / VoiceDotsProps", default: "built in / \"web\" / -", description: "Placeholder and status line per state (defaults \"Tap the mic and start talking\", \"Listening…\", \"Thinking…\", \"Speaking…\", \"Send it, or keep talking\"). size: up to 640px, or up to 390px with a denser strip. dots: passed to the strip along the bottom edge (rows 6 web, 5 phone; dotSize, gap, colors, tint, pointer, ref)." },
        { name: "composer / disabled / className", type: "Partial<ChatComposerProps> / boolean / string", description: "Anything else the composer takes (attachments, models, header) / disables every control / on the outer element." },
      ],
    },
  ],
  handles: [
    "Turns the chat composer into voice mode: the placeholder says the state, the transcript types in word by word.",
    "Keeps + on the left and the mic and close on the right; send shows once there is text to send and the mic is off.",
    "Runs the dot strip edge to edge along the card's bottom, clipped by its radius and behind the toolbar, so the card stays the height of a composer.",
    "Puts the buttons in front of the dots with a solid round fill and a hairline ring, so the wave rises behind them and never shows through.",
    "Says the state in a status line for screen readers; the strip itself is hidden from them.",
    "Leaves speech, the agent and the microphone to your app: you pass the state, the level and the words.",
  ],
  states: [
    { state: "First render", moves: "Nothing plays in", timing: "none" },
    { state: "A new word", moves: "It fades up into the transcript line; the words before it stay put", timing: "280ms, ease out" },
    { state: "State change", moves: "The placeholder and status line change at once; the strip blends", timing: "420ms, ease in and out" },
    { state: "Send appears", moves: "It pops in once there is text and the mic is off", timing: "180ms, ease out" },
    { state: "A button is pressed", moves: "The dots ripple out from under it, then the state your app sets takes over", timing: "1.1s, once" },
    { state: "Pointer over the bar", moves: "The column under it is sucked up behind the buttons and text", timing: "spring" },
    { state: "Reduced motion", moves: "Words appear at once and the strip holds still", timing: "none" },
  ],
  worksWith: [
    { slug: "voice-dots", title: "Voice Dots", note: "The strip along its bottom edge, also on its own." },
    { slug: "chat-composer", title: "Chat Composer", note: "The input it is built on: same props, same keyboard." },
    { slug: "voice-orb", title: "Voice Orb", note: "A larger presence for the same states on a call screen." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A visually hidden status line says the state (\"Listening…\", \"Thinking…\") when it changes. The dot strip is decorative and hidden from screen readers.",
        "The mic button is a toggle: it reports pressed while listening and is named Stop dictation, and Esc anywhere in the bar stops listening.",
        "Close, attach and send are named buttons with tooltips, from the same parts as Chat Composer, and the text box keeps its label and Enter to send.",
        "The transcript line is hidden from screen readers while it types in, so words are not read one by one; send the final text through value.",
      ],
    },
  ],
  whenToUse: ["Voice mode in a chat app: people talk to the agent with their voice, the transcript types in, the agent answers.", "Dictating a message on a phone, then sending it as text.", "A hands-free composer where the state must show at a glance."],
  whenNotToUse: ["Typing first, with model and mode menus: use [Chat Composer](/docs/chat-composer).", "A call screen with a large animated presence: use [Voice Orb](/docs/voice-orb).", "Just the strip under your own surface: use [Voice Dots](/docs/voice-dots)."],
};

export default meta;
