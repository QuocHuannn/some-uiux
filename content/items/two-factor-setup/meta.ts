import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "two-factor-setup",
  "title": "Two-Factor Setup",
  "description": "Turn on an authenticator app: scan a QR code or type the key, check a code, save backup codes (copy or download) and confirm, then later make new codes or turn it off behind a current code.",
  "section": "Blocks",
  "category": "Account & Settings",
  "usedFor": [
    "Security settings",
    "Enforced 2FA onboarding",
    "Admin accounts",
    "Compliance requirements"
  ],
  "examples": [
    {
      "title": "Two-factor setup",
      "controls": [
        "Start",
        "Off On, 2 codes left"
      ],
      "registry": [
        "two-factor-setup"
      ],
    }
  ],
  "registry": [
    "two-factor-setup"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "enabled / onEnabledChange",
          "type": "boolean / (on) => void",
          "description": "Whether 2FA is on. Set by a successful verify or disable."
        },
        {
          "name": "onStart",
          "type": "(signal) => Promise<{ ok, secret, uri } | { ok: false, error }>",
          "description": "Makes a secret: the key and its otpauth:// URI for the QR code."
        },
        {
          "name": "onVerify",
          "type": "(code, signal) => Promise<{ ok, backupCodes } | { ok: false, error }>",
          "description": "Checks the first code and turns 2FA on."
        },
        {
          "name": "onDisable",
          "type": "(code, signal, kind) => Promise<{ ok } | { ok: false, error }>",
          "description": "Checks a code and turns it off. kind is \"app\" (six digits) or \"backup\" (letters and digits, upper-cased, no dash)."
        },
        {
          "name": "backupCodeLength",
          "type": "number",
          "default": "8",
          "description": "Characters in a backup code without the dash; sizes the backup-code field in the turn-off dialog."
        },
        {
          "name": "onRegenerate",
          "type": "(signal) => Promise<{ ok, backupCodes } | …>",
          "description": "Optional. Replaces every backup code."
        },
        {
          "name": "enabledAt",
          "type": "string",
          "description": "ISO date, shown as Turned on <date>."
        },
        {
          "name": "backupCodesLeft / backupCodesTotal",
          "type": "number / number",
          "default": "— / 10",
          "description": "Shows how many are left; two or fewer turns amber."
        },
        {
          "name": "filename",
          "type": "string",
          "default": "\"backup-codes\"",
          "description": "Download name, without .txt."
        }
      ]
    }
  ],
  "handles": [
    "Three steps in one dialog (a bottom sheet on phones): scan, verify, save; the step and count are in the description.",
    "Groups the manual key in fours for reading and copies it without spaces.",
    "Verifies with the OTP input's own verifying and verified states before moving on.",
    "Will not close on the backup-codes step (Done, Escape, outside click or ×) until the person ticks that they saved them: 2FA is already on and the codes are never shown again.",
    "Turns off with a code from the app or, through \"Don't have your phone?\", a backup code in its own field.",
    "Copy says Copied only when the clipboard took the text; when the browser blocks it, the text is selected and the person is told to copy it by hand.",
    "Clears the secret, the code and the backup codes from state when the dialog closes.",
    "Turning off asks for a current code; new codes ask before replacing the old ones."
  ],
  "states": [
    {
      "state": "Off",
      "moves": "Badge Off and Set up",
      "timing": "none"
    },
    {
      "state": "Scan",
      "moves": "QR code and key; Next",
      "timing": "none"
    },
    {
      "state": "Verify",
      "moves": "OTP slots merge while checking, then turn green",
      "timing": "otp-input motion"
    },
    {
      "state": "Save codes",
      "moves": "Codes grid, Copy all, Download, the checkbox",
      "timing": "none"
    },
    {
      "state": "On",
      "moves": "Badge On, Turned on date, codes left, Make new codes, Turn off",
      "timing": "none"
    }
  ],
  "worksWith": [
    {
      "slug": "qr-code",
      "title": "QR Code",
      "note": "Draws the setup code."
    },
    {
      "slug": "otp-input",
      "title": "OTP Input",
      "note": "Checks the code."
    },
    {
      "slug": "sessions-devices",
      "title": "Sessions & Devices",
      "note": "The other half of a security page."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "The QR code has a text alternative and the key is always shown beside it. Copy buttons say Copied once the clipboard has the text, and announce it when they had to select the text instead. Each dialog returns focus to the button that opened it; when that button is gone (Set up after turning on, Turn off after turning off) focus goes to Set up or the section heading. Errors use role=alert."
      ]
    }
  ],
  "whenToUse": [
    "A security settings page that offers an authenticator app.",
    "Forcing 2FA on before someone can use admin features."
  ],
  "whenNotToUse": [
    "The sign-in challenge itself: use [Auth](/docs/auth-card) with a code step.",
    "Passwordless keys: passkeys are a separate method."
  ]
};

export default meta;
