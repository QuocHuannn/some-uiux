import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "otp-input",
  title: "OTP Input",
  description: "A one-time code in separate slots: paste fills them all, typing moves forward, backspace moves back.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Email sign-in code",
    "Two-factor check",
    "Confirm an invite",
    "Approve an agent action"
  ],
  examples: [
    {
      title: "OTP Input",
      controls: [],
      registry: [
        "otp-input"
      ],
    }
  ],
  registry: [
    "otp-input"
  ],
  props: [
    {
      rows: [
        {
          name: "length",
          type: "number",
          default: "6",
          description: "Number of slots."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string",
          default: "\"\"",
          description: "The code so far."
        },
        {
          name: "onComplete",
          type: "(code) => void",
          description: "Fires when every slot is filled."
        },
        {
          name: "onVerify",
          type: "(code, signal) => boolean | Promise<boolean>",
          description: "Checks a complete code. While it runs the slots slide together into one pill; true turns it green with a check and the label; false or a throw shakes it once and splits it back with the code cleared and marked invalid. The signal aborts when the code changes or the input unmounts."
        },
        {
          name: "status / onStatusChange",
          type: "\"idle\" | \"verifying\" | \"verified\" | \"error\"",
          default: "\"idle\"",
          description: "The verify state, to control it yourself or to follow it (for a message under the field)."
        },
        {
          name: "verifiedLabel",
          type: "string",
          default: "\"Verified\"",
          description: "Words in the green pill."
        },
        {
          name: "mode",
          type: "\"numeric\" | \"alphanumeric\"",
          default: "\"numeric\"",
          description: "Accepted characters; letters are upper-cased. Sets inputMode for the right mobile keyboard."
        },
        {
          name: "mask",
          type: "boolean",
          default: "false",
          description: "Dots instead of characters."
        },
        {
          name: "groups",
          type: "number[]",
          description: "Gaps after these slot counts, e.g. [3]."
        },
        {
          name: "invalid / disabled",
          type: "boolean",
          default: "false",
          description: "Red ring / not editable. Inside a Field with an error, invalid is set for you."
        },
        {
          name: "size",
          type: "\"md\" | \"lg\"",
          default: "\"md\"",
          description: "40 or 48px slots."
        },
        {
          name: "Motion",
          type: "-",
          description: "A typed character drops 6px into its slot (180ms); one focus tint slides to the active slot (120ms); a caret blinks in the empty active slot; merging, the slots slide together and square their inner corners (180ms); an error shakes once (280ms). Reduced motion: all instant, the caret steady."
        },
        {
          name: "id / name",
          type: "string",
          description: "id goes on the first slot (for Field); name adds a hidden input with the whole code."
        }
      ]
    }
  ],
  handles: [
    "Splits a code across length slots (6 by default), each a real input that takes one character and moves on.",
    "Fills every slot from one paste, starting at the first slot when the pasted text is as long as the whole code.",
    "Backspace clears the slot, or the one before when it is already empty; Delete, ArrowLeft, ArrowRight, Home and End move around the row.",
    "Accepts digits in numeric mode and letters plus digits in alphanumeric mode, upper-casing the latter and dropping anything else.",
    "Calls onComplete once, when the last slot fills, and sets one-time-code autocomplete on the first slot so a phone can offer the SMS code.",
    "Masks characters with mask, draws a gap after the slot counts in groups, and marks every slot invalid together through invalid."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The slots paint empty or with the value",
      timing: "none"
    },
    {
      state: "Focus",
      moves: "The slot gets a ring and its text is selected",
      timing: "180ms, ease out"
    },
    {
      state: "Typing a character",
      moves: "It lands in the slot and focus moves to the next one",
      timing: "none, at once"
    },
    {
      state: "Invalid",
      moves: "Every slot swaps its ring to red",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The ring still changes colour, with no other motion to remove",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "password-field",
      title: "Password field",
      note: "Pairs with it: the password step comes first, then the code step."
    },
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: a Resend button sits under the slots while onComplete submits."
    }
  ],
  notes: [],
  whenToUse: [
    "One-time codes from email or SMS, with paste, auto-advance and an error state."
  ],
  whenNotToUse: [
    "Passwords or long tokens: use [Password Field](/docs/password-field)."
  ]
};

export default meta;
