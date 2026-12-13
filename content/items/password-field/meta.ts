import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "password-field",
  title: "Password Field",
  description: "Our Input for passwords: a show/hide toggle, a Caps Lock warning, and autocomplete for sign-in or a new password.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Sign-in form",
    "Create an account",
    "Rotate an API login",
    "Confirm before deleting"
  ],
  examples: [
    {
      title: "Password Field",
      controls: [],
      registry: [
        "password-field"
      ],
    }
  ],
  registry: [
    "password-field"
  ],
  props: [
    {
      rows: [
        {
          name: "purpose",
          type: "\"current\" | \"new\"",
          default: "\"current\"",
          description: "Sets autocomplete to current-password (sign-in) or new-password (sign-up, change password)."
        },
        {
          name: "revealed / defaultRevealed / onRevealedChange",
          type: "boolean",
          default: "false",
          description: "Whether the value is shown. The eye button is a toggle with aria-pressed."
        },
        {
          name: "capsLockWarning",
          type: "boolean | ReactNode",
          default: "true",
          description: "A \"Caps Lock\" chip in the field while it is on, also announced to screen readers. Pass text to change it, false to hide it."
        },
        {
          name: "autoComplete",
          type: "string",
          description: "Overrides the token from purpose."
        },
        {
          name: "size / invalid / disabled / ...",
          type: "Input props",
          description: "Everything else goes to Input. Inside a Field, label, hint, error and required are wired for you."
        }
      ]
    }
  ],
  handles: [
    "Wraps Input with type password and an eye button that shows or hides the value, exposed as aria-pressed.",
    "Sets the autocomplete token from purpose: current-password for sign-in and new-password for sign-up, so password managers fill the right thing.",
    "Shows a Caps Lock chip while the key is on, read from getModifierState on key down and key up, and clears it on blur.",
    "Announces the Caps Lock state through a status region that is always in the DOM, and adds its id to aria-describedby while it shows.",
    "Takes revealed, defaultRevealed and onRevealedChange, so the show state can be controlled from outside.",
    "Turns off autocapitalize, autocorrect and spellcheck, and accepts every Input prop such as size, invalid and trailing."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The field paints hidden unless defaultRevealed is set",
      timing: "none"
    },
    {
      state: "Caps Lock on",
      moves: "The Caps Lock chip pops in inside the field",
      timing: "120ms, ease out"
    },
    {
      state: "Caps Lock off or blur",
      moves: "The chip is removed",
      timing: "none, at once"
    },
    {
      state: "Reveal toggle",
      moves: "The value switches between dots and text",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The chip appears without the pop",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "input",
      title: "Input",
      note: "Installed with it. PasswordField passes everything except type and autoComplete straight to Input."
    },
    {
      slug: "password-strength",
      title: "Password strength",
      note: "Pairs with it: feed the typed value to the meter on sign-up and change forms."
    }
  ],
  notes: [],
  whenToUse: [
    "Sign-in, sign-up and change-password fields: show/hide, a Caps Lock warning and the right autocomplete."
  ],
  whenNotToUse: [
    "One-time codes from email or SMS: use [OTP Input](/docs/otp-input).",
    "API keys and tokens the person already has: use [Secret Field](/docs/secret-field)."
  ]
};

export default meta;
