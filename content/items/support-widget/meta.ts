import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "support-widget",
  title: "Support Widget",
  description:
    "One help entry point in the corner of an app: a Help pill opens a panel with three views that slide the way you go. Home searches the guides as you type, with matches marked, and offers guides suggested for the page and topic chips; a guide reads in place and asks whether it helped; the chat sends your message to the team with starter questions, a typing indicator and Retry. Replies that land while the panel is closed show a count on the pill.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["The help button of a SaaS app", "Deflecting common questions to guides before a chat", "A team inbox chat without a separate support page"],
  examples: [
    { title: "Support Widget", controls: [], registry: ["support-widget"] },
    { title: "Your help center", controls: ["Panel", "Open help", "Inbox", "Answers Unreachable", "Callbacks"], registry: ["support-widget", "button", "segmented-control"] },
  ],
  registry: ["support-widget"],
  props: [
    {
      rows: [
        { name: "guides", type: "HelpGuide[]", default: "six sample guides", description: "{ id, title, summary, topic, minutes, updated, body }. body is a list of { kind: \"text\", text } and { kind: \"tips\", items } blocks. Topics come from the guides, in order of first use." },
        { name: "suggested", type: "string[]", description: "Guide ids listed on Home before anything is typed. Pick them for the page the person is on." },
        { name: "team / replyTime", type: "{ name, avatar? }[] / string", description: "Avatars in the header (first three) and the line under the title. The first person greets the chat and signs the replies." },
        { name: "starters", type: "string[]", description: "Questions offered in an empty chat. They go away after your first message." },
        { name: "onSend", type: "(message, signal) => Promise<string | void>", description: "Forward the message to your inbox. Resolve with the reply text to show it in the thread, or with nothing; a rejection marks the message Not sent with Retry. Without it only the sample help center has a chat, with simulated replies." },
        { name: "onFeedback", type: "(guideId, helpful) => void", description: "The answer to Did this answer your question." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", description: "Controlled or uncontrolled panel. The pill and Escape call onOpenChange." },
        { name: "searchGuides", type: "(guides, query) => HelpGuide[]", description: "The matching the widget uses (every word in the title, summary or topic; title matches first), exported to reuse on your server or replace." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of guides, suggested, team, replyTime or starters is given. Pass one, and what is missing is left out. The chat needs onSend." },
      ],
    },
  ],
  handles: [
    "Search filters as you type, marks the matched words and says how many guides match; with no match it offers to ask the team with the query already in the message",
    "Arrow Down from search walks the results and Arrow Up from the first one climbs back into the field; pressing Enter while typing jumps straight to the best match, and Escape clears a typed query before it closes the panel",
    "Views slide forward into a guide or the chat and back to where you came from, and focus lands on the guide title, the message box or the row you left",
    "Answering Did this answer your question swaps the buttons for a thank you that takes focus",
    "The chat keeps running while the panel is closed; a reply then shows a red count on the pill and is announced",
    "The panel is at most 22rem wide and 33rem tall inside its corner, long titles wrap, and the message box grows with what you write",
  ],
  states: [
    { state: "Closed", moves: "Help pill in the corner, with a count when replies wait", timing: "200ms pop on change" },
    { state: "Opening", moves: "Panel scales up from the pill's corner and fades in; focus to search", timing: "180ms" },
    { state: "Searching", moves: "Results filter on each key with marks; count announced", timing: "instant" },
    { state: "Guide / Chat", moves: "View slides in from the side it comes from", timing: "240ms" },
    { state: "Waiting for a reply", moves: "Typing indicator under your message", timing: "until onSend settles" },
    { state: "Not sent", moves: "Red Not sent with Retry under the message", timing: "instant" },
    { state: "Reduced motion", moves: "No scale, slide or pop; views and the panel switch at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "assistant-launcher", title: "Assistant Launcher", note: "A chat-only launcher for an AI assistant." },
    { slug: "help-center", title: "Help Center", note: "The full help site the guides come from." },
    { slug: "template-support-ops", title: "Support Ops", note: "Where the team answers these chats." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The pill has aria-haspopup=\"dialog\", aria-expanded and a name that includes waiting replies. The panel is a non-modal dialog named by its title, which reads Help or Chat with the first team member; Escape anywhere in it closes it and puts focus back on the pill.",
        "Search is a searchbox that controls the results; topics are pressed toggles in a named group. Each guide row is a button. Messages sit in a role=\"log\" list, the typing indicator is a labelled status, and the starters a named group.",
        "Controls that go away hand focus on: starters and Retry to the message box, the feedback buttons to the thank you line, Back to the row or guide you came from. View changes, search counts, sends and replies are announced politely.",
      ],
    },
    {
      title: "Placing it",
      paragraphs: [
        "The widget fills its nearest positioned ancestor and sits in its bottom-right corner, so the docs can show it inside a frame. In an app, render it once near the root inside a fixed, full-screen wrapper that lets clicks through (pointer-events: none on the wrapper; the widget turns them back on for itself).",
      ],
    },
  ],
  whenToUse: ["An app wants one corner button for guides and a chat with people.", "Common questions should meet a guide before they reach the inbox."],
  whenNotToUse: [
    "A chat with an AI assistant and no guides: use [Assistant Launcher](/docs/assistant-launcher).",
    "A full help site with categories and article pages: use [Help Center](/docs/help-center).",
    "A short tip next to one control: use [Popover](/docs/popover).",
  ],
};

export default meta;
