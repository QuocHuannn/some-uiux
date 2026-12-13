import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "conversation-map",
  title: "Conversation Map",
  description: "A minimap of a long thread beside it: one tick per turn, short for your questions and long for answers, darker for the turns on screen and strongest for the one being read. Hover or focus a tick to preview the turn; press it to go there.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Conversation Map",
      controls: ["Thread", "12 turns 40 turns"],
      registry: ["conversation-map"],
    }
  ],
  registry: ["conversation-map"],
  props: [
    {
      title: "ConversationMap",
      rows: [
        { name: "entries", type: "ConversationMapEntry[]", description: "{ id, title, preview?, role? } per turn, in order. role \"user\" draws a short tick." },
        { name: "activeId", type: "string", description: "The turn being read: the strongest tick, and where Tab enters the rail." },
        { name: "visibleIds", type: "string[]", description: "Turns on screen; their ticks are darker." },
        { name: "onSelect", type: "(id) => void", description: "A tick was pressed: scroll to that turn." },
        { name: "side", type: "\"left\" | \"right\"", default: "\"left\"", description: "Where the preview card opens; left suits a rail on the right edge." },
        { name: "aria-label", type: "string", default: "\"Conversation map\"", description: "Name of the navigation landmark." }
      ]
    },
    {
      title: "useConversationMap(scrollRef, ids)",
      rows: [
        { name: "returns", type: "{ activeId, visibleIds, scrollTo }", description: "Mark each turn with data-turn=\"<id>\" inside the scroll container. The active turn is the last one whose top passed a third of the way down (the last one at the bottom). scrollTo(id) scrolls it to the top and moves focus to it." }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The rail is a navigation landmark with one Tab stop; the arrow keys, Home and End move along it. Each tick is a button named “Turn 4, assistant: …” and the current one has aria-current=\"location\".",
        "- The preview card follows focus as well as the pointer; Escape hides it. Pressing a tick moves focus to the turn it scrolled to.",
        "- Each tick is 24px tall until the thread is too long to fit, then the ticks share the height. Reduced motion jumps instead of scrolling smoothly."
      ]
    }
  ],
  whenToUse: [
    "Long research or support threads where people jump back to an earlier answer.",
    "Showing where you are in a conversation without a second scrollbar of text."
  ],
  whenNotToUse: [
    "Moving between conversations: use [Conversation list](/docs/conversation-list).",
    "Section headings of a long page: use [Scroll Spy](/docs/scroll-spy)."
  ]
};

export default meta;
