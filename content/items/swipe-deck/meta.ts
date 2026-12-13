import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "swipe-deck",
  title: "Swipe deck",
  description: "A review queue for agent output. Throw the top card right to approve and left to skip; it follows your pointer, the cards behind rise, and a card dragged only part way springs back. Buttons, the arrow keys and Undo do the same.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Approving drafts",
    "Reviewing suggested refunds",
    "Triaging generated images",
    "Overnight agent output",
    "Moderation queues"
  ],
  examples: [
    {
      title: "Swipe deck",
      controls: [],
      registry: [
        "swipe-deck"
      ],
    }
  ],
  registry: [
    "swipe-deck"
  ],
  props: [
    {
      rows: [
        {
          name: "itemsrequired",
          type: "SwipeItem[]",
          default: "required",
          description: "{ id, title, kind?, visual?, body?, meta? }, first on top. `visual` is the one big object of the card (an amount, a message bubble, a few rows); `body` is clamped to two lines. Controlled: remove an item when onDecide fires."
        },
        {
          name: "onDeciderequired",
          type: "(item, 'approve' | 'skip') => void",
          default: "required",
          description: "Fires at once when a card is thrown right (approve) or left (skip), by pointer, button or key. It does not wait for the animation."
        },
        {
          name: "onUndo",
          type: "(item, decision) => void",
          description: "Undo the last decision: put the item back at the front of items. Without it the Undo button is hidden."
        },
        {
          name: "renderCard",
          type: "(item) => ReactNode",
          default: "kind, title, visual, body, meta",
          description: "Draw a card yourself: a person, a generated image, a diff. The demo passes SwipeDeckProfileCard."
        },
        {
          name: "SwipeDeckProfileCard",
          type: "{ name, role?, company?, avatar?, tint?, reason?, tags? }",
          description: "A ready-made person card: a portrait panel on the person's own soft tint (top 55%), the name, role and company, the agent's reason as a chip and up to two tags. For leads, candidates and contacts."
        },
        {
          name: "threshold",
          type: "number",
          default: "0.3",
          description: "Share of the card's width a drag must pass. A fast throw decides sooner."
        },
        {
          name: "visible",
          type: "number",
          default: "3",
          description: "How many cards show. The ones behind sit smaller, lower and dimmer, and rise as you drag."
        },
        {
          name: "height / labels / empty / label",
          type: "number / { approve, skip } / ReactNode / string",
          default: "364 / Approve, Skip / Queue clear / Review queue",
          description: "Card area height with the 24px where the cards behind show (the default card is 272 by 340, 4:5), the words on the stamps and buttons, the empty state and the name of the group."
        },
        {
          name: "Keyboard",
          type: "group",
          description: "Right approves, left skips, U or Ctrl/Cmd+Z undoes. The deck is one tab stop."
        },
        {
          name: "Motion",
          type: "drag, throw, return",
          description: "The card follows the pointer with no easing and turns around the point it was grabbed at. A throw keeps the release speed, 120 to 280 ms (ease out; 280 ms from a button or key); a short drag springs back carrying the hand's speed, and a new grab catches it mid-way. Past the edge the lift rubber-bands. Reduced motion makes both instant."
        },
        {
          name: "a11y",
          type: "group",
          description: "A named group; each decision is announced in a polite status (Approved: title). The stamps are decoration; the buttons name the action."
        }
      ]
    }
  ],
  handles: [
    "Shows the queue as a stack: the top card is the one to decide, the next two sit smaller, lower and dimmer behind it.",
    "Follows the pointer directly and turns around the point it was grabbed at; the cards behind rise as you drag and a stamp (Approve or Skip) fades in.",
    "Decides when the card passes 30% of its width or is thrown fast: right approves, left skips, and onDecide fires at once.",
    "Springs back when released under the threshold, so a half-hearted drag never decides.",
    "Does the same from the Skip and Approve buttons and the Left and Right arrow keys, and undoes the last decision with Undo or U.",
    "Says what happened to a screen reader in a polite status, and shows a Queue clear state with the counts when the queue is empty."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing plays. The stack is as given",
      timing: "none"
    },
    {
      state: "Dragging",
      moves: "The top card follows the pointer and tilts; the stamp fades in with the drag; the cards behind rise",
      timing: "none, direct"
    },
    {
      state: "Release past the threshold or a fast throw",
      moves: "The card flies off and fades; the next card moves up",
      timing: "Keeps the release speed: 120 to 280ms, ease out"
    },
    {
      state: "Release under the threshold",
      moves: "The card springs back to the stack",
      timing: "Spring (400/24) that carries the release speed; a new grab catches it"
    },
    {
      state: "Button or arrow key",
      moves: "The same throw, from rest",
      timing: "280ms, ease out"
    },
    {
      state: "Undo",
      moves: "The previous card is back on top, as you return it in items",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "A decision and the return are instant",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "Asks before one agent action; the deck is for a whole queue of finished output."
    },
    {
      slug: "agent-inbox",
      title: "Agent Inbox",
      note: "Where the queue comes from; open it for the full thread behind a card."
    },
    {
      slug: "fan-stack",
      title: "Fan Stack",
      note: "A stack of cards that fans out; the deck's card slot works the same way, with a drag."
    }
  ],
  notes: [],
  whenToUse: [
    "Going through a queue of finished agent output (draft replies, suggested refunds, generated images) with one decision per card.",
    "A review that has to be quick and reversible, on a phone or with the keyboard."
  ],
  whenNotToUse: [
    "One action an agent wants to take right now, with its consequences spelled out: use [Approval Prompt](/docs/approval-prompt).",
    "A long list you read and act on in any order: use [Agent Inbox](/docs/agent-inbox)."
  ]
};

export default meta;
