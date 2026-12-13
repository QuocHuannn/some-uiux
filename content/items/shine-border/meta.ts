import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "shine-border",
  title: "Shine Border",
  description: "A sheen that travels around an element's border, to point at the one thing on a screen you most want chosen. CSS only, painted on the border ring, so the content is untouched.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Selected plan card",
    "Agent working on a card",
    "Focus on a prompt box",
    "Featured item"
  ],
  examples: [
    {
      title: "Shine Border",
      controls: [],
      registry: [
        "shine-border"
      ],
    },
    {
      title: "Recommended model",
      controls: [
        "Replay"
      ],
      registry: [
        "shine-border"
      ],
    },
    {
      title: "Upgrade card",
      controls: [
        "Mode",
        "On hover Continuous Once",
        "Width",
        "1px 2px 3px",
        "Colours",
        "Accent Agent colours"
      ],
      registry: [
        "shine-border"
      ],
    }
  ],
  registry: [
    "shine-border"
  ],
  props: [
    {
      rows: [
        {
          name: "mode",
          type: "\"continuous\" | \"hover\" | \"once\"",
          default: "\"hover\"",
          description: "Loop; run while the host is hovered or holds focus; or one lap on mount, then fade to rest."
        },
        {
          name: "width",
          type: "1 | 2 | 3",
          default: "1",
          description: "Ring width in px."
        },
        {
          name: "duration",
          type: "number",
          default: "6 / 1.6",
          description: "Seconds per lap (1.6 for once)."
        },
        {
          name: "colors",
          type: "string[]",
          default: "SHINE_ACCENT",
          description: "1 to 3 CSS colours. SHINE_ACCENT is our indigo (override with --su-shine); SHINE_AGENTS uses three agent colours."
        },
        {
          name: "arc / intensity",
          type: "number / number",
          default: "100 / 1",
          description: "Length of the sheen in degrees, and its strength from 0 to 1."
        },
        {
          name: "rest",
          type: "number",
          default: "0",
          description: "Opacity kept at rest in hover mode and after a once lap. 0 leaves only the host's own border."
        },
        {
          name: "hostBorder",
          type: "number",
          default: "1",
          description: "The host's border width, which the ring sits on. Use 0 when the host has overflow hidden, so the ring is drawn just inside."
        },
        {
          name: "replayKey / paused",
          type: "string | number / boolean",
          description: "Change replayKey to run a once lap again; paused holds the sheen still."
        }
      ]
    }
  ],
  handles: [
    "Sends a band of light around the edge of its host in one of three modes: hover, continuous or once.",
    "Runs in `hover` mode only while the host is hovered or focused, and in `once` mode makes one lap on mount and then fades.",
    "Sets the ring thickness with `width` of 1, 2 or 3px and the lap time with `duration` in seconds.",
    "Colours the band with `colors`, either SHINE_ACCENT, SHINE_AGENTS or one to three of your own, with `arc` for its length and `intensity` for its strength.",
    "Keeps a faint ring at rest with `rest`, replays a once lap when `replayKey` changes, and stops with `paused`.",
    "Pauses while it is off screen, and falls back to a still ring where the browser cannot animate a registered custom property."
  ],
  states: [
    {
      state: "First render",
      moves: "Hover and continuous paint the ring; once starts its lap",
      timing: "none"
    },
    {
      state: "Hover or focus on the host",
      moves: "The ring fades in to full strength",
      timing: "180ms, ease out"
    },
    {
      state: "Lap",
      moves: "The band travels around the border",
      timing: "none"
    },
    {
      state: "Pointer leaves",
      moves: "The ring fades back to its rest opacity",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "A still ring replaces the moving band",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "card",
      title: "Card",
      note: "Pairs with it: place the ring inside a relative card so it follows the card edge."
    },
    {
      slug: "parallax-card",
      title: "Parallax card",
      note: "Pairs with it: a lap around a card that also leans with the pointer."
    }
  ],
  notes: [],
  whenToUse: [
    "The one option you most want chosen: the featured plan, the recommended model, an upgrade card.",
    "A brief nod after something changes, with mode once: a lap, then it settles."
  ],
  whenNotToUse: [
    "Every card on a page: keep it to one emphasis per view.",
    "Showing a state such as running or failed: use [Status Dot](/docs/status-dot).",
    "Focus rings: keyboard focus needs a steady, high-contrast outline."
  ]
};

export default meta;
