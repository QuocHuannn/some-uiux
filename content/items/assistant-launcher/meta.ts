import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "assistant-launcher",
  title: "Assistant Launcher",
  description: "A support-style launcher in the corner of a page: a round button with an unread count and an optional nudge, opening a small chat panel with the assistant's status, a greeting, popular questions and a message box.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Assistant Launcher",
      controls: ["Panel", "Open Closed with a nudge"],
      registry: ["assistant-launcher"],
    }
  ],
  registry: ["assistant-launcher"],
  props: [
    {
      rows: [
        { name: "name / avatar", type: "string / ReactNode", description: "The assistant's name (header and launcher label) and mark; the mark defaults to its initials on the accent tint." },
        { name: "greeting", type: "ReactNode", description: "The first message in the panel." },
        { name: "status / replyTime", type: "\"online\" | \"away\" | \"offline\" / string", default: "\"online\"", description: "A dot on the mark and a line under the name: “Online · Replies in about a minute”." },
        { name: "prompts / onPick", type: "string[] / (prompt) => void", description: "Popular questions under the greeting, as buttons when onPick is set." },
        { name: "onStart / placeholder", type: "(message) => void / string", description: "Adds a message box at the bottom of the panel; Enter sends." },
        { name: "unread", type: "number", default: "0", description: "A count on the closed launcher (99+ past 99), also in its label." },
        { name: "teaser / onDismissTeaser", type: "string / () => void", description: "A short nudge above the closed launcher; pressing it opens the panel, the close button dismisses it." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean", description: "Controlled or not." },
        { name: "side", type: "\"left\" | \"right\"", default: "\"right\"", description: "Corner of the screen." },
        { name: "contained", type: "boolean", default: "false", description: "Place it in the nearest positioned ancestor instead of the viewport, e.g. inside a preview." },
        { name: "children", type: "ReactNode", description: "Replaces the greeting and prompts, e.g. with a real thread." }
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
        "- The launcher is a button with aria-expanded and a label that includes the unread count. The panel is a non-modal dialog named by the assistant and described by its status.",
        "- Opening moves focus into the panel; Escape (from the panel or the launcher) closes it and returns focus to the launcher. A press on the page does not close it, so a half-written message is never lost.",
        "- Reduced motion drops the panel's scale and the icon swap; the panel simply appears."
      ]
    }
  ],
  whenToUse: [
    "A help or sales assistant available from every page of a product or a site.",
    "Nudging people with one short message without opening a chat at them."
  ],
  whenNotToUse: [
    "A full-screen chat app: use [Screen Chat](/docs/screen-chat).",
    "Launching an agent from a big composer: use [Agent Launcher](/docs/agent-launcher)."
  ]
};

export default meta;
