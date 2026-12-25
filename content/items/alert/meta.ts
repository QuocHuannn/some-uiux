import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "alert",
  title: "Alert",
  description: "An inline callout for a message about the page or form it sits in. Six tones, each with one signal, an optional title, one action and a dismiss button.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Run failed notice",
    "Quota warning",
    "Maintenance banner",
    "Form-level error"
  ],
  examples: [
    {
      title: "Alert",
      controls: [],
      registry: [
        "alert"
      ],
    },
    {
      title: "A declined card",
      controls: [],
      registry: [
        "alert",
        "button",
        "radio-group"
      ],
    },
    {
      title: "Removed, with a way back",
      controls: [],
      registry: [
        "alert",
        "button"
      ],
    },
    {
      title: "A tone for each message",
      controls: [],
      registry: [
        "alert"
      ],
    }
  ],
  registry: [
    "alert"
  ],
  props: [
    {
      rows: [
        {
          name: "tone",
          type: "\"neutral\" | \"accent\" | \"info\" | \"success\" | \"warning\" | \"danger\"",
          default: "\"info\"",
          description: "The icon carries the tone: its colour and its shape. The card stays neutral. Warning and danger use role=alert, the others role=status."
        },
        {
          name: "title",
          type: "ReactNode",
          description: "Bold first line; names the alert."
        },
        {
          name: "children",
          type: "ReactNode",
          description: "The message. Muted under a title."
        },
        {
          name: "action",
          type: "{ label, onClick }",
          description: "One secondary button under the message. It does not dismiss."
        },
        {
          name: "onDismiss",
          type: "() => void",
          description: "Shows a dismiss button; the alert hides itself and calls this."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "Replaces the tone's icon."
        }
      ]
    }
  ],
  handles: [
    "Draws an inline callout in six tones (neutral, accent, info, success, warning, danger) that sits in the page flow next to what it is about.",
    "Gives success, warning and danger an icon shape of their own (a check, a triangle, an octagon), so they read without colour. Neutral, accent and info share the circle-i.",
    "Picks role alert for warning and danger so a screen reader interrupts, and role status for the rest, through alertRole.",
    "Takes an optional bold title, a message and one action button that runs onClick and does not dismiss the alert.",
    "Shows a Dismiss button when onDismiss is passed, hides the alert itself and then calls your handler.",
    "Exports alertVariants as a cva map so you can add a tone that sets the --alert-tone variable."
  ],
  states: [
    {
      state: "Any change",
      moves: "It appears, updates and is removed at once",
      timing: "none"
    },
    {
      state: "Dismiss",
      moves: "The alert is removed from the page and onDismiss runs",
      timing: "none, at once"
    },
    {
      state: "Dismiss button hover",
      moves: "The button colour changes",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Nothing to remove; the alert never animated",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. The action prop renders a small secondary Button."
    },
    {
      slug: "toast",
      title: "Toast",
      note: "Pairs with it: Toast carries a message that comes from an event and fades; Alert stays until the cause is fixed."
    },
    {
      slug: "dialog",
      title: "Dialog",
      note: "Pairs with it: escalate an Alert to a Dialog when the user must make a choice."
    }
  ],
  notes: [
    {
      title: "After the action or the dismiss button",
      paragraphs: [
        "The alert is removed at once, and the button that had focus goes with it. In onClick and onDismiss, move focus to the thing the message was about, or to the next step.",
        "A dismissed alert stays hidden. To show a new message in the same place, give the Alert a new key."
      ]
    }
  ],
  whenToUse: [
    "A message about the page or form it sits in: a limit reached, a step that needs approval, a failure with a retry."
  ],
  whenNotToUse: [
    "A result that appears from an event and fades: use [Toast](/docs/toast).",
    "A decision the user must make before going on: use [Dialog](/docs/dialog).",
    "An error on one field: show it by the field: use [Input](/docs/input)."
  ]
};

export default meta;
