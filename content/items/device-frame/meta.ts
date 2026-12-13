import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "device-frame",
  title: "Device Frame",
  description: "A laptop with a notch, an external display and a phone, drawn in CSS with no device images or marks, to show a product running inside them. The laptop is one 3D model that can sit open, half shut or open as it scrolls in; the phone can lie on its side in a charging stand. The screen is a positioned slot, so a Notch Island glues to its top edge.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Hero for a desktop app",
    "Phone app screens",
    "Product video frames",
    "Notch and island demos",
    "A standby screen on a bedside phone"
  ],
  examples: [
    {
      title: "Device Frame",
      controls: [],
      registry: [
        "device-frame"
      ],
    },
    {
      title: "Opens as you scroll",
      controls: [],
      registry: [
        "device-frame"
      ],
    },
    {
      title: "External display",
      controls: [],
      registry: [
        "device-frame"
      ],
    },
    {
      title: "Phone",
      controls: [],
      registry: [
        "device-frame"
      ],
    },
    {
      title: "Phone on a charging stand",
      controls: [],
      registry: [
        "device-frame"
      ],
    }
  ],
  registry: [
    "device-frame"
  ],
  props: [
    {
      rows: [
        {
          name: "LaptopFrame children",
          type: "ReactNode",
          description: "The screen content, clipped to the 16:10 screen."
        },
        {
          name: "menuBar",
          type: "{ left?, right? }",
          description: "A 32px bar across the top of the screen, under the overlay."
        },
        {
          name: "overlay",
          type: "ReactNode",
          description: "Drawn on top of the screen, e.g. a NotchIsland."
        },
        {
          name: "bare",
          type: "boolean",
          default: "false",
          description: "Hide the hinge and base, for a crop of the screen."
        },
        {
          name: "reveal",
          type: "\"scroll\"",
          description: "The laptop is the 3D model and its lid opens around the hinge as the frame scrolls into view. Transform only, never takes over the scroll; open and still with reduced motion or ?still=1."
        },
        {
          name: "open",
          type: "number",
          description: "The 3D model with the lid this open, 0 shut (its back on the deck) to 1 upright. Ignored with reveal."
        },
        {
          name: "angle",
          type: "number",
          description: "The lid angle in degrees instead: 0 upright, negative closing toward you, positive leaning back."
        },
        {
          name: "screen",
          type: "\"content\" | \"glass\"",
          default: "\"content\"",
          description: "glass: the screen asleep, dark glass with the notch lit in the accent."
        },
        {
          name: "mark",
          type: "ReactNode",
          description: "A faint mark on the back of the lid, seen while it is shut. Your own mark only."
        },
        {
          name: "onOpen",
          type: "() => void",
          description: "Called once when the lid is fully open, to start what plays on the screen."
        },
        {
          name: "Laptop3D",
          type: "children, overlay, open, angle, screen, mark, badge",
          description: "The one laptop model the frame and LaptopScroll use: a 16:10 lid on a deck of the same width, with speaker grilles, a full keyboard of small backlit caps and a trackpad. 680 by 553px; zoom it to fit."
        },
        {
          name: "LaptopScroll",
          type: "title, children, overlay, mark, badge, onProgress, onOpen",
          description: "A 180vh section whose stage sticks under the header: the laptop opens over the first 40%, holds while onProgress scrubs the screen, then settles. Fitted to the window by width and height."
        },
        {
          name: "DisplayFrame children / overlay",
          type: "ReactNode",
          description: "An external display: thin bezel, 16:9 panel, neck and foot."
        },
        {
          name: "PhoneFrame children / overlay",
          type: "ReactNode",
          description: "The same slots for the phone. Its width is up to 360px."
        },
        {
          name: "orientation",
          type: "\"portrait\" | \"landscape\"",
          default: "\"portrait\"",
          description: "PhoneFrame on its side (19.5:9), up to 720px wide, for a standby clock or a video. Its radius and bezel follow its own width."
        },
        {
          name: "stand",
          type: "boolean",
          default: "false",
          description: "A landscape PhoneFrame leans back in a low charging cradle with a short cable. It has no neck or foot, so it never reads as a monitor."
        },
        {
          name: "className / screenClassName",
          type: "string",
          description: "On the frame and on the screen."
        },
        {
          name: "wantsStill / device-frame-utils",
          type: "function",
          description: "Whether the page asked for a still frame (reduced motion or ?still=1), read it after mount. The utils hold the pure maths: openProgress, stickProgress, laptopPose, fitScale."
        }
      ]
    }
  ],
  handles: [
    "Draws a laptop (bezel, 16:10 screen, hinge and base), an external display and a phone in CSS, with no device images or marks.",
    "Builds every 3D laptop from one model (a lid hinged on a deck with grilles, a keyboard and a trackpad) that can sit open, half shut or asleep with the notch lit.",
    "Lays the phone on its side in a charging cradle for a standby clock or a video.",
    "Opens the laptop lid as it scrolls into view, transform only, from a scroll-driven animation or a passive scroll listener; it never pins the page.",
    "Scales with its width, so the same frame works in a hero, a feature row and a phone layout.",
    "Gives the screen a positioned slot: a Notch Island or any overlay placed at its top sits where the hardware would be.",
    "Adds an optional menu bar 32px tall, the height of a notch's ears.",
    "Reads in light and dark: the body stays dark, the edge gets a hairline on a dark page."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing moves. The frame is still",
      timing: "none"
    },
    {
      state: "Scrolling in (reveal)",
      moves: "The lid swings open around the hinge and the screen scales up",
      timing: "follows the scroll, linear"
    },
    {
      state: "Reduced motion",
      moves: "The lid is open and still; what plays inside is up to your content",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "notch-island",
      title: "Notch Island",
      note: "The live shape at the top of the screen."
    },
    {
      slug: "template-notch-app-landing",
      title: "Notch App Landing",
      note: "A whole page built around the laptop frame."
    }
  ],
  notes: [],
  whenToUse: [
    "A hero for a desktop or phone app: your real screen inside a laptop with a notch or a phone, no device photos.",
    "A feature row that shows one state of the app big, cropped to the top of the screen."
  ],
  whenNotToUse: [
    "A browser window around a screenshot: use [Hero](/docs/hero).",
    "The live shape at the top of the screen on its own: use [Notch Island](/docs/notch-island)."
  ]
};

export default meta;
