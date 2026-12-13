import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "theme-toggle",
  title: "Theme Toggle",
  description: "A button that switches light and dark and reveals the new theme with a circle growing from where you clicked, a wipe, or a fade. The icon turns from sun to moon. Without View Transitions, or with reduced motion, the theme changes at once.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Light and dark switch",
    "App header control",
    "Docs site theme",
    "Settings page theme"
  ],
  examples: [
    {
      title: "Theme Toggle",
      controls: [
        "Reveal",
        "Circle Wipe Fade",
        "Speed",
        "280ms Slow"
      ],
      registry: [
        "theme-toggle"
      ],
    },
    {
      title: "With system",
      controls: [],
      registry: [
        "theme-toggle"
      ],
    },
    {
      title: "Icon",
      controls: [],
      registry: [
        "theme-toggle"
      ],
    },
    {
      title: "No flash on load",
      controls: [],
      registry: [
        "theme-toggle"
      ],
    }
  ],
  registry: [
    "theme-toggle"
  ],
  props: [
    {
      rows: [
        {
          name: "theme / onThemeChange",
          type: "\"light\" | \"dark\" | \"system\"",
          description: "Controlled. onThemeChange runs inside the transition: change the theme synchronously there."
        },
        {
          name: "defaultTheme",
          type: "Theme",
          default: "\"system\"",
          description: "Uncontrolled start before anything is saved."
        },
        {
          name: "storageKey / darkClass",
          type: "string",
          default: "\"theme\" / \"dark\"",
          description: "Uncontrolled: where it saves, and the class it sets on <html>."
        },
        {
          name: "variant",
          type: "\"circle\" | \"wipe\" | \"fade\"",
          default: "\"circle\"",
          description: "Circle grows from the click (the button centre for keyboard); the wipe runs away from the button's side."
        },
        {
          name: "duration",
          type: "number",
          default: "450",
          description: "Reveal length in ms. A one-shot page reveal, so it runs longer than the motion tokens."
        },
        {
          name: "cycle",
          type: "boolean",
          default: "false",
          description: "Light, dark, then system."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "Square ghost button sizes; taller on touch screens."
        }
      ]
    },
    {
      rows: [
        {
          name: "transitionTheme(apply, { variant?, origin?, duration? })",
          type: "Promise<'instant' | 'animated'>",
          description: "The reveal on its own, for menus and shortcuts: apply must change the theme synchronously."
        },
        {
          name: "originFromElement(el) / originFromEvent(e)",
          type: "{ x, y }",
          description: "Where the reveal starts."
        },
        {
          name: "themeScript(storageKey?, darkClass?)",
          type: "string",
          description: "The inline no-flash script."
        }
      ]
    }
  ],
  handles: [
    "Reveals the new theme with a View Transition as a circle that grows from the click point, a wipe, or a fade, chosen with the variant prop.",
    "Starts the circle from the centre of the button when the click comes from the keyboard, where the pointer position would report 0,0.",
    "Keeps the choice in localStorage under storageKey and toggles the dark class on html in uncontrolled mode, and follows the system setting while on system.",
    "Becomes controlled with theme and onThemeChange, where the handler runs inside the transition and must change the theme synchronously.",
    "Exports themeScript for an inline head script so a saved dark theme never flashes light, and transitionTheme for menus and shortcuts.",
    "Applies the theme at once when the browser has no View Transitions or the user prefers reduced motion, and cycles light, dark, system with the cycle prop."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The icon paints for the resolved theme and the label reads Toggle theme until mounted",
      timing: "none"
    },
    {
      state: "Icon morph",
      moves: "The sun rays turn away and shrink while the core grows and a mask cuts the crescent",
      timing: "280ms, ease out"
    },
    {
      state: "Reveal",
      moves: "The new theme is clipped in from the click point, from a side, or by opacity for the length of the duration prop",
      timing: "none"
    },
    {
      state: "System marker",
      moves: "A small dot appears at the corner while the theme is system",
      timing: "none, at once"
    },
    {
      state: "No View Transitions",
      moves: "The theme changes at once",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The reveal and the icon morph are skipped",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. The toggle is a square ghost Button, so it shares sizes with the buttons beside it."
    },
    {
      slug: "user-menu",
      title: "User menu",
      note: "Pairs with it: the account panel has its own Light, Dark and System switch for the same setting."
    },
    {
      slug: "segmented-control",
      title: "Segmented control",
      note: "Pairs with it: use three segments in settings when you want the choice visible instead of a cycle."
    }
  ],
  notes: [],
  whenToUse: [
    "The light and dark switch in a site or app header.",
    "Cycling light, dark and system where there is no room for a menu."
  ],
  whenNotToUse: []
};

export default meta;
