import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "light-dimmer",
  title: "Light Dimmer",
  description: "A photo of a room with a dimmer under it. The same picture is taken twice, with the lamps off and with them on, and laid over each other, so the slider brings up the real light with its real shadows and leaves the window alone. A switch turns the lamps off and back to where they were.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "A lamp in a shop: what it does to a table at 20 percent",
    "A venue where guests choose the light for each part of the evening",
    "The room view of a smart home"
  ],
  examples: [
    {
      title: "Light Dimmer",
      controls: [],
      registry: [
        "light-dimmer"
      ]
    },
    {
      title: "Light for your evening",
      controls: [
        "Part of the evening"
      ],
      registry: [
        "light-dimmer"
      ]
    }
  ],
  registry: [
    "light-dimmer"
  ],
  props: [
    {
      rows: [
        {
          name: "lit / dark",
          type: "string / string",
          default: "required",
          description: "The two photos: same tripod, same crop, same size."
        },
        {
          name: "alt",
          type: "string",
          default: "required",
          description: "What the photo shows, whatever the light."
        },
        {
          name: "width / height",
          type: "number / number",
          default: "required",
          description: "The size of both files."
        },
        {
          name: "label",
          type: "string",
          default: "\"Lights\"",
          description: "Names the lamps: the label of the slider and of the switch."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "number / number / (value) => void",
          default: "- / 60 / -",
          description: "The level, 0 (off) to 100."
        },
        {
          name: "onValueCommit",
          type: "(value) => void",
          description: "Once per drag, key press or button, for saving."
        },
        {
          name: "levels",
          type: "{ label, value }[]",
          description: "Named levels to jump to."
        },
        {
          name: "formatValue",
          type: "(value) => string",
          default: "\"Off\", \"40%\"",
          description: "The level in words, for the readout and screen readers."
        },
        {
          name: "children",
          type: "ReactNode",
          description: "A line or buttons of your own under the controls."
        },
        {
          name: "photoClassName / className",
          type: "string / string",
          description: "Classes for the photo's frame, e.g. another shape, and for the card."
        }
      ]
    }
  ],
  handles: [
    "Mixes two real photos, so lamps glow, shadows move and the night outside stays as it is. A brightness filter can do none of that.",
    "Remembers the level the switch turned off from, also when the page sets it.",
    "Says so when a photo is missing and keeps the dimmer working, for a page that controls real lamps."
  ],
  states: [
    {
      state: "Drag or arrow keys",
      moves: "The light follows",
      timing: "base (180ms)"
    },
    {
      state: "Switch, or a named level",
      moves: "The light fades to it",
      timing: "base (180ms)"
    },
    {
      state: "A photo is missing",
      moves: "A line in its place; the controls still work",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The light is there at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "control-center",
      title: "Control Center",
      note: "All the devices of a home on one panel."
    },
    {
      slug: "compare-slider",
      title: "Compare Slider",
      note: "Two versions of a photo side by side, with a line between."
    },
    {
      slug: "slider",
      title: "Slider",
      note: "The control on its own."
    }
  ],
  notes: [
    {
      title: "The two photos",
      paragraphs: [
        "Put the camera on a tripod, fix focus, exposure and white balance for the lit picture, and take the second one with the lamps off. If the edges double at half light, the camera moved."
      ]
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The slider has the usual keys: arrows, Page Up and Page Down, Home and End. The switch says whether the lamps are on. The photo is described once, without its light; the level is read by the slider."
      ]
    }
  ],
  whenToUse: [
    "The light itself is what people choose."
  ],
  whenNotToUse: [
    "Before and after pictures: use [Compare Slider](/docs/compare-slider)."
  ]
};

export default meta;
