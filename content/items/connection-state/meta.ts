import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "connection-state",
  "title": "Connection State",
  "description": "A slim banner across the top of a chat that says whether the app can reach its server: offline with the messages held to send, reconnecting with a backoff countdown and Try now, a slow provider with a status link, and back online, which folds away on its own.",
  "section": "Blocks",
  "category": "Chat",
  "usedFor": [
    "Chat apps on flaky or mobile networks",
    "Holding messages written offline",
    "Telling people a provider is slow before they blame the app"
  ],
  "examples": [
    {
      "title": "Connection State",
      "controls": [],
      "registry": [
        "connection-state",
        "chat-thread",
        "chat-composer"
      ],
    }
  ],
  "registry": [
    "connection-state"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "status",
          "type": "\"online\" | \"offline\" | \"reconnecting\" | \"degraded\" | \"restored\"",
          "description": "What the app knows about its connection. online shows nothing."
        },
        {
          "name": "attempt / maxAttempts / retryAt",
          "type": "number / number / epoch ms",
          "description": "Reconnecting: \"attempt 2 of 4\" and a countdown to the next try."
        },
        {
          "name": "pending",
          "type": "number",
          "description": "Messages written while offline; the banner says they will send when you're back."
        },
        {
          "name": "detail / statusHref",
          "type": "ReactNode / string",
          "description": "Degraded: what is slow, and a link to your status page."
        },
        {
          "name": "onRetry",
          "type": "() => void",
          "description": "Shows Try now while offline or reconnecting."
        },
        {
          "name": "onDismiss",
          "type": "() => void",
          "description": "Degraded: a close button."
        },
        {
          "name": "restoredFor / onSettled",
          "type": "number / () => void",
          "default": "2400",
          "description": "How long Back online stays; onSettled fires after it folds, to set status to online."
        },
        {
          "name": "returnFocus",
          "type": "() => HTMLElement | null",
          "description": "Where focus goes if the banner folds while it holds focus, usually the composer field. Without it, Back online stays until focus leaves."
        }
      ]
    },
    {
      "title": "Helpers",
      "rows": [
        {
          "name": "useBrowserOnline()",
          "type": "() => boolean",
          "description": "navigator.onLine with its online / offline events; true on the server."
        },
        {
          "name": "backoffDelay(attempt, base?, max?)",
          "type": "number",
          "description": "Exponential backoff: 1s, 2s, 4s… capped at 30s by default."
        }
      ]
    }
  ],
  "handles": [
    "Opens from the top with a height ease and folds the same way; Back online folds by itself.",
    "Counts down to the next reconnect attempt and names the attempt (\"attempt 2 of 4\").",
    "Says how many messages are held and sends them once it is back (you do the sending).",
    "Shows a slow-provider notice with a status link and a close button.",
    "Keeps focus inside the banner when the button you were on disappears; when the banner folds while it holds focus, focus goes to returnFocus (or the banner waits until you leave it)."
  ],
  "states": [
    {
      "state": "Open / fold",
      "moves": "Height eases open from 0, opacity with it",
      "timing": "280ms, ease out"
    },
    {
      "state": "State change",
      "moves": "The new line fades in",
      "timing": "180ms"
    },
    {
      "state": "Reconnecting",
      "moves": "Spinner turns, countdown ticks",
      "timing": "per second"
    },
    {
      "state": "Reduced motion",
      "moves": "Opens and folds instantly; spinner still",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "stream-status",
      "title": "Stream Status",
      "note": "The per-reply line under a streaming answer; this banner covers the whole app."
    },
    {
      "slug": "chat-composer",
      "title": "Chat Composer",
      "note": "Keep it enabled offline and queue what people send."
    },
    {
      "slug": "message-queue",
      "title": "Message Queue",
      "note": "Show held messages as a queue when there are many."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "- One stable polite live region says each change once (\"You're offline. 2 messages will send when you're back.\"); countdown ticks are not read.",
        "- Every state has an icon and words; colour is never the only signal.",
        "- The folded banner is inert, so hidden buttons are not tab stops.",
        "- The status link says it opens in a new tab."
      ]
    }
  ],
  "whenToUse": [
    "Any chat that keeps working while the network comes and goes, or that depends on a third-party model provider."
  ],
  "whenNotToUse": [
    "A single reply that dropped mid-stream: use [Stream Status](/docs/stream-status) under that reply."
  ]
};

export default meta;
