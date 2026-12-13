import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "quota-banner",
  "title": "Quota Banner",
  "description": "The chat state around a plan limit: a quiet warning line once most of the allowance is used, then, when it runs out, a panel that says what ran out and when it resets, with Upgrade and a smaller-model fallback, while the composer stays locked.",
  "section": "Blocks",
  "category": "Chat",
  "usedFor": [
    "Free plans with daily message caps",
    "Credit or image allowances",
    "Offering a cheaper model instead of a hard stop"
  ],
  "examples": [
    {
      "title": "Quota Banner",
      "controls": [],
      "registry": [
        "quota-banner",
        "chat-thread",
        "chat-composer"
      ],
    },
    {
      "title": "Warning and out",
      "controls": [],
      "registry": [
        "quota-banner"
      ],
    }
  ],
  "registry": [
    "quota-banner"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "used / limit",
          "type": "number",
          "description": "Usage so far and the allowance."
        },
        {
          "name": "unit",
          "type": "string",
          "description": "Plural noun: \"messages\", \"credits\", \"images\"."
        },
        {
          "name": "resetsIn",
          "type": "string",
          "description": "Already phrased: \"in 3h 12m\", \"tomorrow at 9:00\"."
        },
        {
          "name": "plan",
          "type": "string",
          "description": "Named in the out panel: \"on the Free plan\"."
        },
        {
          "name": "warnAt",
          "type": "number",
          "default": "0.8",
          "description": "Share of the limit where the warning starts."
        },
        {
          "name": "onUpgrade / upgradeLabel",
          "type": "() => void / string",
          "default": "\"Upgrade\"",
          "description": "The upgrade action in both levels."
        },
        {
          "name": "onFallback / fallbackLabel / fallbackNote",
          "type": "() => void / string / ReactNode",
          "description": "Out panel: keep going on a smaller model."
        },
        {
          "name": "onDismiss",
          "type": "() => void",
          "description": "Warning: a close button."
        }
      ]
    },
    {
      "title": "Helpers",
      "rows": [
        {
          "name": "quotaLevel(used, limit, warnAt?)",
          "type": "\"ok\" | \"warn\" | \"out\"",
          "description": "Use it to lock the composer when out."
        }
      ]
    }
  ],
  "handles": [
    "Renders nothing until the warning level, so it can sit above the composer all the time.",
    "Warns in one amber line with what is left, when it resets, a thin meter and Upgrade.",
    "When nothing is left, shows a panel with the plan, the reset time, a full red meter, Upgrade and a smaller-model fallback.",
    "Leaves locking to you: quotaLevel() says when."
  ],
  "states": [
    {
      "state": "Level change",
      "moves": "Fades in",
      "timing": "180ms"
    },
    {
      "state": "Meter",
      "moves": "Width eases to the new value",
      "timing": "500ms, ease out"
    },
    {
      "state": "Reduced motion",
      "moves": "Meter jumps",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "chat-composer",
      "title": "Chat Composer",
      "note": "Pass disabled when quotaLevel() is out."
    },
    {
      "slug": "usage-meter",
      "title": "Usage Meter",
      "note": "The full breakdown on the billing page."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "- The meter is role=\"meter\" with a value text (\"36 of 40 messages used\").",
        "- The warning is a polite status; running out is an alert.",
        "- Amber and red are paired with words and the count."
      ]
    }
  ],
  "whenToUse": [
    "Any plan with a hard allowance people reach inside the chat."
  ],
  "whenNotToUse": [
    "Spend tracking for admins: use [Usage Meter](/docs/usage-meter)."
  ]
};

export default meta;
