import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scroll-progress",
  title: "Scroll Progress",
  description: "A thin bar that fills as you scroll the page or a scroll area, for reading progress on articles, docs and long forms. It can sit at the top or bottom, show a faint track, ease with a short spring and report progress so you can show a percentage. Nothing runs while the page is still.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Article reading progress",
    "Docs pages",
    "Long forms",
    "Changelogs"
  ],
  examples: [
    {
      title: "Scroll Progress",
      controls: [
        "Smooth",
        "Track"
      ],
      registry: [
        "scroll-progress"
      ],
    },
    {
      title: "Page scroll",
      controls: [],
      registry: [
        "scroll-progress"
      ],
    }
  ],
  registry: [
    "scroll-progress"
  ],
  props: [
    {
      rows: [
        {
          name: "container",
          type: "RefObject<HTMLElement | null>",
          description: "The scroll container to follow. Leave it out to follow the page."
        },
        {
          name: "position",
          type: "\"top\" | \"bottom\"",
          default: "\"top\"",
          description: "The edge the bar sits on."
        },
        {
          name: "smooth",
          type: "boolean",
          default: "false",
          description: "Ease toward the scroll position with a short spring instead of following exactly."
        },
        {
          name: "track",
          type: "boolean",
          default: "false",
          description: "A faint track under the bar."
        },
        {
          name: "onChange",
          type: "(progress: number) => void",
          description: "Called with the progress 0 to 1 when it changes, rounded to 0.1%."
        },
        {
          name: "label",
          type: "string",
          description: "Expose the bar as a progressbar with this name. Default: decorative and hidden from screen readers."
        },
        {
          name: "className / barClassName",
          type: "string / string",
          description: "The root (height, z-index, placement; default 2px) and the bar (colour; default the accent)."
        },
        {
          name: "Placement",
          type: "-",
          description: "The page bar is fixed to the viewport. Inside a container it is sticky at the container's edge and takes no height. Put it last in the container for position bottom."
        }
      ]
    }
  ],
  handles: [
    "Fills a thin bar from the start edge as the page or a `container` scrolls, and empties it when scrolling back.",
    "Sits at the `top` or `bottom` edge, fixed to the viewport for the page or sticky inside a container without taking any height.",
    "Shows a faint `track`, eases toward the position with `smooth`, and follows exactly with reduced motion.",
    "Reports the progress through `onChange`, so a label such as \"42% read\" can follow it.",
    "Re-reads the position when the window resizes or the content grows.",
    "Stays hidden from screen readers unless given a `label`, which makes it a progressbar."
  ],
  states: [
    {
      state: "First render",
      moves: "The bar paints at the current position",
      timing: "none"
    },
    {
      state: "Scroll",
      moves: "The bar's length follows the scroll position",
      timing: "none, or a short spring with smooth"
    },
    {
      state: "Reduced motion",
      moves: "The bar follows exactly, without the spring",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "scroll-spy",
      title: "Scroll spy",
      note: "Pairs with it: show how far along the reader is and which section they are in."
    },
    {
      slug: "progress",
      title: "Progress",
      note: "Pairs with it: Progress shows a task; Scroll Progress shows a reading position."
    }
  ],
  notes: [],
  whenToUse: [
    "Long articles, guides and docs pages, where readers like to know how much is left.",
    "A long scrolling form or a terms page inside a dialog."
  ],
  whenNotToUse: [
    "Short pages that barely scroll: the bar jumps from empty to full.",
    "Task progress such as an upload: use [Progress](/docs/progress)."
  ]
};

export default meta;
