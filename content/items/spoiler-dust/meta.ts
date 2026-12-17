import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spoiler-dust",
  title: "Spoiler Dust",
  description: "Spoilers for threads, reviews and answers: hidden words or a hidden picture sit under a drift of fine, twinkling dust that the pointer stirs. Tap one and the dust scatters outward from the finger while the content comes through; tap again and it settles back. Every spoiler is a keyboard toggle, and hidden content stays out of the accessibility tree, the selection and find-in-page.",
  section: "Components",
  category: "Effects",
  usedFor: ["Plot twists, endings and scores in reviews, comments and chat", "Quiz and flashcard answers people uncover on purpose", "Images that viewers open deliberately"],
  examples: [
    { title: "Spoiler Dust", controls: [], registry: ["spoiler-dust", "button"] },
    { title: "Flashcards", controls: [], registry: ["spoiler-dust"] },
    { title: "Edge cases", controls: ["Grain", "Sparse Normal Thick", "Drift", "Pause the drift"], registry: ["spoiler-dust", "segmented-control", "button"] },
  ],
  registry: ["spoiler-dust"],
  props: [
    {
      title: "SpoilerDust",
      rows: [
        { name: "children", type: "ReactNode", description: "Your thread, review list or card, with SpoilerItem elements wherever they belong. Each SpoilerDust owns a canvas and an animation loop, so put one around the whole list, not one per message." },
        { name: "grain", type: "number", default: "1", description: "How thick the dust is, from 0.3 to 2. It scales the number of grains per line box." },
        { name: "drift", type: "number", default: "1", description: "Speed of the drift and the twinkle. 0 holds it still." },
        { name: "paused", type: "boolean", default: "false", description: "Stops the drift and the flicker, for a site-wide motion switch. Input still disturbs the grains." },
        { name: "formatStatus", type: "(label: string, open: boolean) => string", description: "Text of the polite announcement when the user shows or hides a spoiler. Default \"The ending shown\" / \"The ending hidden\"." },
        { name: "className / style", type: "string / CSSProperties", description: "On the scope element." },
      ],
    },
    {
      title: "SpoilerItem",
      rows: [
        { name: "children", type: "ReactNode", description: "What to hide. Inline words stay in the flow of the sentence, so toggling never moves the text around; with `block`, a picture or another box." },
        { name: "open / defaultOpen", type: "boolean", default: "false", description: "Controlled or initial state. Setting it from the host animates the change from the spoiler's middle; Uncover all and Cover all are built this way." },
        { name: "onOpenChange", type: "(open: boolean) => void", description: "Gets the next state after a tap, a click, Enter or Space." },
        { name: "block", type: "boolean", default: "false", description: "Treats the child as a box: a blurred pane sits over it, below the dust. Size it with className (an aspect ratio and a radius); the pane follows its rounded corners." },
        { name: "label", type: "string", default: '"hidden text"', description: "What is hidden, without giving it away: \"the ending\", \"the score\". The hidden button is named \"Show <label>\" and announcements use it." },
        { name: "className / style", type: "string / CSSProperties", description: "On the spoiler element." },
      ],
    },
  ],
  handles: [
    "Grains cover each line box of a wrapped spoiler: grains are seeded per box (about one per 8px² of text, capped at 2,600 per spoiler), drift and bounce inside their own box and twinkle at their own rate",
    "A mouse or pen moving over the dust pushes grains aside and drags them along its path; they return to place with a slight wobble. Touch never stirs, so swipes still scroll",
    "A reveal is a ring spreading from the tap point at 0.85px/ms: each grain holds until the ring passes, then streaks away from the tap, slowing and fading over 520ms, while the words fade and unblur in place",
    "Hiding runs the ring again: new grains land in a circle spreading from where you tapped, each sliding the last 5px, while the words fade out in 150ms",
    "On a block spoiler, the blurred pane clears in a widening circle with a feathered rim from the same point, and fills back in the same way when hidden",
    "Keys and changes from outside (Uncover all, Cover all) play from the middle of the spoiler",
    "One canvas and one rAF loop per scope, drawn in eight alpha batches; layout is read on resize, font load and toggle only, colours follow the text colour and the theme, and the loop sleeps at rest, off screen and in hidden tabs",
  ],
  states: [
    { state: "Hidden", moves: "Grains drift and twinkle over the words or the veil", timing: "Continuous" },
    { state: "Pointer over the dust", moves: "Grains part around the pointer and spring back", timing: "Underdamped spring" },
    { state: "Revealing", moves: "Wave from the tap point; grains fly out and fade, words unblur", timing: "0.85px/ms wave, 520ms flight, 300ms text" },
    { state: "Shown", moves: "No dust; the loop sleeps", timing: "-" },
    { state: "Hiding", moves: "New grains land ring by ring around the tap, words fade out", timing: "260ms per grain, 150ms text" },
    { state: "Paused", moves: "Dust holds still; input still stirs it", timing: "-" },
    { state: "Reduced motion", moves: "Still dust, no stirring; spoilers show and hide at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chat-thread", title: "Chat thread", note: "Wrap the message list in one SpoilerDust and put SpoilerItem inside messages." },
    { slug: "comment", title: "Comment", note: "Spoilers inside review or discussion comments." },
    { slug: "secret-field", title: "Secret field", note: "Use it instead for passwords and keys in forms." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every spoiler is one Tab stop exposed as a pressed or unpressed button (role=button, aria-pressed); Enter, Space, a tap or a click flips it.",
        "Until it is shown, the content carries aria-hidden and inert, so screen readers, the text selection, copy and find-in-page skip it, and the button is named \"Show <label>\". Once shown, its accessible name is simply what it reveals, a picture's alt text included.",
        "A polite status announces each spoiler the user shows or hides. Host-driven changes such as Uncover all are not announced by the component; announce them from the host if needed, as a single sentence.",
        "Keyboard focus draws the focus ring and darkens the spoiler's tint or the picture's veil a little.",
      ],
    },
  ],
  whenToUse: ["Short bits people uncover only if they want to: plot points, results, answers, surprises."],
  whenNotToUse: [
    "Personal data in AI output that must stay masked and audited: use [Redacted Text](/docs/redacted-text).",
    "Passwords and keys in forms: use [Secret Field](/docs/secret-field).",
    "Whole paragraphs: keep each spoiler to a short phrase or a single image, and collapse longer content instead.",
  ],
};

export default meta;
