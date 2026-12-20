import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "social-proof-toast",
  title: "Social Proof Toast",
  description:
    "A quiet feed of recent sign-ups, upgrades and orders for a landing, pricing or checkout page. Every few seconds a new note rises in front and the older ones step back into a short stack. Hovering or focusing it holds the feed and fans the stack out to read; a Pause button stops it outright, and any note can be dismissed. It rests off screen and in background tabs, and draws only the events you pass, never invented ones.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Recent trials and upgrades near a pricing table", "Sign-ups during a launch, or as a waitlist fills", "Paid orders next to a checkout button"],
  examples: [{ title: "Social Proof Toast", controls: ["A dialog is open", "Start over"], registry: ["social-proof-toast", "switch", "button"] }],
  registry: ["social-proof-toast"],
  props: [
    {
      rows: [
        {
          name: "events",
          type: "SocialProofEvent[]",
          description:
            "{ id, name, action, detail?, time?, image?, icon?, confirmed? }, oldest first. name reads in medium weight before action (\"A 9-person agency\" \"moved to Team\"); detail and time share the second line, time already phrased (\"2 min ago\"). confirmed adds a check with \"Confirmed\" or your word. Pass real events only.",
        },
        { name: "interval / firstDelay", type: "number", default: "5000 / 1200", description: "Milliseconds between notes and before the first. A hover or focus pause keeps what was left of the wait." },
        { name: "maxVisible / prefill", type: "number", default: "3 / 0", description: "How many notes stay stacked (past that, the oldest leaves from the back), and how many are already in place at first render, with no entrance." },
        { name: "position", type: '"inline" | "bottom-start" | "bottom-end" | "top-start" | "top-end"', default: '"inline"', description: "inline keeps it in the page flow. A corner value pins it 24px in from the viewport edges (start and end follow the reading direction); on phones it fills the width minus 16px on each side, and a top corner grows downward." },
        { name: "loop / limit", type: "boolean / number", default: "true / –", description: "Start over after the last event, and stop after this many notes in one visit." },
        { name: "paused", type: "boolean", default: "false", description: "Hold the feed from your code, say during an open dialog or cookie notice." },
        { name: "pauseControl", type: "boolean", default: "true", description: "The Pause / Resume button. Keep it unless limit makes the feed stop on its own soon." },
        { name: "spread", type: "boolean", default: "true", description: "Spread the notes apart on hover and on keyboard focus inside the list." },
        { name: "label / tag", type: "string", default: '"Happening now" / –', description: "The feed's visible name (also the region's), and an optional small tag such as \"Demo feed\"." },
        { name: "onShow / onDismiss", type: "(event) => void", description: "Each time a note appears (for impressions), and when a visitor dismisses one; dismissed events do not come back this visit." },
        { name: "onSelect", type: "(event) => void", description: "Turns each note into a button that calls this, such as opening a case study." },
      ],
    },
    {
      title: "Helpers",
      rows: [{ name: "socialProofText(event)", type: "string", description: "The sentence a screen reader hears for a note." }],
    },
  ],
  handles: [
    "Brings one note at a time to the front and steps the others back into a short stack, so it never takes more than one note's room",
    "Holds the feed while it is hovered, focused, off screen or in a background tab, and when you pass paused; the wait picks up where it stopped",
    "Offers Pause and Resume as a real button, so the feed can be stopped without hovering",
    "Spreads the notes apart while a pointer rests on them or focus is inside, so every note can be read and dismissed, without moving anything around it",
    "Dismisses a note with its button or Escape and hands focus to the next note, or to Pause",
  ],
  states: [
    { state: "New note", moves: "Comes up 16px into the front slot while fading in; each older note sits 10px further back and 5% smaller; covered notes hide their text", timing: "280ms in, 410ms spring for the stack" },
    { state: "Fan out", moves: "Each note slides to its own row above the front one", timing: "410ms spring" },
    { state: "Dismiss or overflow", moves: "The note fades and shrinks a little while the others slide up into its place", timing: "160ms" },
    { state: "Reduced motion", moves: "Notes only fade; the stack, the feed and every control stay", timing: "180ms fade" },
  ],
  worksWith: [
    { slug: "pricing-plans", title: "Pricing Plans", note: "The page it usually sits on, in a bottom corner." },
    { slug: "testimonials", title: "Testimonials", note: "For lasting quotes rather than a live trickle of events." },
    { slug: "toast", title: "Toast", note: "For feedback on the visitor's own actions." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The feed is a labelled region with an ordered list, newest first. New notes are not announced, so a screen reader is never interrupted every few seconds; a polite status line confirms Pause, Resume and each dismissal.",
        "Pause is a toggle button (aria-pressed), always visible, so the moving content can be stopped from the keyboard. Each dismiss button is named after its note (\"Dismiss: Someone in Lima booked a demo\"); it shows on hover or focus with a mouse and always on touch. Escape dismisses the focused note, or the front one.",
        "Confirmed is a check with a word, never colour alone. A portrait image is decorative (alt=\"\"): the sentence already names the person.",
      ],
    },
    {
      title: "Honest social proof",
      paragraphs: [
        "Pass only events that happened, from your own billing or sign-up records, and phrase people anonymously unless they agreed to be named. The sample on this page is made up and says so with its tag.",
      ],
    },
  ],
  whenToUse: ["A marketing or pricing page with a steady flow of real sign-ups or orders.", "A launch day page where activity itself is the message."],
  whenNotToUse: ["Feedback on something the visitor just did: use [Toast](/docs/toast).", "Activity inside the product for its own users: use [Activity Feed](/docs/activity-feed).", "Pages without real events to show."],
};

export default meta;
