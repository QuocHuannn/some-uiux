import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "share-chat",
  "title": "Share Chat",
  "description": "Share a conversation as a read-only snapshot: a public-link switch, a preview of what the link shows, copy, QR code and the system share sheet, an Update link when newer messages are left out, and a list of your shared links to copy or revoke.",
  "section": "Blocks",
  "category": "Chat",
  "usedFor": [
    "Sharing an answer with a teammate",
    "Public links to conversations",
    "Managing and revoking shared links in settings"
  ],
  "examples": [
    {
      "title": "Share Chat",
      "controls": [],
      "registry": [
        "share-chat"
      ],
    }
  ],
  "registry": [
    "share-chat"
  ],
  "props": [
    {
      "title": "ShareChatDialog",
      "rows": [
        {
          "name": "open / onOpenChange",
          "type": "boolean / (open) => void",
          "description": "The dialog is controlled."
        },
        {
          "name": "title / messages",
          "type": "string / ShareMessage[]",
          "description": "The chat; the preview shows the last previewCount (3) of the snapshot."
        },
        {
          "name": "link",
          "type": "SharedLink | null",
          "description": "{ id, url, title, createdAt, messageCount, showName? } or null when not shared."
        },
        {
          "name": "onCreate / onUpdate",
          "type": "(options) => Promise<void>",
          "description": "Make or retake the snapshot with { showName }. Reject to show the error inline."
        },
        {
          "name": "onRevoke",
          "type": "() => Promise<void>",
          "description": "Turn the link off, after an inline confirm."
        },
        {
          "name": "author",
          "type": "string",
          "default": "\"You\"",
          "description": "Your name as the snapshot shows it."
        }
      ]
    },
    {
      "title": "SharedLinks",
      "rows": [
        {
          "name": "links",
          "type": "SharedLink[]",
          "description": "Your links, newest first."
        },
        {
          "name": "onRevoke",
          "type": "(link) => Promise<void>",
          "description": "Revoke after a confirm in the row; reject to keep it and show the error."
        },
        {
          "name": "onOpenChat",
          "type": "(link) => void",
          "description": "Makes each title a button."
        }
      ]
    }
  ],
  "handles": [
    "Makes the link with a switch, revokes it with an inline confirm, and shows progress and errors in place.",
    "Previews exactly what the link shows, with or without your name.",
    "Copies the link, shows a QR code, or opens the system share sheet where the browser has one.",
    "Notices newer messages (or a changed setting) and offers Update link.",
    "Lists every shared link with copy and revoke, moving focus sensibly after a revoke."
  ],
  "states": [
    {
      "state": "Link appears",
      "moves": "Fades in",
      "timing": "180ms"
    },
    {
      "state": "Dialog",
      "moves": "Scales in; a bottom sheet on phones",
      "timing": "kit dialog"
    },
    {
      "state": "Reduced motion",
      "moves": "Instant",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "conversation-list",
      "title": "Conversation List",
      "note": "Put Share in its row menu."
    },
    {
      "slug": "qr-code",
      "title": "QR Code",
      "note": "Used for the QR view."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "- The dialog traps focus and closes on Escape; the confirm row focuses its safe button, and Keep it or Turn off returns focus to the Public link switch. In the links list, Cancel returns focus to Revoke.",
        "- Switches have names; copy is announced (\"Link copied\").",
        "- Errors are alerts; each list action is named with the chat title."
      ]
    }
  ],
  "whenToUse": [
    "Any chat product where people send answers to others."
  ],
  "whenNotToUse": [
    "Real-time collaboration in the same chat: that is presence and permissions, not a snapshot."
  ]
};

export default meta;
