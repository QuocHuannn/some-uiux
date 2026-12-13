import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cookie-consent",
  title: "Cookie Consent",
  description: "A consent banner with Accept all, Reject all and Customize, and a preferences dialog with one switch per category. It asks once, saves the choice and tells you, and never blocks the page. Rejecting is exactly as easy as accepting. some-uiux's own site sets one preference cookie (your theme) and no tracking cookies, so it needs no consent banner; this block is for your product.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: [
    "Cookie banner",
    "Analytics opt-in",
    "Privacy preferences dialog",
    "Footer cookie settings link",
    "Consent before scripts load"
  ],
  examples: [
    {
      title: "Cookie Consent",
      controls: [
        "Categories",
        "Three Four",
        "Policy link",
        "Ask again"
      ],
      registry: [
        "cookie-consent"
      ],
    }
  ],
  registry: [
    "cookie-consent"
  ],
  props: [
    {
      rows: [
        {
          name: "categories",
          type: "{ id, label, description, required? }[]",
          default: "necessary, analytics, marketing",
          description: "`required` categories are shown as Always on and stay on in every choice."
        },
        {
          name: "storageKey",
          type: "string | null",
          default: "\"su-cookie-consent\"",
          description: "localStorage key. The saved value is versioned: a new category asks again. `null` keeps the choice in memory."
        },
        {
          name: "onChange",
          type: "(choice, source) => void",
          description: "Called with { id: boolean } and \"accept_all\", \"reject_all\" or \"custom\". Not called for a choice read from storage."
        },
        {
          name: "policy",
          type: "{ label, href }",
          description: "A link to your cookie policy, in the banner text."
        },
        {
          name: "title / description",
          type: "string",
          description: "The banner copy."
        },
        {
          name: "inline",
          type: "boolean",
          default: "false",
          description: "Render in the flow instead of fixed to the bottom corner."
        }
      ]
    }
  ],
  handles: [
    "Renders a small card fixed to the bottom corner, or in the flow with `inline`, that asks once and never blocks the page or takes focus.",
    "Puts Accept all and Reject all side by side in the same style, so rejecting takes one click, with Customize next to them.",
    "Opens a preferences dialog with one switch per category from `categories`, where a `required` category shows Always on and cannot be turned off.",
    "Saves the choice in localStorage under `storageKey` with a version and a timestamp, and asks again when the version or a category changes.",
    "Calls `onChange` with the final choice and its source (accept_all, reject_all or custom) so you load scripts only after it, but not for a choice read from storage.",
    "Reopens the dialog from anywhere through openCookiePreferences(), and renders nothing until it has read storage, so a returning visitor sees no flash."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing renders until storage is read, then the banner or nothing",
      timing: "none"
    },
    {
      state: "Choose Accept all or Reject all",
      moves: "The banner is removed at once",
      timing: "none"
    },
    {
      state: "Open Customize",
      moves: "The dialog comes from its own component",
      timing: "none"
    },
    {
      state: "Toggle a category",
      moves: "The switch moves from its own component",
      timing: "none"
    },
    {
      state: "Reopen from the footer",
      moves: "The dialog opens with the saved choice filled in",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "dialog",
      title: "Dialog",
      note: "Installed with it. The preferences open in it, and it traps focus where the banner does not."
    },
    {
      slug: "switch",
      title: "Switch",
      note: "Installed with it. Each optional category is one switch with its label as the accessible name."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. The three banner actions and the dialog footer are its buttons."
    }
  ],
  notes: [],
  whenToUse: [
    "A product that sets analytics or marketing cookies and has to ask first.",
    "A footer link that reopens the preferences later."
  ],
  whenNotToUse: [
    "A site-wide message that is not about consent: use [Announcement Bar](/docs/announcement-bar).",
    "A choice inside a form: use [Switch](/docs/switch)."
  ]
};

export default meta;
