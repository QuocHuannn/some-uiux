import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "password-strength",
  title: "Password Strength",
  description: "A segmented meter with a written label, a live checklist of your rules, and a strong password one click away.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Sign-up form",
    "Change password",
    "Set a workspace secret",
    "Team invite setup"
  ],
  examples: [
    {
      title: "Sign-up form",
      controls: [],
      registry: [
        "password-strength"
      ],
    },
    {
      title: "Change password",
      controls: [],
      registry: [
        "password-strength"
      ],
    },
    {
      title: "Custom rules",
      controls: [],
      registry: [
        "password-strength"
      ],
    }
  ],
  registry: [
    "password-strength"
  ],
  props: [
    {
      rows: [
        {
          name: "value",
          type: "string",
          description: "The password being typed."
        },
        {
          name: "userInputs",
          type: "string[]",
          default: "[]",
          description: "Name, email and the like. A password containing them fails that rule and scores Weak at most."
        },
        {
          name: "rules",
          type: "PasswordRule[]",
          default: "passwordRules()",
          description: "The checklist. passwordRules({ minLength, mixedCase, number, symbol, notCommon, notPersonal }) builds the usual ones; add { id, label, test } for your own."
        },
        {
          name: "checklist",
          type: "boolean",
          default: "true",
          description: "Show the checklist under the meter."
        },
        {
          name: "segments",
          type: "4 | 5",
          default: "4",
          description: "Meter segments."
        },
        {
          name: "onGenerate",
          type: "(password) => void",
          description: "Shows \"Generate strong password\", then Copy. Fill your field with the value and reveal it."
        },
        {
          name: "generate",
          type: "{ length?, symbols? }",
          default: "{ length: 20, symbols: true }",
          description: "Generated passwords use every class and skip look-alikes (0/O, 1/l/I)."
        },
        {
          name: "announceDelay",
          type: "number",
          default: "700",
          description: "Milliseconds after typing stops before the strength is announced."
        },
        {
          name: "score",
          type: "(value, { userInputs }) => StrengthResult",
          default: "scorePassword",
          description: "Swap in your own estimate, for example from your server."
        }
      ]
    }
  ],
  handles: [
    "Scores a value from 0 to 4 with scorePassword: an entropy estimate from length and character classes, with penalties for repeats, runs and common words.",
    "Lowers the score when the password contains words from userInputs such as a name or email, and caps it when it is on the common list.",
    "Draws 4 or 5 segments with a text label, and exposes the meter as role meter with a plain-language valuetext.",
    "Lists live rules from passwordRules (length, mixed case, a number, a symbol, not common, not personal), and you can add your own { id, label, test }.",
    "Generates a strong password with crypto randomness through onGenerate, then offers a Copy button for the generated value.",
    "Waits announceDelay after typing stops before the polite screen reader message, and accepts your own score function for a server estimate."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The meter paints empty with the label Strength",
      timing: "none"
    },
    {
      state: "Score changes",
      moves: "Segments fill or empty left to right with a stagger",
      timing: "280ms, ease in-out, up to 4 steps of 40ms"
    },
    {
      state: "Label change",
      moves: "The old label fades up and the new one fades in with a short slide",
      timing: "180ms, ease out"
    },
    {
      state: "Rule met",
      moves: "The empty ring turns into a filled check that draws its tick",
      timing: "180ms, ease out"
    },
    {
      state: "Very strong reached",
      moves: "One sweep of light crosses the bar",
      timing: "280ms, ease out"
    },
    {
      state: "Hint line",
      moves: "The advice under the bar fades in or out, nothing moves",
      timing: "180ms, opacity only"
    },
    {
      state: "Reduced motion",
      moves: "Segments, checks and labels change at once and the sweep is skipped",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "password-field",
      title: "Password field",
      note: "Pairs with it: PasswordField takes the typing, this reads the same value and can fill it through onGenerate."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Generate and Copy are small Buttons."
    }
  ],
  notes: [],
  whenToUse: [
    "Sign-up and change-password forms, so people see what a good password needs as they type."
  ],
  whenNotToUse: [
    "Sign-in forms: never judge an existing password there: use [Password Field](/docs/password-field).",
    "Your real policy: enforce it on the server too."
  ]
};

export default meta;
