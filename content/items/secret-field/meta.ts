import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "secret-field",
  title: "Secret Field",
  description: "A read-only API key or token, masked to its prefix and last 4 characters. Reveal it by press and hold or with a toggle, copy it without showing it, and the mask comes back on its own.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "API keys on a settings page",
    "Webhook signing secrets",
    "The one-time view of a new key",
    "Tokens in a connect-your-agent flow"
  ],
  examples: [
    {
      title: "Secret Field",
      controls: [
        "Reveal",
        "Hold Toggle",
        "Size",
        "Sm Md Lg"
      ],
      registry: [
        "secret-field"
      ],
    },
    {
      title: "Without a prefix",
      controls: [],
      registry: [
        "secret-field"
      ],
    },
    {
      title: "Fetched on request",
      controls: [],
      registry: [
        "secret-field"
      ],
    }
  ],
  registry: [
    "secret-field"
  ],
  props: [
    {
      rows: [
        {
          name: "value",
          type: "string",
          description: "The secret. Rendered only while revealed. Leave it out and pass parts and load for a key your server hands out on request."
        },
        {
          name: "parts / load",
          type: "{ head, tail } / (signal) => Promise<string | null>",
          description: "What the mask shows (your stored prefix and last 4), and a fetch that runs on reveal or copy. The loaded key is dropped again when the mask comes back; resolve null when it cannot be shown again: the field says so for a moment in unavailableLabel, and it is announced. Pass \"\" to say it yourself."
        },
        {
          name: "label / aria-labelledby",
          type: "string / string",
          description: "The field's name for screen readers, or the id of your visible label."
        },
        {
          name: "revealMode",
          type: "\"hold\" | \"toggle\"",
          default: "\"hold\"",
          description: "Hold: shown while the eye is pressed. Toggle: the eye shows and hides it."
        },
        {
          name: "revealTimeout",
          type: "number | null",
          default: "10000",
          description: "Toggle mode: ms before the mask comes back. 0 or null keeps it until hidden by hand."
        },
        {
          name: "revealed / onRevealedChange",
          type: "boolean / (revealed, cause) => void",
          description: "Control the reveal. The cause is hold, toggle, release, copy, timeout, blur or hidden."
        },
        {
          name: "onReveal",
          type: "(cause: \"hold\" | \"toggle\") => void",
          description: "Called each time the key is shown, for an audit log."
        },
        {
          name: "onCopy",
          type: "() => void",
          description: "Called after the key is on the clipboard."
        },
        {
          name: "prefix",
          type: "\"auto\" | number | string",
          default: "\"auto\"",
          description: "What stays at the start: a type prefix like su_live_, a number of characters, or a literal prefix."
        },
        {
          name: "visibleEnd",
          type: "number",
          default: "4",
          description: "Characters that stay at the end. A short secret hides everything."
        },
        {
          name: "copyable / copiedLabel",
          type: "boolean / string",
          default: "true / \"Copied\"",
          description: "Show the copy button, and what is announced after a copy and shown beside the key where there is room."
        },
        {
          name: "actions",
          type: "ReactNode",
          description: "Controls at the end of the field, e.g. a Rotate button."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "28, 32 or 36px high, the same as Input; taller on touch screens."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Masked, with the buttons off."
        },
        {
          name: "MaskedSecret",
          type: "{ parts, className? }",
          description: "The mask on its own, for lists where a key is shown but never revealed. splitSecret(value) builds its parts."
        }
      ]
    }
  ],
  handles: [
    "Masks the key to its type prefix and last 4 characters with a fixed run of dots, so the mask never tells how long the key is, and keeps the secret out of the DOM until it is revealed.",
    "Reveals by press and hold (hidden again on release) or by a toggle that hides again after 10 seconds, with a hairline that drains on the same clock.",
    "Copies the whole key without showing it, says Copied beside the key, and puts the mask back if it was showing.",
    "Says in the field when a key cannot be loaded, shown again or copied, and breathes while it loads.",
    "Puts the mask back when focus leaves the field, when the tab is hidden and when the window loses focus.",
    "Calls onReveal each time the key is shown, with hold or toggle, so your server can write an audit entry.",
    "Takes a Rotate button or a menu at the end, and lines up with Input at 28, 32 and 36px."
  ],
  states: [
    {
      state: "First render",
      moves: "Masked; nothing plays",
      timing: "none"
    },
    {
      state: "Reveal",
      moves: "The key opens between its two ends: the last characters slide out to their place and the hidden middle is uncovered in the gap; the eye turns into eye-off (the action is now hide). A field that starts out revealed is simply open",
      timing: "410ms, glide"
    },
    {
      state: "Hide",
      moves: "Every letter is a dot at once, then the last characters slide back over the dots. A quick second press turns it round from where it is",
      timing: "The secret is gone at once; 410ms, glide"
    },
    {
      state: "Toggled reveal",
      moves: "A hairline under the key drains from full to empty, then the mask comes back",
      timing: "10s linear (revealTimeout)"
    },
    {
      state: "Copy",
      moves: "The copy icon becomes a check that draws in, and Copied stands beside the key where there is room; the mask comes back",
      timing: "180ms, back after 1.6s"
    },
    {
      state: "Focus leaves, tab hidden, window blur",
      moves: "Masked at once",
      timing: "instant"
    },
    {
      state: "Reduced motion",
      moves: "Every change is instant; the drain hairline is not drawn and the timeout still hides it",
      timing: "0ms"
    }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
