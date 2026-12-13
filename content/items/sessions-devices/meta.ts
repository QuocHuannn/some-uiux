import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "sessions-devices",
  "title": "Sessions & Devices",
  "description": "Where an account is signed in: device kind, browser and system, place and last activity, this device marked and new sign-ins flagged; rows open for details, sign out one session or all others.",
  "section": "Blocks",
  "category": "Account & Settings",
  "usedFor": [
    "Security settings",
    "Account takeover response",
    "Shared-device hygiene",
    "CLI and app sessions"
  ],
  "examples": [
    {
      "title": "Sessions & devices",
      "controls": [
        "State",
        "List Loading Errors",
        "Data",
        "Reset sessions"
      ],
      "registry": [
        "sessions-devices"
      ],
    }
  ],
  "registry": [
    "sessions-devices"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "sessions",
          "type": "DeviceSession[]",
          "description": "{ id, kind, client, os?, location?, ip?, lastActive, signedInAt?, current?, unrecognized? }. kind is desktop, laptop, phone, tablet, cli or other."
        },
        {
          "name": "onSignOut",
          "type": "(id, signal) => Promise<{ ok } | { ok: false, error }>",
          "description": "Optional. A Sign out button on every row but this device's."
        },
        {
          "name": "onSignOutOthers",
          "type": "(signal) => Promise<…>",
          "description": "Optional. Sign out all other sessions, after a confirm."
        },
        {
          "name": "onSecure",
          "type": "(id) => void",
          "description": "Optional. The action on a flagged session, e.g. go to change the password."
        },
        {
          "name": "secureLabel",
          "type": "string",
          "default": "\"Change password\"",
          "description": "Label of that action."
        },
        {
          "name": "activeWindowMin",
          "type": "number",
          "default": "5",
          "description": "Minutes within which a session reads Active now."
        },
        {
          "name": "retentionNote",
          "type": "ReactNode",
          "default": "\"Sessions end after 30 days without use.\"",
          "description": "The footer note after the session count; null hides it. Match it to your own session lifetime."
        },
        {
          "name": "loading",
          "type": "boolean",
          "default": "false",
          "description": "Skeleton rows."
        },
        {
          "name": "now / locale",
          "type": "number / string",
          "default": "read after mount / \"en-US\"",
          "description": "The clock for relative times, in ms. Left out, the block reads the clock once after it mounts; until then rows show the full date, so server and client render the same."
        }
      ]
    }
  ],
  "handles": [
    "Puts this device first and keeps it from signing itself out from a row.",
    "Flags a sign-in from a new place with a badge and, in its details, what to do next.",
    "Uses Intl relative time (5 minutes ago, yesterday) and full UTC dates in the details.",
    "Removes signed-out rows with a short collapse; reduced motion removes them at once."
  ],
  "states": [
    {
      "state": "Loading",
      "moves": "Three skeleton rows",
      "timing": "pulse, still under reduced motion"
    },
    {
      "state": "Row open",
      "moves": "Details fold open under the row",
      "timing": "--su-dur"
    },
    {
      "state": "Signing out",
      "moves": "The row's button spins, then the row collapses",
      "timing": "--su-dur-fast"
    },
    {
      "state": "Only this device",
      "moves": "Sign out all others disables, a line says so",
      "timing": "none"
    },
    {
      "state": "Error",
      "moves": "The footer turns red with the message",
      "timing": "none"
    }
  ],
  "worksWith": [
    {
      "slug": "two-factor-setup",
      "title": "Two-Factor Setup",
      "note": "The rest of a security page."
    },
    {
      "slug": "device-login",
      "title": "Device Login",
      "note": "CLI sessions it creates show here as Command line."
    },
    {
      "slug": "settings-layout",
      "title": "Settings Layout",
      "note": "Its Security page has a compact session list; use this one for details and flags."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "Each row's summary is a button with aria-expanded that opens its details. Sign out buttons are named with the session (Sign out Browser 128 on Windows 11). The device kind is read out even though it is drawn as an icon, and results land in a polite live region."
      ]
    }
  ],
  "whenToUse": [
    "Showing people every place their account is signed in and letting them end any of them."
  ],
  "whenNotToUse": [
    "Switching between several signed-in accounts: that's an account switcher, not a security list."
  ]
};

export default meta;
