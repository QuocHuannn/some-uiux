import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-mail",
  title: "Mail",
  description:
    "A mail client for a product with an agent in it: accounts and mailboxes in a rail, a thread list with search, unread, labels and multi-select, and a reader with the whole conversation. A reply starts as a draft the agent writes from what the thread knows, and nothing is sent until you approve it; a new message gets writing help on the text you highlight. Three resizable panes on a desktop, two on a tablet, one at a time on a phone.",
  section: "Templates",
  category: "Mail apps",
  usedFor: ["Shared inboxes with an AI reply agent", "Customer and partner mail inside a product", "Support mailboxes", "Sales follow-ups", "A starting point for any three-pane client"],
  examples: [
    {
      title: "Mail",
      controls: [],
      registry: ["template-mail"],
    },
  ],
  registry: ["template-mail"],
  props: [
    {
      rows: [
        { name: "accounts", type: "MailAccount[]", default: "Work and Personal", description: "The accounts in the switcher at the top of the rail. Each has its own mailboxes." },
        { name: "threads", type: "MailThread[]", default: "a fictional mailbox", description: "Every thread with its folder, labels, read and starred state, messages (oldest first), attachments and the facts a reply may use." },
        { name: "labels", type: "MailLabel[]", default: "five labels", description: "Labels with a dot colour. They filter the list from the rail and can be set on one thread or a selection." },
        { name: "onDraft", type: "(thread, to, request, signal) => Promise<DraftResult>", default: "a stand-in", description: "Writes a reply for the agent from the tone, the length, an optional instruction and the thread's facts. Pass the signal to your request so Cancel stops it." },
        { name: "onSend", type: "(email: OutgoingEmail) => Promise<void>", default: "a stand-in", description: "Sends an approved reply or a new message. A rejection keeps the text and shows an error with Try again." },
        { name: "defaultOpen", type: "string | null", default: "the newest inbox thread", description: "The thread open at first. null opens none." },
        { name: "storageKey", type: "string", description: "Remembers the pane sizes in localStorage, separately for the three-pane and the two-pane layout." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For an app inside another page: no main landmark of its own, and unique landmark names." },
      ],
    },
  ],
  handles: [
    "Lays out mailboxes, thread list and reader as three resizable panes from 1024px, two from 768px with the mailboxes in a sheet, and one pane at a time on a phone with Back from the reader.",
    "Turns the mailbox pane into an icon rail with tooltips when you drag it narrow.",
    "Switches between accounts, folders (Inbox, Starred, Drafts, Sent, Archive, Junk, Trash) and labels, with unread counts.",
    "Searches every word in the people, subject and bodies, shows All or Unread, and says why the list is empty.",
    "Selects threads with checkboxes to mark them read or unread, archive, trash or label them in one go, each move with Undo.",
    "Opens a thread with its earlier messages folded, attachments, labels and star, and opens the next thread when you archive or delete one.",
    "Drafts a reply with AI Email Draft: tone, length, an instruction, the facts it used, and an approval before anything is sent. The sent reply joins the thread.",
    "Composes, forwards and edits drafts in a dialog (a bottom sheet on a phone) with Writing Assistant on the highlighted text, Save draft and Cmd or Ctrl+Enter to send.",
    "Keyboard: Up and Down through the list, C compose, / search, E archive, # trash, U unread, S star, R reply, Esc clears a selection.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the newest inbox thread is open", timing: "none" },
    { state: "Open a thread", moves: "The reader swaps at once; on a phone the reader replaces the list", timing: "none" },
    { state: "Resize panes", moves: "Panes follow the pointer; keyboard steps ease to their size", timing: "180ms, ease out" },
    { state: "Agent drafts", moves: "Skeleton lines while it writes, then the draft fades in", timing: "180ms, ease out" },
    { state: "Compose", moves: "The dialog fades up; on a phone it slides up from the bottom", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The rail, the list and the reader are a nav, a section and an article with names. Rows are buttons with the open one marked aria-current; Up, Down, Home and End move between them. Counts and the selection are announced politely.",
        "Single-key shortcuts only fire when focus is in the app and not in a field, a menu or a dialog.",
      ],
    },
  ],
  worksWith: [
    { slug: "ai-email-draft", title: "AI Email Draft", note: "The reply under the thread." },
    { slug: "writing-assistant", title: "Writing Assistant", note: "Writing help in the compose dialog." },
    { slug: "resizable", title: "Resizable panels", note: "The three panes." },
    { slug: "sheet", title: "Sheet", note: "The mailboxes on a tablet or phone." },
    { slug: "toast", title: "Toast", note: "Moves with Undo, sent and saved notices." },
  ],
  whenToUse: ["A three-pane mail client where an agent drafts replies and a person approves them.", "A shared inbox for support or sales inside your product."],
  whenNotToUse: ["One reply on a record page: use [AI Email Draft](/docs/ai-email-draft).", "Chat with an assistant: use a chat template."],
};

export default meta;
