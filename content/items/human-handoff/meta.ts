import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "human-handoff",
  title: "Human Handoff",
  description: "A support chat where the AI assistant passes the customer to a person without making them start over. Reach a person drops a handoff card into the thread with the brief the assistant hands on, the place in the queue and the usual wait; a divider marks when someone joins, the header says who is on the other end, and nobody being free ends in a plain note with Try again. Your help desk owns the stage and the messages.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Support widgets where an assistant answers first", "Escalating to a person with context", "Showing customers what was shared with the team", "Explaining an AI-to-human flow on a product page"],
  examples: [
    { title: "Human Handoff", controls: ["Queue", "Next in line Third in line Desk closed", "Demo", "Start over"], registry: ["human-handoff", "button", "segmented-control"] },
    { title: "Every stage", controls: ["Stage", "AI Queued Joined Solved Nobody free"], registry: ["human-handoff", "segmented-control"] },
  ],
  registry: ["human-handoff"],
  props: [
    {
      rows: [
        { name: "stage", type: "\"ai\" | \"queued\" | \"joined\" | \"solved\" | \"unstaffed\"", default: "\"ai\"", description: "Set queued once your desk has the ticket, joined when a person picks it up, unstaffed when the queue gives up and solved when the case is closed." },
        { name: "entries", type: "HandoffEntry[]", description: "Messages { id, author: \"customer\" | \"ai\" | \"human\", text, sentAt? } in order, plus one { id, kind: \"handoff\" } marking the spot for the handoff card. A join divider is added above the first message from the person." },
        { name: "typingBy", type: "\"ai\" | \"human\" | null", description: "Who is writing right now: the AI gets a soft Writing… line, the person three dots that carry their name." },
        { name: "brief", type: "{ summary, facts?: { label, value }[] }", description: "The context the assistant passes on, folded into the handoff card. Give it the same facts the ticket in your desk gets." },
        { name: "queuePosition / wait", type: "number / string", description: "Read on the card while queued: Next in line, or 2nd in line · usually about 3 min. Left out, no wait is named." },
        { name: "assistant / agent", type: "{ name, mark? } / { name, team?, photo?, since? }", default: "{ name: \"Assistant\" }", description: "The AI that answers first and the person who takes over. Once joined, the person's face and team fill the header and since goes on the join divider." },
        { name: "onSend / onAskForPerson / onLeaveQueue / onQueueAgain", type: "(text) => void / () => void", description: "Each handler switches on its own control: the input row, Reach a person under the newest AI reply, Leave the queue and Try again on the card." },
        { name: "title / subtitle / placeholder / height / announce", type: "string / string / string / number | string / string", default: "\"Support\" / – / per stage / 560", description: "Header lines, the input hint (Ask …, Anything to add while you wait?, Reply to …), the card's fixed height, and a line for screen readers to speak once." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of entries, brief or agent is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Reach a person shows under the newest AI reply only in the ai stage, and hides while the AI is writing.",
    "One handoff card changes in place: queued with a scanning line and the place in line, handed over with a check, or nobody free with an alert, the brief kept under it in every case.",
    "The header pill pairs an icon with who is answering: the AI, In the queue, Maya is here, Solved or Nobody free; a new label settles in with a small rise.",
    "Dividers mark the start, the moment a person joins (with their face and time) and the close.",
    "The thread scrolls inside a fixed height and follows new messages unless the reader has scrolled up.",
    "Dots, the scanning line and the Writing… shimmer pause while the card is off screen.",
  ],
  states: [
    { state: "AI", moves: "Messages rise in; Writing… shimmers while the AI writes", timing: "200ms, 1.6s shimmer" },
    { state: "Queued", moves: "The card rises into the thread; a short line scans its track; the place in line counts down", timing: "1.8s scan loop" },
    { state: "Joined", moves: "Join divider, then dots while the person types; the header and card titles settle to the new labels", timing: "1.2s dots, 180ms labels" },
    { state: "Nobody free / solved", moves: "Card shows the alert or the check; a closing divider for solved", timing: "180ms" },
    { state: "Reduced motion", moves: "No rises, scan, dots or shimmer; every stage and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chat-thread", title: "Chat Thread", note: "A richer thread with reactions and attachments, for chats without a handoff." },
    { slug: "support-widget", title: "Support Widget", note: "The corner help entry point this chat can live in." },
    { slug: "template-support-inbox", title: "Support Inbox", note: "The agent's side of the same conversation." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its title. Messages sit in a role=log list that takes focus with Tab, so the history can be scrolled from the keyboard, and every bubble starts with its author's name for screen readers. A polite status line speaks each stage once (queued with the place in line, who joined, solved, nobody free) plus any announce text.",
        "No stage is told by colour alone: an icon always comes with a word. The brief's toggle reports aria-expanded and points at its panel; the dots are labelled with the person who is writing. When Reach a person, Leave the queue or Try again disappears under focus, focus moves to the card's next action or to the input, never to the page.",
      ],
    },
  ],
  whenToUse: ["A customer chat where an assistant answers first and escalates to a person, and the customer should see what was passed on."],
  whenNotToUse: [
    "Work passed between agents inside a run: use [Agent Handoff](/docs/agent-handoff).",
    "A plain chat with one assistant: use [Chat Thread](/docs/chat-thread).",
  ],
};

export default meta;
