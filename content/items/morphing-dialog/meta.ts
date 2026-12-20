import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "morphing-dialog",
  title: "Morphing Dialog",
  description: "A card that grows into a dialog and shrinks back into its place. The card's frame, image, title and subtitle travel to their spots in the dialog, so it reads as one object opening up. A native modal dialog: focus moves in and is trapped, Escape and a click outside close it, the page behind is inert and focus returns to the card.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Gallery details",
    "Product cards",
    "Release notes",
    "Team profiles"
  ],
  examples: [
    {
      title: "Morphing Dialog",
      controls: [],
      registry: [
        "morphing-dialog"
      ],
    },
    {
      title: "Release notes",
      controls: [],
      registry: [
        "morphing-dialog"
      ],
    },
    {
      title: "Controlled",
      controls: [],
      registry: [
        "morphing-dialog"
      ],
    }
  ],
  registry: [
    "morphing-dialog"
  ],
  props: [
    {
      title: "MorphingDialog",
      rows: [
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          description: "Control it yourself. Leave open out to let the card, Escape, the backdrop and the close button decide."
        },
        {
          name: "children",
          type: "ReactNode",
          description: "One MorphingDialogTrigger and one MorphingDialogContent."
        }
      ]
    },
    {
      title: "Parts",
      rows: [
        {
          name: "MorphingDialogTrigger",
          type: "button props",
          description: "The card: a button with aria-haspopup, aria-expanded and aria-controls. Do not nest other buttons or links in it."
        },
        {
          name: "MorphingDialogContent",
          type: "dialog props",
          description: "The native modal dialog. Default width min(32rem, 100% - 2rem), scrolls inside when taller than the viewport."
        },
        {
          name: "MorphingDialogImage",
          type: "img props",
          description: "Shared image. Decorative (empty alt) in the card, your alt in the dialog."
        },
        {
          name: "MorphingDialogTitle",
          type: "element props",
          description: "Shared title. A span in the card, the dialog's h2 and accessible name in the dialog."
        },
        {
          name: "MorphingDialogSubtitle",
          type: "element props",
          description: "Shared subtitle under the title."
        },
        {
          name: "MorphingDialogDescription",
          type: "div props",
          description: "Body text that arrives with the dialog; it becomes the dialog's description."
        },
        {
          name: "MorphingDialogClose",
          type: "button props + label",
          default: "label \"Close\"",
          description: "Close button, top right, on a frosted disc so it reads over an image."
        }
      ]
    },
    {
      title: "Motion",
      rows: [
        {
          name: "Morph",
          type: "-",
          description: "View Transitions morph each shared part (320ms open, 240ms close, ease out). Without them the dialog grows from the card's box with a transform and fades in. The card is hidden while the dialog is open, so it reads as one object."
        }
      ]
    }
  ],
  handles: [
    "Grows a card into a modal dialog and shrinks it back, with the frame, image, title and subtitle travelling to their places.",
    "Morphs with the View Transitions API, and grows the dialog from the card's box with a transform and a fade where it is missing.",
    "Opens a native modal dialog, so focus moves in and is trapped and the page behind is inert.",
    "Closes on Escape, on a click on the backdrop and from the close button, and returns focus to the card.",
    "Follows a finger pulled down from its top on a touch screen and closes past 30% of its height or on a quick flick, like Sheet and Drawer; a shorter pull springs back, and a pull while its content is scrolled scrolls it instead.",
    "Opens at the top with focus on the title when its first control would sit below the fold, so a short screen never opens it scrolled past the image.",
    "Names the dialog by its title and describes it by its description, and marks the card with aria-haspopup, aria-expanded and aria-controls.",
    "Hides the card while the dialog is open without shifting the layout, takes `open` and `onOpenChange` for a controlled dialog, and opens and closes at once with reduced motion."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The card paints in place",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The card's parts travel to the dialog as it grows; the backdrop fades in",
      timing: "320ms, ease out"
    },
    {
      state: "Close",
      moves: "The dialog's parts travel back into the card as it shrinks",
      timing: "240ms, ease out"
    },
    {
      state: "No View Transitions",
      moves: "The dialog grows from the card's box and fades in, and shrinks back on close",
      timing: "320ms / 240ms, ease out"
    },
    {
      state: "Pulled down (touch)",
      moves: "The dialog follows the finger and the backdrop fades; released, it closes or springs back",
      timing: "follows the finger, 280ms spring back"
    },
    {
      state: "Reduced motion",
      moves: "The dialog opens and closes at once; a pull still follows the finger and springs back at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "dialog",
      title: "Dialog",
      note: "Pairs with it: use Dialog for confirmations and forms that are not tied to a card."
    },
    {
      slug: "card",
      title: "Card",
      note: "Pairs with it: the trigger is a card that opens into its own detail."
    }
  ],
  notes: [],
  whenToUse: [
    "A grid of cards whose detail is a closer look at the same thing: a photo, a product, a person, a release.",
    "Places where keeping people oriented matters: the dialog clearly comes from, and returns to, the card they chose."
  ],
  whenNotToUse: [
    "Confirmations, forms and alerts with no card behind them: use [Dialog](/docs/dialog).",
    "Cards that hold their own buttons or links: the whole card is the trigger, so nested controls would be invalid."
  ]
};

export default meta;
