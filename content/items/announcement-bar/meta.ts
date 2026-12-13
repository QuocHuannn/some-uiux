import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "announcement-bar",
  title: "Announcement Bar",
  description: "One line above the header for a launch, a sale or a notice: a link or CTA, an optional countdown, tones, and a dismissal remembered per id.",
  section: "Blocks",
  category: "Layout",
  usedFor: [
    "Launch notice",
    "Model release banner",
    "Event countdown",
    "Maintenance warning"
  ],
  examples: [
    {
      title: "Announcement Bar",
      controls: [],
      registry: [
        "announcement-bar"
      ],
    }
  ],
  registry: [
    "announcement-bar"
  ],
  props: [
    {
      rows: [
        {
          name: "id",
          type: "string",
          description: "The dismissal is stored as su-announcement:<id>. Use a new id for a new announcement."
        },
        {
          name: "action",
          type: "{ label, href?, onClick? }",
          description: "A link (with an arrow) or a button after the message."
        },
        {
          name: "countdown",
          type: "{ end, label?, onEnd?, hideWhenDone? }",
          description: "Ticks every second; screen readers get the time left in minutes. hideWhenDone collapses the bar at zero."
        },
        {
          name: "tone",
          type: "\"inverted\" | \"neutral\" | \"accent\" | \"warning\" | \"success\"",
          default: "\"inverted\"",
          description: "Colours; text keeps 4.5:1 contrast in both themes."
        },
        {
          name: "dismissible / persist / onDismiss",
          type: "boolean / boolean / () => void",
          default: "true / true",
          description: "The close button, and whether the dismissal is remembered in localStorage."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "A 16px mark before the message."
        }
      ]
    }
  ],
  handles: [
    "Sits above the header as one line with a message, an optional icon and an action that is a link with an arrow or a button.",
    "Counts down to an end date: the digits tick from a 1-second timer, while screen readers get a minute-level sentence instead of the seconds.",
    "Calls countdown.onEnd when the time runs out and closes the bar when hideWhenDone is set.",
    "Remembers a dismissal in localStorage under su-announcement:<id>, and never throws when storage is blocked.",
    "Hides itself before paint when it was dismissed earlier, so a returning visitor sees no flash and no layout jump.",
    "Offers five tones (neutral, inverted, accent, warning, success), a dismiss button that can be turned off, and persist={false} to skip storage."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The bar paints open, or hidden at once if it was dismissed before",
      timing: "none"
    },
    {
      state: "Dismissed now",
      moves: "The height collapses so a sticky header below slides up",
      timing: "280ms, ease out"
    },
    {
      state: "Dismissed on an earlier visit",
      moves: "The bar is closed before the first paint",
      timing: "none"
    },
    {
      state: "Countdown",
      moves: "The digits change each second",
      timing: "every 1s, no animation"
    },
    {
      state: "Dismiss button hover",
      moves: "The button background and opacity change",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The bar closes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "site-header",
      title: "Site header",
      note: "Pairs with it: stack the bar above a sticky header and the header slides up when it collapses."
    },
    {
      slug: "hero",
      title: "Hero",
      note: "Pairs with it: a launch notice over the hero repeats the same news with a countdown."
    }
  ],
  notes: [],
  whenToUse: [
    "A launch, a sale with a deadline or a maintenance notice above the header, dismissed once per visitor."
  ],
  whenNotToUse: [
    "Messages about a single action, like Saved: use [Toast](/docs/toast).",
    "Anything the user must act on before going on: use [Dialog](/docs/dialog)."
  ]
};

export default meta;
