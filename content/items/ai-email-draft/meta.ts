import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-email-draft",
  title: "AI Email Draft",
  description: "An agent writes the reply, you stay in charge of it. Pick a tone and a length, see which facts from the record the draft used, edit the text, and send only after an approval. The draft and the send are callbacks you supply, and nothing leaves until you approve.",
  section: "Blocks",
  category: "CRM",
  usedFor: [
    "Reply to a lead",
    "Renewal follow-up",
    "Support answer",
    "Meeting recap",
    "Intro email"
  ],
  examples: [
    {
      title: "AI Email Draft",
      controls: [
        "Fail the next draft",
        "Fail the next send"
      ],
      registry: [
        "ai-email-draft"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "ai-email-draft"
      ],
    }
  ],
  registry: [
    "ai-email-draft"
  ],
  props: [
    {
      rows: [
        {
          name: "to",
          type: "{ name, email, avatar? }",
          description: "Who the reply goes to. An invalid address is flagged and cannot be sent to."
        },
        {
          name: "subject",
          type: "string",
          description: "The subject of the reply. The agent may suggest another; the person can edit it."
        },
        {
          name: "thread",
          type: "{ from, at, body }[]",
          default: "[]",
          description: "The conversation so far, oldest first. The last message is shown above the draft and the whole thread goes to onDraft."
        },
        {
          name: "facts",
          type: "{ id, label, value, source? }[]",
          description: "What the record knows that a reply might use. The draft cites some of them."
        },
        {
          name: "onDraft",
          type: "(req, signal) => Promise<{ subject?, body, factIds }>",
          description: "Writes the reply. req has tone, length, maxWords, instruction, subject, facts and thread. factIds are the facts it used; unknown ids are dropped."
        },
        {
          name: "onSend",
          type: "({ to, subject, body }) => Promise<void>",
          description: "Sends the email. Called only after the person approves. A rejection shows an error with Try again."
        },
        {
          name: "agentName",
          type: "string",
          default: "\"Email agent\"",
          description: "The name on the approval card."
        },
        {
          name: "defaultTone / defaultLength",
          type: "\"warm\" | \"direct\" | \"formal\" / \"short\" | \"medium\" | \"long\"",
          default: "\"warm\" / \"medium\"",
          description: "The starting choices."
        }
      ]
    }
  ],
  handles: [
    "Asks a callback for a reply, with a tone (warm, direct or formal), a length (short, medium or long) and an optional instruction, and shows a loading line with Cancel while it waits.",
    "Lists the facts from the record that the draft used, and dims the ones it did not. An id the model invents is dropped.",
    "Gives you the text in a textarea to edit, with a word count against the length you asked for and an Edited mark.",
    "Redraft writes it again and keeps the old text one Undo away.",
    "Never sends by itself: Send for approval opens an approval card with the full email, and your onSend runs only after Approve.",
    "Drops a late answer, treats an unreadable one as an error with Try again, and aborts the call on Cancel, Redraft and unmount."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The empty state paints as it is",
      timing: "none"
    },
    {
      state: "Drafting",
      moves: "Skeleton lines fill the box the draft will have, so nothing jumps",
      timing: "loop of the skeleton"
    },
    {
      state: "Draft arrives",
      moves: "The text fades in over the skeleton and the facts it used appear",
      timing: "180ms, ease out"
    },
    {
      state: "Send for approval",
      moves: "The approval card folds open under the button",
      timing: "180ms, ease out"
    },
    {
      state: "Deny or Approve",
      moves: "The card folds shut",
      timing: "120ms, ease out"
    },
    {
      state: "Waiting",
      moves: "The Agent Loader shows writing, then sending, then done",
      timing: "loop, then 280ms once"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "record-header",
      title: "Record Header",
      note: "The lead the reply goes to."
    },
    {
      slug: "record-timeline",
      title: "Record Timeline",
      note: "The thread and the facts come from here."
    },
    {
      slug: "lead-score",
      title: "Lead Score",
      note: "The reasons behind the score are good facts to cite."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "The card that guards Send."
    },
    {
      slug: "agent-loader",
      title: "Agent Loader",
      note: "The waiting lines."
    }
  ],
  notes: [],
  whenToUse: [
    "Answering an email from a lead or customer with a draft an agent wrote from the record, which a person edits and approves.",
    "Showing which facts a reply relied on, so the sender can check them before it goes."
  ],
  whenNotToUse: [
    "Sending anything without a person reading it first: use [Approval Prompt](/docs/approval-prompt).",
    "A chat with a model: use [Chat Composer](/docs/chat-composer).",
    "The history of emails on a record: use [Record Timeline](/docs/record-timeline)."
  ]
};

export default meta;
