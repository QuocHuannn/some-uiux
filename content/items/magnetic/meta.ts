import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "magnetic",
  title: "Magnetic",
  description: "Wrap a button, an icon or a link and it leans toward your pointer as it comes near, more the closer it gets, then springs back when the pointer moves away. Only an inner layer moves, so the layout and the place you aim at stay put. Off on touch, while offscreen and with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Hero call to action",
    "Icon toolbars",
    "Social actions",
    "Navigation links"
  ],
  examples: [
    {
      title: "Magnetic",
      controls: [
        "Strength",
        "Subtle Default Strong",
        "Reach",
        "24px 48px 96px",
        "Pull"
      ],
      registry: [
        "magnetic"
      ],
    }
  ],
  registry: [
    "magnetic"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "The element to pull: a button, an icon button, a link."
        },
        {
          name: "strength",
          type: "number",
          default: "0.3",
          description: "Share of the pointer's offset from the centre the element follows, 0 to 1."
        },
        {
          name: "range",
          type: "number",
          default: "48",
          description: "How far past the element's edge the pull reaches, in px."
        },
        {
          name: "disabled",
          type: "boolean",
          description: "Turn the pull off; the element springs back."
        },
        {
          name: "className / innerClassName",
          type: "string / string",
          description: "Classes for the outer box that stays put (default inline-flex) and the inner layer that moves."
        },
        {
          name: "Motion",
          type: "-",
          description: "A spring on the inner layer's transform, one rAF loop while it moves. The outer box is measured, so the pull cannot feed on itself. Listens only while on screen; ignores touch; still with reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Pulls the wrapped element toward the pointer once the pointer is within `range` px of its edge, growing smoothly as it gets closer.",
    "Sets how far it follows with `strength` and how far the pull reaches with `range`.",
    "Springs back with a slight overshoot when the pointer moves away, leaves the window or the window loses focus.",
    "Moves only an inner layer by transform, so the layout, the hit area and keyboard focus rings stay where they are.",
    "Listens for the pointer only while on screen and runs one frame loop only while the spring is moving.",
    "Stays still on touch and with reduced motion, and with `disabled`."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The element sits in place",
      timing: "none"
    },
    {
      state: "Pointer comes near",
      moves: "The element leans toward it",
      timing: "spring"
    },
    {
      state: "Pointer moves away",
      moves: "The element springs back with a small overshoot",
      timing: "spring, about 400ms"
    },
    {
      state: "Reduced motion or touch",
      moves: "The element stays still",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: wrap the one call to action on a hero."
    },
    {
      slug: "floating-dock",
      title: "Floating dock",
      note: "Pairs with it: icons in a dock that lean toward the pointer."
    },
    {
      slug: "custom-cursor",
      title: "Custom cursor",
      note: "Pairs with it: a drawn cursor and a pull on the targets it moves over."
    }
  ],
  notes: [],
  whenToUse: [
    "One or two calls to action on a hero or a closing section, where a small pull invites the click.",
    "A short row of icon buttons, such as social actions on a post."
  ],
  whenNotToUse: [
    "Dense toolbars, forms and menus: things that move under the pointer are harder to hit.",
    "Anything people click many times in a row: the movement gets in the way."
  ]
};

export default meta;
