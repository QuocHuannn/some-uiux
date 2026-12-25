import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-find-a-time-across-zones",
  title: "Find a time across zones flow",
  description: "Ask for a meeting with people in other cities, pick one of three times that suit everyone, approve the invites, and see it on your day. Steps: Ask, Approve invites, Sent, Agenda.",
  section: "Flows",
  category: "Scheduling flows",
  usedFor: ["Schedule across time zones", "Let an agent rank meeting times", "Approve invites before they go out", "Show everyone's local time", "Land the meeting on your day"],
  examples: [
    { title: "Ask", controls: ["Restart"], registry: ["flow-find-a-time-across-zones"] },
    { title: "Approve invites", controls: ["Restart"], registry: ["flow-find-a-time-across-zones"] },
    { title: "Sent", controls: ["Restart"], registry: ["flow-find-a-time-across-zones"] },
    { title: "Agenda", controls: ["Restart"], registry: ["flow-find-a-time-across-zones"] },
  ],
  registry: ["flow-find-a-time-across-zones", "schedule-assistant", "day-agenda"],
  props: [
    {
      title: "FindATimeAcrossZonesFlow",
      rows: [
        { name: "prompt", type: "string", description: "What the person asked, shown as their message." },
        { name: "plan / planTitle", type: "PlanStep[] / string", default: "\"Find a time\"", description: "The agent's steps and their heading. The plan folds to one line once the invites are out." },
        { name: "tools / actors", type: "Span[] / Actor[]", description: "Tool calls behind the steps, folded under the plan until the invites are out." },
        { name: "proposals", type: "SlotProposal[]", description: "Ranked slots, best first, each with a reason and everyone's local time. `findSlots` makes them." },
        { name: "conflicts", type: "SlotConflict[]", default: "[]", description: "Times ruled out, struck through with the reason." },
        { name: "timeZone", type: "string", default: "the viewer's", description: "The asker's IANA zone; slots and the agenda are written in it. Server HTML shows UTC until the browser reads the viewer's zone." },
        { name: "value / defaultValue / onValueChange", type: "string / (id) => void", default: "the first proposal", description: "The picked slot. Picking one from the ask moves the flow to the approval." },
        { name: "invite", type: "(slot) => { title, detail?, sent? }", default: "the event, its day and time", description: "What the approval asks, the invite preview and the line once sent." },
        { name: "status", type: "\"proposing\" | \"sent\"", description: "Control the sent line yourself; otherwise it shows once onApprove resolves." },
        { name: "onApprove", type: "(slot) => void | Promise", description: "Send the invites. The flow moves to Sent once it resolves; a rejection keeps the approval with the error." },
        { name: "onDeny", type: "(slot) => void", description: "The person declined: nothing goes out, and Pick again opens the slots." },
        { name: "onUndo", type: "(slot) => void", description: "Undo on the sent line: take the invites back. The flow returns to the approval." },
        { name: "agenda", type: "AgendaEvent[]", default: "[]", description: "Your events, beside the approval and in the agenda. The new meeting is added to them." },
        { name: "eventTitle / people", type: "string / AgendaPerson[]", default: "\"Meeting\"", description: "The new meeting's title and who it is with, for its avatars and the awaiting-reply line." },
        { name: "onEventClick", type: "(event) => void", description: "Open an event from the agenda." },
        { name: "empty", type: "ReactNode", default: "a line to ask again", description: "Shown under the ask when no slot works for everyone." },
        { name: "locale / hourCycle", type: "string / \"12\" | \"24\"", default: "\"en-US\" / the locale's", description: "How the agenda writes days and times." },
        { name: "stage / defaultStage / onStageChange", type: "\"ask\" | \"approve\" | \"sent\" | \"agenda\"", default: "\"ask\"", description: "Controlled or uncontrolled stage. Leave `stage` out and the flow keeps its own." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Ask", moves: "The message, the agent's steps and tool calls, three ranked slots with everyone's local time and the ruled-out days struck through. Picking a slot opens the approval.", timing: "until a slot is picked" },
    { state: "Empty", moves: "No slot works for everyone: every day is struck through with its reason and a line asks for another week.", timing: "until the ask changes" },
    { state: "Approve invites", moves: "The picked slot is ringed, the invite waits with its recipients and Approve / Deny, and the day's agenda shows the meeting as Proposed. Nothing is sent yet.", timing: "until the person answers" },
    { state: "Sent", moves: "The plan folds to one line, the other slots dim and the sent line has Undo; the agenda shows the meeting as Invited. Open your day moves on.", timing: "as soon as onApprove resolves" },
    { state: "Agenda", moves: "The Day Agenda on the meeting's day with the new event, Invited and awaiting replies. Back to the assistant returns.", timing: "stays" },
  ],
  worksWith: [
    { slug: "schedule-assistant", title: "Schedule Assistant", note: "The ask, the agent's work, the ranked slots and the approval: the first three steps." },
    { slug: "day-agenda", title: "Day Agenda", note: "The month and the day with the new meeting in it." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-find-a-time-across-zones.json`. The flow file is yours to edit; it only moves between the blocks and keeps the picked slot.",
        "Rank the slots with `findSlots` (exported by Schedule Assistant) from everyone's busy blocks and working hours, and pass the agent's steps and tool calls as `plan` and `tools`. Send the invites in `onApprove` and take them back in `onUndo`; put the person's events in `agenda` so the picked day reads true.",
      ],
    },
  ],
  whenToUse: ["People in different time zones need one meeting, and an agent reads their calendars to rank the times.", "Invites must not go out until a person has seen the time and the recipients."],
  whenNotToUse: [
    "A guest books one of your free times: use the [Book a meeting flow](/docs/flow-book-a-meeting).",
    "Everyone is in one zone and you only need the day: use [Day Agenda](/docs/day-agenda).",
  ],
};

export default meta;

export const flow: FlowSpec = {
  order: 6,
  domain: "scheduling",
  blocks: ["schedule-assistant", "day-agenda"],
  states: ["empty", "approval", "ready", "done"],
  phone: true,
  steps: [
    {
      id: "ask",
      label: "Ask",
      hint: "3 slots that work",
      caption: "The ask, the agent's steps and tool calls, then ranked slots with a reason and everyone's local time; ruled-out days are struck through.",
      state: "ready",
      data: ["prompt", "plan?", "tools?", "proposals", "conflicts?", "timeZone?"],
      callbacks: ["onValueChange(id)"],
    },
    {
      id: "approve-invites",
      label: "Approve invites",
      hint: "Nothing sent yet",
      caption: "The picked slot is ringed and the invite waits with its recipients; beside it the day shows the meeting as Proposed. Approve sends, Deny keeps everything as it was.",
      state: "approval",
      data: ["invite?"],
      callbacks: ["onApprove(slot)", "onDeny(slot)"],
    },
    {
      id: "sent",
      label: "Sent",
      hint: "Invites out",
      caption: "The plan folds to one line, the other slots dim and the sent line offers Undo; the meeting now reads Invited on the day.",
      state: "done",
      data: ["status?"],
      callbacks: ["onUndo(slot)"],
    },
    {
      id: "agenda",
      label: "Agenda",
      hint: "On your day",
      caption: "The month with the meeting's day picked and the new event among the others, awaiting replies. Back to the assistant returns to the thread.",
      state: "done",
      data: ["agenda?", "eventTitle?", "people?"],
      callbacks: ["onEventClick(event)"],
    },
  ],
};
