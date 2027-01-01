import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "floating-dock",
  title: "Floating Dock",
  description: "A floating panel pinned to a corner of the screen, with a margin and the safe area kept clear. It holds anything. The media dock adds drag, snap to the nearest corner, minimise and arrow-key moves, and a video card for picture in picture.",
  section: "Components",
  category: "Overlays",
  variants: [
    {
      title: "Floating Dock",
      description: "A floating panel pinned to one of the four corners of the screen or of a parent, with a margin and the device safe area kept clear. It holds anything: a player, a call, a chat. The corner is a prop; dragging and snapping are in the media dock."
    },
    {
      title: "Media Dock",
      description: "A floating dock you can drag: it travels to the nearest of four corners on release, minimises to a pill and back, moves between corners with the arrow keys and stays inside the screen. It holds anything, such as a now-playing player, a call or a video card. Builds on floating-dock."
    },
    {
      title: "PiP Video Card",
      description: "A small video card for a floating dock: a poster, play and pause, a seek bar with the time, mute, close, expand and, where the browser has it, a button for the native picture-in-picture window. Without a source it plays a generated colour-scene clip, so a demo needs no video file."
    }
  ],
  usedFor: [
    "Mini player",
    "Call overlay",
    "Picture in picture",
    "Chat bubble",
    "Floating help"
  ],
  examples: [
    {
      title: "Floating Dock",
      controls: [
        "Corner",
        "Top-left Top-right Bottom-left Bottom-right"
      ],
      registry: [
        "floating-dock"
      ],
    },
    {
      title: "Draggable media dock",
      controls: [
        "$ npx shadcn@latest add media-dock",
        "Checking registry.",
        "Installing dependencies.",
        "Created 4 files:",
        "components/ui/some-uiux/...",
      ],
      registry: [
        "media-dock"
      ],
    },
    {
      title: "Picture-in-picture video",
      controls: [
        "$ npx shadcn@latest add pip-video-card",
        "Checking registry.",
        "Installing dependencies.",
        "Created 4 files:",
        "components/ui/some-uiux/...",
      ],
      registry: [
        "pip-video-card"
      ],
    }
  ],
  registry: [
    "floating-dock",
    "media-dock",
    "pip-video-card"
  ],
  props: [
    {
      rows: [
        {
          name: "corner",
          type: "\"top-left\" | \"top-right\" | \"bottom-left\" | \"bottom-right\"",
          default: "\"bottom-right\"",
          description: "Which corner the dock sits in. On the media dock it is controlled; use defaultCorner to leave it to the dock."
        },
        {
          name: "margin",
          type: "number",
          default: "16",
          description: "Space to the edge in px, on top of the device safe area. The media dock also keeps a drag this far inside the edges."
        },
        {
          name: "position",
          type: "\"fixed\" | \"absolute\"",
          default: "\"fixed\"",
          description: "Fixed pins it to the viewport; absolute pins it inside the nearest positioned parent, for a frame or an app shell."
        },
        {
          name: "label",
          type: "string",
          default: "\"Floating panel\"",
          description: "The accessible name of the panel. The media dock defaults to \"Media player\"."
        },
        {
          name: "defaultCorner / onCornerChange (media dock)",
          type: "DockCorner / (corner) => void",
          default: "\"bottom-right\"",
          description: "Starts in a corner and reports each change, from a drag or from the keys. Save it to bring the dock back where the person left it."
        },
        {
          name: "minimized / defaultMinimized / onMinimizedChange (media dock)",
          type: "boolean / boolean / (min) => void",
          default: "false",
          description: "Folds the body away and leaves the header as a pill. The children stay mounted."
        },
        {
          name: "draggable (media dock)",
          type: "boolean",
          default: "true",
          description: "false removes the grip and the drag, leaving a dock that only minimises."
        },
        {
          name: "title / pill (media dock)",
          type: "ReactNode / ReactNode",
          description: "The header content. While minimised the header shows pill instead, for a tiny cover, the track name and a play button; without a pill it keeps the title."
        },
        {
          name: "src / poster / duration (video card)",
          type: "string / string | ReactNode / number",
          default: "- / gradient / 90",
          description: "A video URL and its poster. Without a src it plays a generated colour-scene clip of `duration` seconds, so a demo needs no file."
        },
        {
          name: "nativePip / onClose / onExpand (video card)",
          type: "boolean / () => void / () => void",
          default: "false",
          description: "nativePip adds the browser's picture-in-picture button (needs a src and browser support); onClose and onExpand add their buttons."
        }
      ]
    }
  ],
  handles: [
    "Pins a panel to one of four corners of the screen or of a parent, with a margin and the device safe area kept clear.",
    "Holds anything: it never looks at its children, so a player, a call or a video card all fit.",
    "Stays in its corner when the window resizes, because it is anchored with CSS and not with measured pixels.",
    "Media dock: drags by its grip or title, travels to the nearest corner on release (a quick flick throws it a little further) and stays inside the screen while dragging.",
    "Media dock: moves between corners with the arrow keys on the grip and says where it went, so it has no pointer-only action.",
    "Media dock: minimises to a pill and back with its content still mounted, so a video keeps playing and a call keeps its state."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The dock paints in its corner",
      timing: "none"
    },
    {
      state: "Corner changes",
      moves: "It is in the new corner at once",
      timing: "none"
    },
    {
      state: "Release after a drag (media dock)",
      moves: "It travels from where it was let go to the nearest corner",
      timing: "420ms, ease out"
    },
    {
      state: "Arrow key on the grip (media dock)",
      moves: "It travels to the next corner along the row or column",
      timing: "420ms, ease out"
    },
    {
      state: "Minimise or restore (media dock)",
      moves: "The body folds shut or open; the header stays as a pill",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The dock jumps to its corner and the body folds at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "activity-stack",
      title: "Activity Stack",
      note: "A stack of agent capsules is a good dock child."
    },
    {
      slug: "live-activity",
      title: "Live Activity",
      note: "The glanceable capsule, when a dock is more than you need."
    },
    {
      slug: "sheet",
      title: "Sheet",
      note: "A panel that opens from an edge and covers the page, not one that floats over it."
    }
  ],
  notes: [],
  whenToUse: [
    "A mini player, a call or a video that stays on screen while people use the rest of the app.",
    "A small panel pinned to a corner: a chat bubble, a help button, a status card."
  ],
  whenNotToUse: [
    "A panel that opens from an edge and covers the page: use [Sheet](/docs/sheet).",
    "Capsules for running agents, which stack on their own: use [Activity Stack](/docs/activity-stack).",
    "A tip tied to one control: use [Popover](/docs/popover)."
  ]
};

export default meta;
