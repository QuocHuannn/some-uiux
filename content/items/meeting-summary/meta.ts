import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "meeting-summary",
  title: "Meeting Summary",
  description: "The notes an assistant leaves after a call: a header with the meeting, its time and who came, then key points, decisions, follow-ups and open questions, written out a few words at a time once the model has read the call. Any line opens the transcript passage behind it, follow-ups tick off with a strike that runs along the text and become tasks in one press, and the set copies as plain text.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Notes from a call recorder", "Stand-up and planning recaps", "Follow-ups turned into tracker tasks", "Checking a summary against what was actually said"],
  examples: [
    { title: "Meeting Summary", controls: [], registry: ["meeting-summary"] },
    { title: "Wired to your pipeline", controls: ["Next regenerate", "Works Fails"], registry: ["meeting-summary", "segmented-control"] },
    { title: "Edge cases", controls: ["Case", "Long text, many people No transcript"], registry: ["meeting-summary", "segmented-control"] },
  ],
  registry: ["meeting-summary"],
  props: [
    {
      rows: [
        { name: "notes", type: "MeetingNotes", default: "MEETING_SAMPLE", description: "title, when (display text), durationMinutes?, words?, attendees { name, avatar? }[], and the points, decisions, followUps and questions? lists. A line is { id, text, quote? } where quote is { speaker, at (seconds), text }; a follow-up adds owner?, due? (display text) and done?." },
        { name: "status / error", type: "\"summarizing\" | \"ready\" | \"error\" / string", description: "Set it from your pipeline. Without it the sample plays a demo, and your own notes show as they are (autoPlay plays the pass for them too): it waits until a quarter of it is visible, then reads for 1.4s. Ready with no lines shows the no-transcript state; error shows your message with Try again." },
        { name: "autoPlay / stream", type: "boolean / boolean", default: "true for the sample / true", description: "autoPlay: uncontrolled cards summarize when seen (false: start on the finished notes). stream: words arrive in small chunks when summarizing ends." },
        { name: "onCreateTask", type: "(item, signal) => Promise<{ reference?, url? } | void>", description: "Turns a follow-up into a task. Resolve with a reference for the chip (a url makes it a link); reject with an Error to show Retry with its message. The signal aborts on unmount and regenerate. Without it only the sample notes have the button, simulated." },
        { name: "onFollowUpChange", type: "(item, done) => void", description: "A follow-up was ticked or unticked; the card keeps the state itself." },
        { name: "onRegenerate", type: "() => void", description: "Wired to the rewrite button in the footer and to the retry on an error; without status the card also plays its demo again." },
        { name: "model / platform", type: "{ name, mark? } | null / ReactNode", default: "{ name: \"Lumen Swift 2\" } / camera glyph", description: "The model credited in the footer (null hides it) and the meeting app's mark in the header." },
      ],
    },
  ],
  handles: [
    "Summarizing shows a shimmering label with the transcript length over three placeholder bars; the demo holds still until the card is in view.",
    "Notes are written out two to six words every 40ms, section by section, each group fading in over 180ms; sections and their controls appear as their first line starts.",
    "A timestamp beside a line folds open the passage it came from, with the speaker and time; one passage is open at a time and Escape closes it.",
    "Ticking a follow-up fills the box, draws the tick and runs a 1px strike along the text across every wrapped line while it fades to muted; the header counts what is still open.",
    "Create a task spins, then becomes a chip with the reference (a link when you return a url); a failure shows Retry with the reason in its tooltip.",
    "Copy puts the notes on the clipboard as plain text with [x] marks on finished follow-ups; Regenerate aborts open task calls and runs the pass again.",
    "On a card narrower than 440px the faces move to their own row; under 480px each owner is shown by first name.",
  ],
  states: [
    { state: "Not yet in view", moves: "Static summarizing label and placeholders", timing: "none" },
    { state: "Summarizing", moves: "The label shimmers", timing: "1.4s pass, 1.6s shimmer loop" },
    { state: "Streaming", moves: "Chunks of words fade in line by line", timing: "40ms ticks, 180ms fade" },
    { state: "Quote", moves: "The passage folds open under its line", timing: "410ms glide" },
    { state: "Follow-up ticked", moves: "Tick draws, the strike runs along the text, the text mutes", timing: "200ms tick, 260ms strike" },
    { state: "Task", moves: "Spinner, then the chip pops in with a check, or Retry with an alert icon", timing: "180ms pop" },
    { state: "Error / no transcript", moves: "A titled message; Try again on errors", timing: "none" },
    { state: "Reduced motion", moves: "No stream, shimmer, fold, strike sweep or tick drawing; every end state and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "transcript-viewer", title: "Transcript Viewer", note: "The full recording with word timing, for when a quote is not enough." },
    { slug: "resolve-summary", title: "Resolve with Summary", note: "The same idea for a comment thread instead of a call." },
    { slug: "avatar", title: "Avatar", note: "Installed with it: the attendee stack and owner faces." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is an article named by the meeting title, with an h2 for the title and an h3 for each section. Follow-up boxes are buttons with role checkbox and aria-checked, named by the follow-up's text with a hit area wider than the box; task buttons are named for the follow-up they act on, and their name says when the task is being created, created or failed.",
        "Timestamps are buttons with aria-expanded and aria-controls naming who is quoted. A polite status region speaks the start and end of the pass, ticks, task results (including that the default is simulated) and copy; streamed words are not announced and the article is aria-busy while they arrive.",
        "When a line, box or Try again disappears under focus (a regenerate, a new status), focus moves to the card itself instead of falling to the page. A first name on screen still reads as the full name.",
      ],
    },
  ],
  whenToUse: ["Showing AI notes for one recorded meeting, where people check lines against the transcript and act on the follow-ups."],
  whenNotToUse: [
    "Summing up a written discussion: use [Resolve with Summary](/docs/resolve-summary).",
    "Reading or replaying the whole call: use [Transcript Viewer](/docs/transcript-viewer).",
  ],
};

export default meta;
