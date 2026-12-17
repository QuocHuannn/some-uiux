import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ticket-router",
  title: "Ticket Router",
  description: "A live triage card for inbound messages. Each one takes the stage in turn: a classifier reads it, labels what the sender wants, how they sound and how sure it is, and names the team it belongs to. Then the message lands in that team's row with the next person in the rota, and the row's count rolls on. Anything the model is unsure about stops on a Needs a person shelf, where one press sends it to the suggested team. Pause stops the flow; a failed read offers Retry or Ask a person.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["Support and guest-services triage", "A helpdesk dashboard tile showing routing as it happens", "Reviewing a classifier's low-confidence calls", "Product demos of AI routing"],
  examples: [{ title: "Ticket Router", controls: ["Queue", "Keep coming Ten, then stop", "Failure", "Make the next read fail"], registry: ["ticket-router", "segmented-control", "switch"] }],
  registry: ["ticket-router"],
  props: [
    {
      rows: [
        { name: "tickets", type: "{ id, channel, from, subject, preview, at? }[]", description: "Messages in the order they are read. channel is email, chat, sms or voicemail, shown as a neutral glyph. Append to keep a finished queue going." },
        { name: "lanes", type: "{ id, label, people?, count? }[]", description: "Team rows. people take tickets in turn; count is what the team had before the card mounted." },
        { name: "classify", type: "(ticket, { signal }) => Promise<{ intent, mood, confidence, lane }>", description: "Your classifier. mood is calm, neutral or upset; lane is a lane id (an unknown id goes to the shelf). Pausing, going off screen or unmounting aborts the signal and the call reruns on resume. Throw to show Retry and Ask a person." },
        { name: "reviewBelow", type: "number", default: "0.75", description: "Below this confidence the ticket waits on the Needs a person shelf, with the model's pick as the suggestion." },
        { name: "loop", type: "boolean", default: "false", description: "Start over when the queue runs out. Off, the stage says All caught up." },
        { name: "paused / defaultPaused / onPausedChange", type: "boolean / boolean / (paused) => void", description: "The Pause and Resume button." },
        { name: "onRoute / onReview / onError", type: "(ticket) / (ticket, laneId) / (ticket, error)", description: "A ticket landed (lane null means it went to the shelf), a person sent a waiting one on, or the classifier threw." },
        { name: "pace", type: "number", default: "2200", description: "Roughly how long each ticket spends on stage, in ms." },
        { name: "title / model", type: "ReactNode / string", default: '"Inbound triage" / "Lumen Swift 2 mini"', description: "Card heading and the classifier named under it." },
        { name: "simulated", type: "boolean", default: "false", description: "Adds Simulated, nothing was sent to the announcements." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Four beats per ticket: it fades up onto the stage, a shimmer says the model is reading, the intent, mood and confidence chips arrive 60ms apart with the target team, then it leaves and lands",
    "Only a single timer or classifier call is ever in flight; Pause, the card leaving the screen, a hidden tab or unmounting stops it, and a call in flight is aborted and asked again on resume",
    "A landing swaps the team's latest line with a short tint and rolls its count on the kit odometer; the assignee is the next person in that team's rota",
    "The shelf lists waiting tickets oldest first, so a new arrival never moves a button from under the pointer, and the flow holds while the pointer or focus is on the shelf",
    "Sending a waiting ticket on moves focus to the next waiting ticket, else the previous one, else the shelf heading; Retry and Ask a person hand focus to Pause",
    "A looping queue keys each pass separately, and history is capped at 80 tickets while the counts keep adding up",
    "Routing that happens on its own is never announced; pause, resume, retry and sending a ticket on are",
  ],
  states: [
    { state: "Reading", moves: "Ticket on stage, shimmering line with the model name", timing: "220ms in" },
    { state: "Labelled", moves: "Intent, mood and confidence chips, then the target team", timing: "60ms stagger" },
    { state: "Landed", moves: "Ticket leaves the stage; team row tints and its count rolls", timing: "260ms out, 900ms tint" },
    { state: "Unsure", moves: "Target reads Review; the ticket joins the shelf with Send to its suggested team", timing: "220ms in" },
    { state: "Failed read", moves: "Reason on stage with Retry and Ask a person; the flow waits", timing: "instant" },
    { state: "Paused / holding", moves: "Header says Paused, Holding while you review or Waiting off screen", timing: "160ms swap" },
    { state: "All caught up", moves: "Empty stage with a check", timing: "-" },
    { state: "Reduced motion", moves: "No fades or rises; beats shortened to at most 400ms each", timing: "-" },
  ],
  worksWith: [
    { slug: "template-support-ops", title: "Support Ops", note: "The full support desk this could sit on top of, with the queue table and ticket drawer." },
    { slug: "template-support-inbox", title: "Support Inbox", note: "A shared inbox for working the tickets once they are routed." },
    { slug: "agent-inbox", title: "Agent Inbox", note: "When the review shelf grows into a queue of its own." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The root is a section named after its heading; the stage is aria-busy while a ticket is read, team rows are a list, and the shelf is a list labelled by its heading. Mood and confidence are words, not colours; the channel glyph comes with hidden text naming the channel.",
        "Each waiting ticket's button names the ticket and the team (Send Charged for the minibar twice to Front desk). A polite status region speaks only for what a person does. Pause and Resume are one button whose label swaps in reserved width.",
      ],
    },
  ],
  whenToUse: ["Showing an AI classifier routing inbound messages to teams as it happens, with a person in the loop for the uncertain ones."],
  whenNotToUse: [
    "Working through tickets with search and bulk actions: use [Support Inbox](/docs/template-support-inbox).",
    "One tool call inside a chat transcript: use [Tool Call Card](/docs/tool-call-card).",
  ],
};

export default meta;
