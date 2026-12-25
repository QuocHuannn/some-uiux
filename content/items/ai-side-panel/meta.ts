import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-side-panel",
  title: "AI Side Panel",
  description:
    "An assistant that sits beside a document and can both read it and change it. Questions get streamed answers; a request for an edit comes back as a word diff, or a table with the new cells marked, that you apply or discard. Applying runs a soft tint across the changed block while the new text fades in, and an Undo pill stays above the message box. Select a passage on the page to hand it over as context. The dock slides shut beside the page, and in narrow containers the panel rises as a sheet instead.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["A copilot next to a spec, brief or record", "Edits that must be reviewed, applied visibly and undone", "Questions about one passage without leaving the page", "An assistant that never changes a document on its own"],
  examples: [
    { title: "AI Side Panel", controls: ["Panel starts", "Open Closed"], registry: ["ai-side-panel", "segmented-control"] },
    { title: "Your assistant", controls: ["Last callback"], registry: ["ai-side-panel"] },
  ],
  registry: ["ai-side-panel"],
  props: [
    {
      rows: [
        { name: "page", type: "{ title, meta?, blocks }", default: "a product brief", description: "Blocks are { id, type: \"heading\", text }, { id, type: \"paragraph\", label?, text } or { id, type: \"table\", label?, columns, rows }. Edits go to a local copy and come back to you in onApply and onUndo; a different object replaces that copy." },
        { name: "respond", type: "(request) => PanelReply | Promise<PanelReply>", default: "a scripted assistant for the sample; your own page shows without the panel", description: "Gets { prompt, page, selection?, signal } and returns { text, change? }. text is a string or an AsyncIterable of deltas; change is { blockId, after } with the whole new block. Stop aborts the signal; throwing shows the message with Retry. The scripted assistant fails once on a free-form question it has no answer for." },
        { name: "onApply / onUndo", type: "(change: AppliedChange, page) => void", description: "Called after Apply and after Undo with { blockId, before, after } and the page as it now is. Save the page here." },
        { name: "defaultOpen", type: "boolean", default: "true", description: "Whether the panel starts open." },
        { name: "suggestions", type: "string[]", default: "three for the sample brief", description: "Chips in the empty thread. Those not asked yet come back after each answer." },
        { name: "assistant", type: "{ name?, model?, mark? }", default: '{ name: "Assistant" }; for the sample, also model "Lumen 4"', description: "Used in the header, on the button that brings the panel back, on the selection button and in announcements." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. --su-side-panel-height sets the height (default 640px) and --su-side-panel-page the page measure (default 600px)." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of page, suggestions or assistant is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Answers arrive in chunks of three to eight words every 34ms, each fading in once; bursts drain faster so the text keeps up with the model",
    "An edit shows as real del and ins elements with Removed and Added for screen readers; a table edit shows the new table with every new header and cell marked",
    "Apply swaps the block: the previous words fade away quickly while the replacement fades in, a tint sweeps across once, and the height eases to fit",
    "The card's Apply and Discard row and its result line share one grid cell, so deciding never moves anything",
    "After Apply focus goes to the Undo pill, after Undo back to the card's Apply, and after Discard to the message box",
    "Selecting text inside one block shows an Ask button under it; the selection becomes a chip that is sent with the next message",
    "Closing narrows the dock to zero on the glide curve while the panel slides out, and the page widens; below 640px the panel is a sheet over a scrim and the page behind is inert",
  ],
  states: [
    { state: "Reading", moves: "Muted pulsing line", timing: "until the reply" },
    { state: "Streaming", moves: "Chunks fade in", timing: "34ms ticks, 150ms fade" },
    { state: "Change ready", moves: "Diff card fades in under the answer", timing: "160ms" },
    { state: "Apply", moves: "Tint sweep; old text out, new text in; height eases", timing: "900ms sweep; 100ms / 180ms" },
    { state: "Undo / discard", moves: "Result line crossfades in the card", timing: "150ms" },
    { state: "Close / open", moves: "Dock width and panel slide; sheet rises on phones", timing: "glide" },
    { state: "Error", moves: "Alert with Retry in the thread", timing: "instant" },
    { state: "Reduced motion", moves: "Chunks appear at once, no slide or sweep travel; the tint only fades", timing: "0ms" },
  ],
  worksWith: [
    { slug: "writing-assistant", title: "Writing Assistant", note: "A compact rewrite helper inside an editor's toolbar." },
    { slug: "ai-inline-edit", title: "AI Inline Edit", note: "Rewrites in place inside the document itself." },
    { slug: "chat-thread", title: "Chat Thread", note: "A full conversation without a document beside it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The panel is a complementary landmark with a name. Both the close control and the Ask button state aria-expanded and reference it through aria-controls. Escape from any control inside hides it and puts focus on the Ask button.",
        "A single polite status speaks each step: reading the page, a finished answer and the block it would change, an applied edit that can be undone, an undo, a discard, a stop or a failure. Every result pairs an icon with words, and the closed panel is inert so Tab never reaches it.",
      ],
    },
    {
      title: "Returning edits",
      paragraphs: ["Return an edit as data, the full new block under change.after, and keep the prose in text short. Forward the selection object to the model too; it holds which block was selected, that block's label and the words."],
    },
  ],
  whenToUse: ["An assistant beside a document or record that answers questions and proposes edits people approve one by one."],
  whenNotToUse: [
    "A conversation with no document: use [Chat Thread](/docs/chat-thread).",
    "Rewriting a passage in place: use [AI Inline Edit](/docs/ai-inline-edit).",
    "A small rewrite helper inside an editor: use [Writing Assistant](/docs/writing-assistant).",
  ],
};

export default meta;
