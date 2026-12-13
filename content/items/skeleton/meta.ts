import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "skeleton",
  title: "Skeleton",
  description: "A placeholder with the shape of the content that is loading. Every skeleton on the page shares one light sweep, like a single light passing over the layout. Presets for text, a profile card, a list and a media grid, and a gate that fades into the real content without moving anything.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Loading a run list",
    "Profile cards",
    "Media grids",
    "Chat history"
  ],
  examples: [
    {
      title: "Skeleton",
      controls: [],
      registry: [
        "skeleton"
      ],
    },
    {
      title: "One light, every block",
      controls: [],
      registry: [
        "skeleton"
      ],
    },
    {
      title: "Loaded crossfade",
      controls: [
        "Loaded",
        "Reload"
      ],
      registry: [
        "skeleton"
      ],
    },
    {
      title: "With Shimmer Text",
      controls: [
        "Loaded",
        "Reload"
      ],
      registry: [
        "skeleton"
      ],
    }
  ],
  registry: [
    "skeleton"
  ],
  props: [
    {
      rows: [
        {
          name: "Skeleton: className / style",
          type: "-",
          description: "Size and shape, e.g. h-4 w-32 or size-10 rounded-full. Backwards compatible: nothing else is required."
        },
        {
          name: "SkeletonText: lines",
          type: "number",
          default: "3",
          description: "Lines of text; the last one is shorter."
        },
        {
          name: "SkeletonProfile: lines",
          type: "number",
          default: "3",
          description: "Avatar, name and handle, then bio lines."
        },
        {
          name: "SkeletonList: rows",
          type: "number",
          default: "4",
          description: "Rows with a leading tile, two lines and a trailing pill."
        },
        {
          name: "SkeletonMediaGrid: items, columns",
          type: "number, 2 | 3 | 4",
          default: "6, 3",
          description: "16:9 thumbnails with a caption each."
        },
        {
          name: "label (every preset)",
          type: "string",
          default: "\"Loading\"",
          description: "The accessible name of the loading region (role=status)."
        },
        {
          name: "SkeletonGate: loading, skeleton",
          type: "boolean, ReactNode",
          description: "Stacks the skeleton and the content in one cell. When loading turns false the skeleton fades out as the content fades in (220 ms), then leaves the layout."
        },
        {
          name: "SkeletonGate: children",
          type: "ReactNode",
          description: "The content. Render it while loading too, with empty or placeholder data, so the cell is already its final size. It is inert and hidden from assistive tech until loaded."
        },
        {
          name: "Motion",
          type: "-",
          description: "One sweep for the whole page: a light band painted fixed to the viewport, so every skeleton shows the part passing behind it, started on the shared document clock so blocks mounted later stay in step. One background-position change per block per frame, no JavaScript per frame. Reduced motion: still blocks and an instant swap. iOS Safari ignores fixed backgrounds: each block sweeps on its own there."
        }
      ]
    }
  ],
  handles: [
    "Draws a placeholder block you size with classes, such as `h-4 w-32`.",
    "Shares one light sweep across every skeleton on the page, so blocks mounted at different moments still sweep in step.",
    "Ships four presets: SkeletonText with a shorter last line, SkeletonProfile, SkeletonList with `rows`, and SkeletonMediaGrid with `columns`.",
    "Names each preset as a loading region through `label`, which defaults to \"Loading\".",
    "Swaps skeleton and content with SkeletonGate, which stacks both in one grid cell so nothing moves when `loading` turns false.",
    "Hides the content from assistive tech and from focus while `loading` is true."
  ],
  states: [
    {
      state: "First render",
      moves: "The sweep starts on the shared page clock",
      timing: "none"
    },
    {
      state: "Loading",
      moves: "One light band crosses every skeleton in a loop",
      timing: "none"
    },
    {
      state: "Gate loading ends",
      moves: "The skeleton fades out as the content fades in",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The block stays still with no band",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "avatar",
      title: "Avatar",
      note: "Pairs with it: SkeletonProfile stands in for an avatar and its text."
    },
    {
      slug: "data-table",
      title: "Data table",
      note: "Installed with it. The table uses skeleton rows while `loading` is true."
    },
    {
      slug: "spinner",
      title: "Spinner",
      note: "Pairs with it: use the spinner for a short wait with no layout to mirror."
    }
  ],
  notes: [],
  whenToUse: [
    "Placeholders that keep the layout while content loads: a block per thing, or a preset shaped like a profile, a list or a media grid.",
    "Swapping a skeleton for the real content without a jump: SkeletonGate crossfades in place."
  ],
  whenNotToUse: [
    "Empty results: use [Empty States](/docs/empty-states).",
    "A short wait after an action: use [Spinner](/docs/spinner)."
  ]
};

export default meta;
