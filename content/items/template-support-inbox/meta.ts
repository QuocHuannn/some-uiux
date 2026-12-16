import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-support-inbox",
  title: "Support Inbox",
  description:
    "A shared inbox for a customer care team, on the App Shell. Views (Open, Mine, Unclaimed, Snoozed, Done) sit in the sidebar above each teammate and how full their queue is. The list searches people, subjects and messages, narrows to one channel and sorts by the latest message or the reply that is due first; rows can be selected for bulk moves. The open conversation reads as email cards or chat bubbles with team notes, events and shared photos, and the composer writes replies or notes, inserts quick replies and takes attached or dropped files. Beside it sit the customer's bike and plan, priority, tags and a workshop repair. Every move can be undone from its toast, and a chat answers back while you work.",
  section: "Templates",
  category: "AI apps",
  usedFor: ["A care desk whose people claim, park and close conversations with customers", "A product screen that needs the queue, the conversation and the customer's account side by side", "Keyboard-first triage with undo"],
  examples: [
    { title: "Support Inbox", controls: [], registry: ["template-support-inbox"] },
    { title: "Live chat", controls: [], registry: ["template-support-inbox"] },
  ],
  registry: ["template-support-inbox"],
  props: [
    {
      rows: [
        { name: "conversations", type: "InboxConversation[]", default: "nine sample conversations", description: "{ id, ref, customer, subject, channel, status, priority, tags, assignee, unread, replyBy?, age, wakes?, items, script? }. channel: email, chat or sms; status: open, snoozed or done; replyBy: minutes left to answer (negative when late); items: messages, team notes and events." },
        { name: "customers", type: "InboxCustomer[]", default: "sample riders", description: "{ id, name, email, phone?, city, localTime, since, plan, bike, monthly, nextCharge, deposit, repair?, earlier }. repair: { id, title, stages, stage } draws the progress strip." },
        { name: "teammates / me", type: "InboxTeammate[] / string", default: "four people / first teammate", description: "{ id, name, role?, capacity, away? }. Teammates fill the sidebar's Team group and the assign menus; away replaces their load bar. me decides Mine, A and who replies." },
        { name: "tags / savedReplies", type: "InboxTag[] / InboxSavedReply[]", default: "six tags / four replies", description: "Tags: { id, label, tone }. Quick replies: { id, label, text }, where {first} becomes the customer's first name." },
        { name: "workspace", type: "string", default: '"Spokewise Care"', description: "Name in the switcher and the breadcrumb." },
        { name: "defaultView / defaultOpen", type: "InboxView / string", default: '"open" / first in the view', description: 'Where it opens. Views: "open", "mine", "unclaimed", "snoozed", "done" or "team:<id>". With defaultOpen a phone starts on the conversation.' },
        { name: "onConversationsChange", type: "(conversations) => void", description: "The whole list each time something changes (a move, a message, a note, a read, an Undo). Persist it here." },
        { name: "onSend", type: "(conversation, text, files) => void", description: "Each reply you send (team notes are not sent)." },
        { name: "layout", type: '"fill" | "page"', default: '"fill"', description: "fill: the inbox fills its parent, which needs a height, and each pane scrolls on its own. page: the screen is one viewport tall under a sticky topbar." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a screen shown inside another page: no second main landmark, and unique navigation labels." },
      ],
    },
  ],
  handles: [
    "Routes every change (done, reopen, snooze, assign, priority, tags) through one move that offers Undo in its toast; Undo restores those fields and keeps any reply written since.",
    "Opens the next conversation in the list when the open one leaves the view, and keeps keyboard focus in the list when you were there.",
    "Selects rows with their checkboxes or X; a select-all box with a mixed state sits in the bulk toolbar beside Done, Snooze and Assign for the selection.",
    "Shows email as cards and chat or text messages as bubbles; team notes sit in an amber card that never reaches the customer.",
    "Reads a reply-by budget per conversation: amber under 15 minutes, red once it is late.",
    "Inserts quick replies with the customer's first name, attaches files from the button or a drop anywhere on the conversation, and previews images in a dialog.",
    "Runs a scripted customer on chats: after your reply they type for a moment and answer, until the script runs out. Replace it with your live channel.",
    "Docks the customer panel from 1280px (hide it with the panel button), opens it as a sheet from 768px, and on phones swaps between the list and the conversation with a Back button.",
  ],
  states: [
    { state: "Mark done, snooze or assign away", moves: "The row folds its height away; Undo opens it back", timing: "glide" },
    { state: "Open a conversation with the pointer", moves: "The thread fades in once; J, K and the arrows switch at once", timing: "200ms" },
    { state: "Send a reply or note", moves: "It rises 6px into the thread, which scrolls to the bottom", timing: "glide" },
    { state: "Customer typing", moves: "Three dots pulse in a bubble", timing: "1s loop" },
    { state: "Reduced motion", moves: "No folds, rises, fades or pulsing dots; every final state still shows, and the chat still answers", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App shell", note: "Installed with it. Views and teammates are its sidebar, the panes are its page." },
    { slug: "menu", title: "Menu", note: "Installed with it. Assign, snooze, channel, sort, tags and quick replies are menus." },
    { slug: "segmented-control", title: "Segmented control", note: "Installed with it. Reply or note, and the priority." },
    { slug: "toast", title: "Toast", note: "Installed with it. Every move offers Undo." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "With focus anywhere in the inbox outside a text field, J and K open the next and previous conversation, E marks it done or reopens it, H snoozes it for three hours, A assigns it to you, X selects it, R and N jump to the composer as a reply or a team note, / goes to search and ? lists the keys. With rows selected, E, H and A act on the selection. Escape clears the selection, and on a phone returns to the list.",
        "The list has one tab stop: Up, Down, Home and End move through it and open the conversation they land on (on a phone they only move focus; Enter opens). In the composer, Cmd or Ctrl + Enter sends.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Rows are buttons with aria-current on the open conversation, and an unread row says so first. The row checkboxes stay out of the tab order (X and the bulk bar's select-all reach them).",
        "Moves, sends, incoming chat replies, attached files and view changes are read once from a polite live region; the typing bubble is a status named after the customer.",
        "Focus never drops to the page: when a conversation leaves the list, focus goes to the next row (or to the empty-list message), Back returns it to the row you came from, and removing a file returns it to the composer. The shortcut list and the image preview are modal dialogs that give focus back to what opened them.",
      ],
    },
  ],
  whenToUse: ["A support or success team answering customers by email, chat and text from one queue.", "Any screen where people claim, park and close items with keyboard speed and a way back."],
  whenNotToUse: ["Agents and people sharing a queue, measured by SLA and resolution rate: use [Support Ops](/docs/template-support-ops).", "Personal email with accounts, labels and compose: use [Mail](/docs/template-mail)."],
};

export default meta;
