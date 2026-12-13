import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "device-login",
  "title": "Device Login",
  "description": "Connect a command-line tool or a device with the code it printed: enter the code (or arrive with it in the link), confirm which device asked, from where and when, approve or deny, then a clear return to your terminal.",
  "section": "Blocks",
  "category": "Account & Settings",
  "usedFor": [
    "CLI login (device authorization flow)",
    "Coding-agent sign-in",
    "TV and kiosk pairing",
    "Headless servers"
  ],
  "examples": [
    {
      "title": "Device login",
      "controls": [
        "Entry",
        "Typed From link",
        "Demo",
        "Start over"
      ],
      "registry": [
        "device-login"
      ],
    }
  ],
  "registry": [
    "device-login"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "onLookup",
          "type": "(code, signal) => Promise<{ ok, request } | { ok: false, error, kind? }>",
          "description": "Checks the code and returns who asked: { client, device?, location?, ip?, requestedAt?, access? }."
        },
        {
          "name": "onDecision",
          "type": "(code, approve, signal) => Promise<{ ok } | { ok: false, error }>",
          "description": "Records Approve or Deny."
        },
        {
          "name": "defaultCode",
          "type": "string",
          "description": "The code from the link; it is filled in and checked at once."
        },
        {
          "name": "length",
          "type": "number",
          "default": "8",
          "description": "Characters in the code."
        },
        {
          "name": "groups",
          "type": "number[]",
          "default": "[length / 2]",
          "description": "Where the code splits, shown as ABCD-EFGH."
        },
        {
          "name": "mode",
          "type": "\"alphanumeric\" | \"numeric\"",
          "default": "\"alphanumeric\"",
          "description": "Letters are upper-cased as they're typed or pasted."
        },
        {
          "name": "account",
          "type": "{ name?, email }",
          "description": "Shown on the confirm step, with Switch when onSwitchAccount is set."
        },
        {
          "name": "onStepChange",
          "type": "(step) => void",
          "description": "code, confirm, approved or denied, e.g. to sync the URL."
        },
        {
          "name": "footer",
          "type": "ReactNode",
          "description": "A line under the card."
        }
      ]
    }
  ],
  "handles": [
    "Fills in and checks a code from the link without a click; a typed code checks itself when the last slot fills.",
    "Puts the code next to the device details so the person compares it with the terminal before approving.",
    "Offers a way back when the code doesn't match, and a plain explanation after Deny.",
    "Focuses each new step's heading and announces checking, approving and denying."
  ],
  "states": [
    {
      "state": "Code",
      "moves": "OTP slots; Continue enables when full",
      "timing": "otp-input motion"
    },
    {
      "state": "Checking",
      "moves": "Slots disabled, Continue spins",
      "timing": "none"
    },
    {
      "state": "Wrong or expired code",
      "moves": "Slots marked invalid with the reason",
      "timing": "none"
    },
    {
      "state": "Confirm",
      "moves": "Code, device, place, time, access; Deny and Approve",
      "timing": "none"
    },
    {
      "state": "Approved / denied",
      "moves": "An icon, a heading and what to do next",
      "timing": "none"
    }
  ],
  "worksWith": [
    {
      "slug": "otp-input",
      "title": "OTP Input",
      "note": "The code field inside."
    },
    {
      "slug": "oauth-consent",
      "title": "OAuth Consent",
      "note": "The browser-redirect take on the same consent."
    },
    {
      "slug": "sessions-devices",
      "title": "Sessions & Devices",
      "note": "Where the connected CLI shows up afterwards."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "The code field is named Device code and described by the instruction. Details are a description list, so screen readers pair each label with its value. Errors use role=alert."
      ]
    }
  ],
  "whenToUse": [
    "A CLI, coding agent or device that can't open a browser on its own and prints a code."
  ],
  "whenNotToUse": [
    "A web or mobile app that can redirect: use [OAuth Consent](/docs/oauth-consent).",
    "Email verification codes: use [Verify Email](/docs/verify-email)."
  ]
};

export default meta;
