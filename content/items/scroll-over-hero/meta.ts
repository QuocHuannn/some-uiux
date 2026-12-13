import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scroll-over-hero",
  title: "Scroll-over hero",
  description: "A title that stays pinned while the page scrolls, as a product window peeks under it, then rises to full size while the title fades, lifts and shrinks. It falls back to a plain stack under reduced motion, on short screens and before JavaScript.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Product launch page",
    "Landing page opening",
    "Feature reveal with a live screen",
    "Video-led hero"
  ],
  examples: [
    {
      title: "Scroll-over Hero",
      controls: ["Scroll inside the preview", "Scroll length"],
      registry: [
        "scroll-over-hero"
      ],
    },
    {
      title: "With a video",
      controls: [
        "Scroll inside the preview"
      ],
      registry: [
        "scroll-over-hero"
      ],
    }
  ],
  registry: [
    "scroll-over-hero"
  ],
  props: [
    {
      rows: [
        {
          name: "eyebrow",
          type: "ReactNode",
          description: "A short line above the title, in the accent colour."
        },
        {
          name: "title",
          type: "ReactNode",
          description: "The heading (an h1). It is the part that fades and lifts."
        },
        {
          name: "description",
          type: "ReactNode",
          description: "The lead under the title."
        },
        {
          name: "actions",
          type: "{ label, href?, onClick? }[]",
          description: "Buttons under the lead; the first is primary. They are measured, so the panel never starts over them."
        },
        {
          name: "media",
          type: "ReactNode",
          description: "What rises over the title: an image, a video (MediaFrame) or live content. It fills the panel, with a soft fade at the bottom edge."
        },
        {
          name: "windowTitle",
          type: "string[]",
          description: "Breadcrumb in the window bar, e.g. [\"Relaybox\", \"Agent team\"]. The three dots always show."
        },
        {
          name: "scrollLength",
          type: "number",
          default: "1",
          description: "Extra scroll while the stage is pinned, in viewport heights. The title finishes at 35% of it and the window at 50%, then it holds."
        },
        {
          name: "className",
          type: "string",
          description: "Added to the section."
        }
      ]
    },
    {
      title: "ScaledScreen",
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "A whole app page, laid out at width x height. It is shown, not used: it takes no pointer input."
        },
        {
          name: "width / height",
          type: "number",
          default: "1280 / 800",
          description: "The size the page is laid out at, then scaled to the width of the box."
        },
        {
          name: "compact",
          type: "ReactNode",
          description: "A phone layout of the same page, shown at 1x in a tall box when the box is narrower than compactBelow."
        },
        {
          name: "compactBelow",
          type: "number",
          default: "640",
          description: "Box width in px under which compact shows instead of the scaled page."
        },
        {
          name: "compactAspect",
          type: "string",
          default: "\"9 / 19\"",
          description: "Aspect ratio of the box in compact mode."
        }
      ]
    }
  ],
  handles: [
    "Pins the title stack while the page scrolls, and reads progress from the section's own window, so it works in a preview frame as well as in the top page.",
    "Fades, lifts and shrinks the title to 92% over the first third of the scroll, while the window rises from a peek under it and grows from 95% to full size by the halfway mark.",
    "Measures the real height of the title, buttons included, so the panel starts below the actions and never covers a button at rest.",
    "Falls back to a plain stack of title then panel when the title nearly fills the viewport, under reduced motion, and before the script has run.",
    "Drives every transform from one CSS variable written once per frame, so scrolling renders no React and moves only transform and opacity.",
    "Fades the bottom edge of the panel with a soft mask, so a tall screen shown inside it never ends on a hard cut."
  ],
  states: [
    {
      state: "At rest",
      moves: "The title shows in full and the window peeks below it, a little smaller than its final size",
      timing: "none"
    },
    {
      state: "Scrolling",
      moves: "The title fades, lifts and shrinks while the window rises and grows, both following the scroll 1:1",
      timing: "0ms, follows the scroll"
    },
    {
      state: "Covered",
      moves: "The window sits at full size under the gone title and holds until the pin releases",
      timing: "none"
    },
    {
      state: "Short screen",
      moves: "The title and panel stack, and the page scrolls normally",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The stacked layout, with nothing pinned or moving",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "hero",
      title: "Media frame",
      note: "Frames a screenshot or a poster video in the panel, with its play button and chrome."
    },
    {
      slug: "ring-reel",
      title: "Ring reel",
      note: "Follows it lower on the page: the hero shows one screen, the ring shows how many there are."
    }
  ],
  notes: [],
  whenToUse: [
    "The opening of a launch or product page where one live screen or a video is the proof.",
    "A reveal that should feel like the page lifting to show the product, not a carousel."
  ],
  whenNotToUse: [
    "A page with no media to show: a plain hero reads faster: use [Hero](/docs/hero).",
    "A long page of many sections: one pinned stage per page is enough.",
    "Product UI: pinned, scroll-driven motion belongs to marketing pages."
  ]
};

export default meta;
