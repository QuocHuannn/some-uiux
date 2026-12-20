import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "milestone-unlocked",
  title: "Milestone Unlocked",
  description:
    "A celebration for a milestone someone just earned that never gets in their way. A dialog opens with the medal popping in over a burst of rays and a short confetti shower inside the card, then the name, what it marks, when it was earned and what comes next. One press, Escape or a click outside closes it and focus goes back; with reduced motion it simply appears. MilestoneMedal draws earned and locked medals, with progress, for a shelf or a list.",
  section: "Blocks",
  category: "Engagement",
  usedFor: ["Streak and learning milestones (7, 30, 100 days)", "A first achievement in a product: first deploy, first invoice paid", "A badge shelf with earned and locked medals"],
  examples: [
    { title: "Milestone Unlocked", controls: ["Tier", "Bronze Silver Gold Accent", "Confetti", "On Off", "Share action", "On Off"], registry: ["milestone-unlocked"] },
    { title: "Medals", controls: [], registry: ["milestone-unlocked"] },
  ],
  registry: ["milestone-unlocked"],
  props: [
    {
      title: "MilestoneUnlocked",
      rows: [
        { name: "open / onOpenChange", type: "boolean / (open) => void", default: "required", description: "Controlled. It only opens when you open it." },
        { name: "milestone", type: "{ name, description?, icon, tier?, earnedAt? }", default: "required", description: "The name is the dialog title; earnedAt (\"YYYY-MM-DD\" or ISO) shows as \"Earned Dec 20, 2026\"." },
        { name: "next", type: "ReactNode", description: "A line about what comes next." },
        { name: "closeLabel", type: "string", default: "\"Nice\"", description: "The closing button, which takes focus on open." },
        { name: "action", type: "{ label, onClick, icon? }", description: "A second button, such as Share. It does not close the dialog unless your handler does." },
        { name: "confetti", type: "boolean", default: "true", description: "A short shower inside the card. Always skipped with reduced motion." },
        { name: "eyebrow", type: "string", default: "\"New milestone\"", description: "The line under the name in the header; also the dialog's description." },
      ],
    },
    {
      title: "MilestoneMedal",
      rows: [
        { name: "icon", type: "ReactNode", default: "required", description: "The glyph in the middle, an SVG on currentColor." },
        { name: "tier", type: "\"bronze\" | \"silver\" | \"gold\" | \"accent\"", default: "\"gold\"", description: "The metal; accent follows --su-accent." },
        { name: "locked / progress", type: "boolean / number", description: "Grey until earned; progress (0 to 1) draws a ring around a locked medal." },
        { name: "size", type: "number", default: "64", description: "Width in px." },
        { name: "label", type: "string", description: "The accessible name (\"Seven-day run, locked, 86 percent there\"). Without it the medal is decorative." },
      ],
    },
  ],
  handles: [
    "Never in the way: Escape, the backdrop, the close button and the main button all close it, and the native dialog returns focus to whatever opened it.",
    "It opens only when you open it and never queues a second celebration on its own.",
    "Focus lands on the closing button, so a keyboard user can say thanks and move on in one key.",
    "Reduced motion: no pop, no rays turning, no confetti; the dialog just appears.",
    "The confetti stays inside the card (the dialog is in the top layer, above any page-wide canvas) and is cleared when the dialog closes.",
    "Tier colours carry their values as fallbacks, so an app that installs only this item still gets bronze, silver and gold.",
    "Gradient ids come from useId, so many medals can share a page.",
  ],
  states: [
    { state: "Open", moves: "The dialog fades up 4px; the medal pops in from 55% with a slight turn; the rays swing open behind it", timing: "180ms; 670ms pop after 80ms; 760ms" },
    { state: "Confetti", moves: "About 70 pieces burst up from behind the medal and fall inside the card", timing: "after 220ms, about 2.5s" },
    { state: "Close", moves: "The dialog fades out; pieces are cleared", timing: "120ms" },
    { state: "Reduced motion", moves: "Appears and closes without movement; no confetti", timing: "0ms" },
  ],
  worksWith: [
    { slug: "streak-calendar", title: "Streak Calendar", note: "Open the celebration when a streak reaches a milestone." },
    { slug: "confetti", title: "Confetti", note: "The engine behind the shower, for bursts outside a dialog." },
  ],
  notes: [
    {
      title: "Celebrate without pressure",
      paragraphs: ["Show it once, right after the moment it marks, and let one press end it. Keep the copy about what the person did, not about what they might lose; \"Next\" works best as an invitation without a deadline."],
    },
  ],
  whenToUse: ["A rare moment worth a pause: the first time, a round number, a long run."],
  whenNotToUse: ["Routine success (a saved form, a sent message): a toast or an inline check is enough.", "Several achievements at once: show them together on a summary instead of one dialog after another."],
};

export default meta;
