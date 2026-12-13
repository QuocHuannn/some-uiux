import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "api-keys",
  "title": "API Keys",
  "description": "An API key manager for a developer page: a table of keys with prefix and last four, access, creator, last use and expiry; a create dialog with access per resource and an expiry that shows the secret exactly once; rotate and revoke behind a confirm; and an empty state.",
  "section": "Blocks",
  "category": "Account & Settings",
  "usedFor": [
    "Developer settings page",
    "Workspace API access",
    "CI and server credentials",
    "Personal access tokens"
  ],
  "examples": [
    {
      "title": "API keys",
      "controls": [
        "State",
        "List Loading Errors",
        "Data",
        "Empty / Reset"
      ],
      "registry": [
        "api-keys"
      ],
    }
  ],
  "registry": [
    "api-keys"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "keys",
          "type": "ApiKeyRecord[]",
          "description": "{ id, name, prefix, last4, access, createdBy, createdAt, lastUsedAt?, expiresAt? }. Only the prefix and last four are ever shown."
        },
        {
          "name": "resources",
          "type": "ApiResource[]",
          "description": "What a key can reach: { id, label, description? }. Access is none, read or write per resource."
        },
        {
          "name": "onCreate",
          "type": "(draft, signal) => Promise<{ ok, key, secret } | { ok: false, error }>",
          "description": "Make and store (hashed) the key. The secret is shown once; add the key to keys from your side."
        },
        {
          "name": "onRotate",
          "type": "(id, signal) => Promise<…>",
          "description": "Optional. A new secret for the key, shown once the same way. Not offered on expired keys."
        },
        {
          "name": "onRevoke",
          "type": "(id, signal) => Promise<{ ok } | { ok: false, error }>",
          "description": "Remove the key from keys once it resolves ok."
        },
        {
          "name": "expiryOptions",
          "type": "(number | null)[]",
          "default": "[30, 90, 365, null]",
          "description": "Days offered for expiry; null is Never (in any position). The second option is the default, or the only one."
        },
        {
          "name": "limit",
          "type": "number",
          "description": "Max keys: Create turns off and the footer counts usage."
        },
        {
          "name": "loading",
          "type": "boolean",
          "default": "false",
          "description": "Skeleton rows; Create waits."
        },
        {
          "name": "now / locale",
          "type": "number / string",
          "default": "read after mount / \"en-US\"",
          "description": "The clock for Expired, expiring soon and last used, in ms. Left out, the block reads the clock once after it mounts; until then rows show dates only, so server and client render the same."
        }
      ]
    }
  ],
  "handles": [
    "Shows the secret once, in a dialog that will not close on Escape or outside click until the person copies it or ticks I've saved this key. Copy only counts when the clipboard took it; when the browser blocks it, the key is selected and the person is told to copy it by hand.",
    "Three access presets (Full, Read only, Restricted) and a none/read/write switch per resource; the table sums it up as Full access, Read only or Restricted with the detail for screen readers.",
    "Flags expired keys and dims them, and colours expiry dates inside 14 days.",
    "Scrolls the table sideways inside its own region on a phone, never the page.",
    "Validates the name (empty, duplicate) and access (at least one resource) before calling onCreate.",
    "Aborts a call when its dialog closes and drops a late answer."
  ],
  "states": [
    {
      "state": "Empty",
      "moves": "A dashed empty state with Create key",
      "timing": "none"
    },
    {
      "state": "Loading",
      "moves": "Skeleton rows, Create disabled",
      "timing": "pulse, still under reduced motion"
    },
    {
      "state": "Created / rotated",
      "moves": "The dialog swaps to the one-time secret; Done waits for copy or the checkbox",
      "timing": "none"
    },
    {
      "state": "Revoked",
      "moves": "The row fades out, the footer says so",
      "timing": "--su-dur-fast"
    },
    {
      "state": "Error",
      "moves": "The message shows in the dialog; nothing changes",
      "timing": "none"
    }
  ],
  "worksWith": [
    {
      "slug": "settings-layout",
      "title": "Settings Layout",
      "note": "Its API keys page is the inline, list-style take; use this one for a table on a developer page."
    },
    {
      "slug": "secret-field",
      "title": "Secret Field",
      "note": "For showing a stored secret again where your product allows it."
    },
    {
      "slug": "oauth-consent",
      "title": "OAuth Consent",
      "note": "The other way apps get access: through the person's consent rather than a key."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "The table has real column headers and sits in a focusable region named API keys table, so keyboard users can scroll it sideways. Each row's actions button is named Actions for <key name> and opens a menu with arrow-key navigation.",
        "Every dialog returns focus to the button that opened it. Results land in a polite live region under the table."
      ]
    },
    {
      "title": "Security",
      "paragraphs": [
        "The block never stores a secret: it only holds the one onCreate or onRotate hands back while the dialog is open, and drops it on Done. Store hashes on your side and show prefix and last four only."
      ]
    }
  ],
  "whenToUse": [
    "A developer page where people make keys for servers, CI or scripts.",
    "Workspace keys with per-resource access and expiry."
  ],
  "whenNotToUse": [
    "Signing a person's own app in: use [OAuth Consent](/docs/oauth-consent) or [Device Login](/docs/device-login).",
    "Keys for third-party model providers the workspace stores: those are credentials you keep, not keys you issue."
  ]
};

export default meta;
