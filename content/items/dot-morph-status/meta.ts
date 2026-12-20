import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dot-morph-status",
  title: "Dot Morph Status",
  description:
    "A small rounded status label for an assistant or a background job, marked by nine dots that rearrange themselves into a new figure for every phase: three in a row when ready, a rippling 3×3 grid while thinking, a light running round the edge of the square while working, a pause sign when it needs you, a cross on failure and a tick when done. Between figures the dots briefly meet in the middle. The words fade across and the pill eases to its new length. A failed phase can offer Try again, and any phase can hold a small button of yours.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Next to an assistant's name, showing what it is busy with",
    "Rows for long jobs (imports, translations, exports) that can stop and pick up again",
    "Inline questions to the user, with the answer button inside the pill",
  ],
  examples: [
    { title: "Dot Morph Status", controls: ["Phase", "Idle Thinking Working Waiting Failed Done", "Size", "24px 32px 40px", "Surface", "Raised Flat", "Dots", "Before the label After it", "Tempo", "Calm Normal Brisk", "Bead beat", "None 150ms 300ms"], registry: ["dot-morph-status"] },
    { title: "A translation job", controls: ["Failure", "Lose the connection on page 27"], registry: ["dot-morph-status"] },
    { title: "Three heights, a toolbar and a narrow column", controls: ["Phase", "Idle Thinking Working Waiting Failed Done"], registry: ["dot-morph-status"] },
  ],
  registry: ["dot-morph-status"],
  props: [
    {
      rows: [
        { name: "status", type: '"idle" | "thinking" | "working" | "waiting" | "failed" | "done"', description: "The phase on show. Every change plays the bead beat and the morph. Required." },
        { name: "label", type: "string", description: "Words for the current phase only, e.g. \"Reading 4 files\". Wins over `labels`." },
        { name: "labels", type: "Partial<Record<phase, string>>", default: "Ready, Thinking, Working, Needs you, Failed, Done", description: "Your own words for any phase, so a job can speak its domain (\"Stopped on page 27\")." },
        { name: "detail", type: "string", description: "A short muted note after the words, in tabular figures: a timer, \"3 of 8\". Changing it updates in place without a crossfade or an announcement." },
        { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "24, 32 or 40px high. The dots grow with it (12, 14 and 18px)." },
        { name: "variant", type: '"raised" | "flat"', default: '"raised"', description: "A card pill with a hairline and a soft shadow, or a muted pill that sits inside a toolbar." },
        { name: "side", type: '"start" | "end"', default: '"start"', description: "The dots before the words or after them." },
        { name: "tempo", type: '"calm" | "normal" | "brisk"', default: '"normal"', description: "Speed of the live figures (the ripple, the chase and the breathing pause). Morphs keep their own springs." },
        { name: "gather", type: "number", default: "150", description: "How long the dots hold as one bead between two figures, in ms (0 to 300). 0 morphs straight from figure to figure." },
        { name: "onRetry", type: "() => void", description: "Shows a Try again button inside the pill while the status is failed." },
        { name: "retryLabel", type: "string", default: '"Try again"', description: "Text of that button." },
        { name: "action", type: "ReactNode", description: "Anything else at the trailing end, such as a small button that answers a waiting phase." },
        { name: "announce", type: "boolean", default: "true", description: "Reads each new phase out in a polite region. Set it to false on all but one pill when several show the same status, or when your page already says it." },
        { name: "className", type: "string", description: "On the pill." },
      ],
    },
  ],
  handles: [
    "Exactly nine dots are always on screen; a figure with fewer hides the spare ones inside a visible dot, so dots never appear from or vanish into empty space",
    "Phase changes can arrive faster than the animation: each dot carries its current speed into the new target and a waiting middle beat is dropped",
    "Length follows the words on a spring but is capped by the parent's width, with an ellipsis for anything longer",
    "Ready, failed and done stop the frame loop as soon as the dots are still; the moving figures sleep while the pill is scrolled away or the tab is hidden",
    "If Try again or your own button had focus when its phase ended, focus lands on the pill (tabIndex -1) instead of the page",
  ],
  states: [
    { state: "Mount", moves: "Dots drawn in their figure at the measured width, no animation", timing: "—" },
    { state: "Change", moves: "Dots meet in the middle of the mark, then spread into the next figure with a slight overshoot; the pill length eases at the same time", timing: "middle beat `gather` (150ms), then spring (420 / 28)" },
    { state: "Words", moves: "New words rise in under the old ones, which float up and blur out", timing: "180ms in, 120ms out" },
    { state: "Thinking · working · waiting", moves: "Ripple across the grid; light circling the edge with a short tail; the pause sign brightening and dimming", timing: "looped, scaled by `tempo`" },
    { state: "Reduced motion", moves: "Every change is a cut: final figure, colour, words and length", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-loader", title: "Agent Loader", note: "One glyph per phase inside a button, a row or a toast, with a timer." },
    { slug: "stream-status", title: "Stream Status", note: "The line under a streaming reply: stopped, cut off, reconnecting." },
    { slug: "tool-call-card", title: "Tool Call Card", note: "The full approval card a waiting phase can open." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "There is no Tab stop on the pill. Try again and any `action` are normal buttons in page order (Enter or Space).",
        "If one of those buttons has focus when the phase moves on and removes it, the pill takes focus so the next Tab continues from there.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "With `announce` on, the words of each new phase (plus `detail` as it was at that moment) go to a polite status region. A `detail` that keeps ticking, such as a page count, is not read on its own.",
        "The dot mark is aria-hidden: the words carry the meaning, and the colours (indigo, amber, red and green, as in lib/some-uiux/status.ts) only back them up.",
      ],
    },
  ],
  whenToUse: [
    "A single spot that tells people what an assistant or a job is doing and changes as it goes, where the change of figure should draw a glance.",
    "Short status words that vary in length inside a header or a toolbar row.",
  ],
  whenNotToUse: [
    "A loader inside a button, a table row or a toast: use [Agent Loader](/docs/agent-loader).",
    "Online, away or busy beside a person: use [Status Dot](/docs/status-dot).",
    "A history of steps with durations: use [Agent Timeline](/docs/agent-timeline).",
  ],
};

export default meta;
