import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "screen-chat",
  title: "Chat App",
  description: "A whole chat screen: conversations with ⌘K search, a thread with thinking and answers, model picker, approvals inline, a side panel and a composer. It folds into sheets on narrow screens.",
  section: "Templates",
  category: "Chat apps",
  usedFor: ["A whole chat app or AI assistant", "Internal assistant with cited answers", "Chat history with search beside the thread", "Agents that ask for approval inside a chat"],
  examples: [
    {
      title: "Chat App",
      controls: [
        "Frame",
        "Desktop Phone (390px)",
        "Replay Full width"
      ],
      registry: [
        "screen-chat"
      ],
    }
  ],
  registry: [
    "screen-chat"
  ],
  props: [
    {
      rows: [
        {
          name: "conversations / activeId",
          type: "{ id, title, updatedAt }[] / string | null",
          description: "Sidebar list, newest first, grouped Today / Yesterday / Earlier. An unknown or null id shows a new chat (the empty screen)."
        },
        {
          name: "onSelectConversation / onNewChat",
          type: "(id) => void / () => void",
          description: "Also reachable from search (⌘K) and, on narrow screens, from the sheet."
        },
        {
          name: "onHome",
          type: "() => void",
          description: "Makes the brand at the top of the sidebar a button that goes home, e.g. to a new chat."
        },
        {
          name: "onRenameConversation / onDeleteConversation",
          type: "(id, title) => void / (id) => void",
          description: "From each row's ⋯ Menu. Rename edits inline (Enter keeps, Esc cancels); delete asks to confirm. nextAfterDelete(list, id) picks where to go."
        },
        {
          name: "messages",
          type: "ChatMessage[]",
          description: "User: { id, role, text, attachments? }. Assistant: { id, role, text, status, sources?, thinking?, permission?, suggestions?, meta?, error? }."
        },
        {
          name: "thinking",
          type: "{ steps, status, elapsed?, startedAt?, endedAt?, reasoning? }",
          description: "ThinkingState above the answer while it works, then folded to \"Thought for 6s\". The right panel shows it in full with the reasoning."
        },
        {
          name: "permission / onPermission",
          type: "ChatPermission / (messageId, decision, scope) => void",
          description: "PermissionRequest inline in the turn (Enter allows, Esc denies). Set permission.decision to show the receipt."
        },
        {
          name: "busy / onSend / onStop",
          type: "boolean / (ComposerMessage) => void / () => void",
          description: "ChatComposer at the bottom; send becomes Stop while busy. Attachments come back from onAttach(kind)."
        },
        {
          name: "onRegenerate / onFeedback / onCopy",
          type: "(messageId, …) => void",
          description: "AiAnswer actions. Regenerate and follow-up suggestions show on the last answer only."
        },
        {
          name: "assistantAvatar",
          type: "({ message, last, busy }) => ReactNode",
          default: "the spark",
          description: "The face beside each assistant turn. Gets the message, so a character can think while the answer is on its way and look worried when it failed."
        },
        {
          name: "models / model / onModelChange",
          type: "ModelOption[] / string / (id) => void",
          description: "ModelPicker in the header; below 560px the composer's model chip takes over."
        },
        {
          name: "suggestions / emptyTitle / emptyDescription",
          type: "(string | { title, description?, prompt?, icon? })[] / ReactNode",
          default: "[] / \"What can I help with?\"",
          description: "Empty screen: the NoRuns illustration and prompt tiles. Picking a tile sends it."
        },
        {
          name: "panel / panelTitle / defaultPanelOpen",
          type: "ReactNode | false / string / boolean",
          default: "latest turn details / \"Run details\" / false",
          description: "Right panel: pass an AgentMonitor bound to your run, or false to remove it."
        },
        {
          name: "brand / sidebarFooter / commands",
          type: "ReactNode / ReactNode / CommandItem[]",
          description: "Sidebar top and bottom, and extra actions in the search menu."
        },
        {
          name: "hotkey",
          type: "string | false",
          default: "\"mod+k\"",
          description: "Opens search from anywhere. Turn it off if your app already uses the combo."
        },
        {
          name: "height / defaultSidebarCollapsed",
          type: "number | string / boolean",
          default: "720 / false",
          description: "Collapsed, the sidebar is a rail (new chat, search, expand)."
        },
        {
          name: "Layout",
          type: "container queries",
          description: "From the block's own width: ≥1100px sidebar, thread and panel; ≥760px sidebar and thread with the panel as a sheet; below that the sidebar is a sheet too."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Starting a complete chat product: sidebar with search and chats by day, thread with thinking, approvals and cited answers.",
    "Internal agents and assistants where a familiar chat layout lowers the learning curve."
  ],
  whenNotToUse: [
    "Adding one answer to an existing page: use [AI Answer](/docs/ai-answer).",
    "Operations views where the run matters more than the conversation: use [Agent Ops Dashboard](/docs/dashboard-agent-ops)."
  ]
};

export default meta;
