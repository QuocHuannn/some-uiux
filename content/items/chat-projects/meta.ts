import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "chat-projects",
  "title": "Chat Projects",
  "description": "A project space for chats: a project switcher with New project, and for the open project its instructions, pinned files, what it remembers and the chats in it, with a box to start a new chat inside it. Folds to one column with a switcher menu on a phone.",
  "section": "Blocks",
  "category": "Chat",
  "usedFor": [
    "Grouping chats by client, product or goal",
    "Shared instructions and files across chats",
    "Project-scoped memory"
  ],
  "examples": [
    {
      "title": "Chat Projects",
      "controls": [],
      "registry": [
        "chat-projects"
      ],
    }
  ],
  "registry": [
    "chat-projects"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "projects / onProjectsChange",
          "type": "ChatProject[] / (projects) => void",
          "description": "{ id, name, description?, instructions, files, chats, memory }. Controlled: create, edit, delete, remove file and forget come back here."
        },
        {
          "name": "activeId / onActiveChange",
          "type": "string | null / (id) => void",
          "description": "The open project."
        },
        {
          "name": "onAddFiles",
          "type": "(projectId, files: File[]) => void",
          "description": "Shows Add on Files; upload, then add them through onProjectsChange."
        },
        {
          "name": "onOpenChat",
          "type": "(projectId, chatId) => void",
          "description": "A chat row was picked."
        },
        {
          "name": "onNewChat",
          "type": "(projectId, text) => void",
          "description": "Shows the new-chat box; Enter sends, Shift+Enter breaks a line."
        },
        {
          "name": "accept / idPrefix",
          "type": "string",
          "description": "File picker filter; prefix for new project ids."
        }
      ]
    }
  ],
  "handles": [
    "Switches projects from a side list, or a menu button when the block is narrower than 48rem.",
    "Creates and edits projects in a dialog with a required, unique name, and deletes after a confirm.",
    "Edits instructions in a larger dialog with a character count.",
    "Pins files (add, remove), lists project memory (forget one), and lists the project's chats newest first.",
    "Starts a new chat in the project from a box at the top."
  ],
  "states": [
    {
      "state": "Dialog",
      "moves": "Kit dialog; a bottom sheet on phones",
      "timing": "kit dialog"
    },
    {
      "state": "Layout",
      "moves": "One column below 48rem of its own width; side panel from 64rem",
      "timing": "container query"
    }
  ],
  "worksWith": [
    {
      "slug": "conversation-list",
      "title": "Conversation List",
      "note": "The global history; projects narrow it."
    },
    {
      "slug": "chat-composer",
      "title": "Chat Composer",
      "note": "Use it instead of the built-in box when you need models and attachments."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "- The switcher is a nav; the open project's row has aria-current.",
        "- Panels are labelled sections; icon buttons are named with the file, fact or project.",
        "- Changes are announced in a polite live region (\"Instructions saved\", \"Removed headcount-plan.pdf\")."
      ]
    }
  ],
  "whenToUse": [
    "Assistants people use for several ongoing pieces of work."
  ],
  "whenNotToUse": [
    "One-off chats with nothing shared between them: a plain [Conversation List](/docs/conversation-list) is enough."
  ]
};

export default meta;
