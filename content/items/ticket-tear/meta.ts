import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ticket-tear",
  title: "Ticket Tear",
  description: "A portrait ticket with a perforated stub along its foot. Slide the stub sideways along the dotted line and it rips one hole at a time while the loose end sags from the tear; finish the line, or throw it, and the stub drops away. Enter or Space tears it for you, Arrow Right tears a single hole, and Put it back puts a fresh stub on.",
  section: "Components",
  category: "Effects",
  usedFor: ["Boarding passes and event tickets that are checked in once", "Drink, food or raffle tokens that are redeemed one by one", "A playful commit step where tearing means using something up"],
  examples: [
    { title: "Ticket Tear", controls: ["Ticket", "Tear from outside New ticket"], registry: ["ticket-tear", "button"] },
    { title: "Drink tokens", controls: [], registry: ["ticket-tear"] },
    { title: "Edge cases", controls: ["Case", "Narrow Long text Already torn"], registry: ["ticket-tear", "segmented-control"] },
  ],
  registry: ["ticket-tear"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The ticket body above the perforation. Bring your own padding." },
        { name: "stub", type: "ReactNode", description: "What the stub shows. It is drawn twice (the copy that sags is hidden from assistive tech), so keep it presentational." },
        { name: "torn / defaultTorn", type: "boolean", default: "false", description: "Controlled or initial state. Switching torn to true rips what is left of the perforation; switching it to false puts a fresh stub on." },
        { name: "onTornChange", type: "(torn: boolean) => void", description: "Called with true once the stub has dropped away, and with false from Put it back." },
        { name: "stubHeight", type: "number", default: "88", description: "Height of the stub in px. The ticket takes the width of its parent." },
        { name: "label", type: "string", default: '"Tear off the stub"', description: "Accessible name of the stub control." },
        { name: "tornLabel", type: "string", default: '"Stub torn off"', description: "Shown where the stub was, and announced once." },
        { name: "undoLabel", type: "string | null", default: '"Put it back"', description: "The restore button in the torn state; null hides it." },
        { name: "restoredLabel", type: "string", default: '"Fresh stub on"', description: "Announced when a fresh stub goes on." },
        { name: "instructions", type: "string", description: "Screen-reader description of the stub, naming the drag, Enter and Arrow Right paths. Translate it with the other labels." },
        { name: "stubClassName", type: "string", description: "Classes for the stub paper. The default is primary paper with primary-foreground text." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
  ],
  handles: [
    "There is one hole every 16px of width (8 to 40 holes); the count is measured before the first paint and follows resizes",
    "The tear front only moves forward and only in whole holes, from the left end of the seam",
    "Sliding the stub across 90% of the ticket width tears every hole; pulling down while sliding makes the loose end sag further, up to 32°",
    "Let go past 60% of the holes, or with a throw faster than 0.6px/ms, and the rest rips on its own, quicker with every hole (70ms falling to 14ms)",
    "Let go earlier and the loose end springs most of the way back with a little overshoot; the holes already torn stay torn",
    "Touch devices get a 4ms vibration each time the tear crosses a hole, where the browser allows it",
    "The freed stub pops up 5px, then falls 150px while it tips and fades, in 600ms; Put it back cancels any running animation",
    "Holes and the end notches are CSS masks on the two pieces, and the outline is a drop-shadow, so the shape stays crisp in both themes",
  ],
  states: [
    { state: "Intact", moves: "Stub attached, perforation whole", timing: "-" },
    { state: "Tearing", moves: "The front steps hole by hole; the loose end sags from it and follows the pull", timing: "80ms follow" },
    { state: "Released mid-tear", moves: "Loose end springs back to a slight sag", timing: "420ms spring" },
    { state: "Ripping", moves: "Remaining holes go on their own, accelerating", timing: "70ms → 14ms per hole" },
    { state: "Dropping", moves: "Pop, fall, tip and fade", timing: "600ms" },
    { state: "Torn", moves: "Torn label and Put it back where the stub was", timing: "240ms fade in" },
    { state: "Reduced motion", moves: "No sag or fall: the torn part shifts 4px down and the stub fades out", timing: "160ms" },
  ],
  worksWith: [
    { slug: "confetti", title: "Confetti", note: "A small burst from onTornChange for a check-in that matters." },
    { slug: "button", title: "Button", note: "Put it back is the kit secondary Button." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The stub is a focusable role=button with its own name and a description of the three ways to tear it: drag, Enter or Space for the whole line, Arrow Right for one hole. The sagging copy is aria-hidden and inert, so the stub is read once.",
        "When the stub drops while it had focus, focus moves to Put it back, and Put it back returns focus to the fresh stub. A polite status says the torn label once, and Fresh stub on after a restore.",
      ],
    },
  ],
  whenToUse: ["A ticket, pass or token that is used once and where the act of using it deserves a moment."],
  whenNotToUse: [
    "Destructive actions that need clear words: use a confirm dialog or a hold-to-confirm button.",
    "Tickets that are only displayed and never redeemed: a plain card is enough.",
  ],
};

export default meta;
