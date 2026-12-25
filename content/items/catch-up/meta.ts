import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "catch-up",
  title: "Catch Up",
  description:
    "The card someone sees after a few days off. It lists how many updates piled up in each connected tool, and one button turns them into a handful of one-line summaries sorted by urgency: what is waiting on you, what was decided, what was released and what is worth knowing. Lines arrive a few words at a time into space held for them, each with its source, the people involved and a link back, and clearing a line folds it away until nothing is left to read.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["A home or inbox screen on the first visit after time away", "Turning hundreds of notifications into five to ten lines", "A Monday digest inside a product", "Previewing what a scheduled summary email would say"],
  examples: [
    { title: "Catch Up", controls: ["Starts", "When in view On the button", "Demo", "Reset the card"], registry: ["catch-up", "segmented-control", "button"] },
    { title: "Your own digest", controls: ["Next run", "Fails once Succeeds Nothing new", "Last callback"], registry: ["catch-up", "segmented-control"] },
  ],
  registry: ["catch-up"],
  props: [
    {
      rows: [
        { name: "generate", type: "(range, signal) => Promise<CatchUpItem[]>", default: "the sample", description: "Returns the lines for one range. The signal aborts on Stop, on a range change and on unmount. Throwing shows the message in an alert and turns the footer button into Try again. Without it only the sample plays, a museum team's digest that says nothing was read; your own ranges and counts show without a button." },
        { name: "CatchUpItem", type: "{ id, section, source, text, context?, when?, people?, href? }", description: "section is \"action\", \"decided\", \"released\" or \"noted\" and fixes the group; groups always appear in that order and hide when empty. text is one sentence. people shows up to three faces and the first name with a count." },
        { name: "ranges", type: "{ value, label, since, action? }[]", default: "Day, 3 days, Week", description: "The segments. since ends the summary line before a run (\"151 updates since Sat 12 Dec\"); action is the button text, by default \"Summarize the last\" plus the label." },
        { name: "range / defaultRange / onRangeChange", type: "string", default: "the second range", description: "Changing the range while a digest is showing builds it again for the new range." },
        { name: "counts", type: "Record<range, Partial<Record<source, number>>>", default: "sample counts with the sample", description: "Unread totals per source for each range, shown in the source grid and added up in the summary line. The keys also decide which sources appear while reading." },
        { name: "sources", type: "Record<string, { label, unit, icon? }>", default: "chat, tracker, code, mail", description: "Names, count nouns and glyphs per source id, merged over the four built-in kinds. Use it to rename them or add your own." },
        { name: "onOpen", type: "(item) => void", description: "The jump link. Without it a line with a safe href opens in a new tab, and a line without one announces that opening is simulated." },
        { name: "onMarkRead", type: "(ids: string[]) => void", description: "Called with one id from a line's check button, or with every open id from Clear all." },
        { name: "model", type: "{ name; mark? } | null", default: 'for the sample, { name: "Lumen 4 Mini" }', description: "Named in the footer with a neutral spark unless you pass a mark; null leaves the footer to the button." },
        { name: "title", type: "string", default: '"Since you left"', description: "Card heading; also names the region." },
        { name: "autoStart", type: "boolean", default: "true for the sample, false with generate", description: "Runs once when a third of the card first scrolls into view." },
        { name: "className", type: "string", description: "On the root section, which is at most 600px wide and otherwise as wide as its parent." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of generate, ranges, counts or sources is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Before a run the card shows each source with its unread count; while reading, a spinner steps down the list and turns into a check per source, and the last check waits for your generate call",
    "Every line keeps its full height from the start behind two skeleton bars, then the words fade in four at a time every 34ms, so nothing below jumps while it writes",
    "The meta line and the two buttons appear only when a line has finished, and unfinished lines stay out of the tab order and away from screen readers",
    "Clearing a line folds its row shut in 200ms; a group with nothing left folds the same way, and focus lands on the next line's check, or on the footer button when the list is empty",
    "Panels swap with a 100ms fade out and a 160ms fade in while the card tweens from the old height to the new one",
    "Stop aborts the request, a new range aborts and restarts it, and unmount aborts it too; every timer and frame is cleared",
  ],
  states: [
    { state: "Idle", moves: "Source grid with counts; the summary line totals them", timing: "static" },
    { state: "Reading", moves: "Spinners turn into checks one source at a time", timing: "380ms apart" },
    { state: "Writing", moves: "Skeleton bars give way to words fading in", timing: "4 words / 34ms, 150ms fade" },
    { state: "Clear a line", moves: "Row folds; group folds when empty; counts swap", timing: "200ms" },
    { state: "All read", moves: "Panel crossfades to a check with Check again", timing: "100ms out, 160ms in" },
    { state: "Nothing new", moves: "A quiet note instead of groups", timing: "160ms" },
    { state: "Error", moves: "Alert with the message; the footer button becomes Try again", timing: "160ms" },
    { state: "Reduced motion", moves: "The finished digest appears at once; folds, fades and the height tween are dropped; spinners hold still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-inbox", title: "Agent Inbox", note: "Where the lines that wait on you can be worked through one by one." },
    { slug: "activity-feed", title: "Activity Feed", note: "The full, unsummarized stream behind the digest." },
    { slug: "notification-center", title: "Notification Center", note: "Live notifications while the person is around." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a region named by its heading, and each group is a region named by its own heading with the open count. Screen readers hear where each line came from before the sentence (\"Chat: …\"), and the open and check buttons are described by the sentence they act on.",
        "One polite status announces the steps: reading, the finished digest with how many lines wait on you, each cleared line with what is left, everything read, stops and the simulated jump links. Errors use role alert. Each group has a glyph next to its name, and reading shows a spinner that becomes a check, so no state depends on colour.",
      ],
    },
    {
      title: "Writing the lines",
      paragraphs: [
        "Write each line as the outcome in one sentence and keep the people, the channel and the time in their own fields. Put a line under action only when the reader has to do something; everything else belongs in the other three groups.",
      ],
    },
  ],
  whenToUse: ["Coming back after time off, when the first question is what happened and which parts need action.", "Any digest where each line links back to where it happened."],
  whenNotToUse: [
    "A live feed where every event matters: use [Activity Feed](/docs/activity-feed).",
    "Approving what agents want to do: use [Agent Inbox](/docs/agent-inbox).",
    "A long report with paragraphs and sources: use [Research Run](/docs/research-run).",
  ],
};

export default meta;
