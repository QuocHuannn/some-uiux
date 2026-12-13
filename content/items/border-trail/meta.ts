import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "border-trail",
  title: "Border Trail",
  description: "A short trail of light that runs round an element's border at a steady speed while work is in progress: a prompt box while an answer streams, a card while it syncs. It turns the corners with the border, fades in and out with `active`, pauses offscreen, and becomes a still tinted ring with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Streaming answer",
    "Syncing card",
    "Indexing a source",
    "Agent at work"
  ],
  examples: [
    {
      title: "Border Trail",
      controls: [
        "Speed",
        "Slow Default Fast",
        "Width",
        "1px 2px 3px",
        "Running"
      ],
      registry: [
        "border-trail"
      ],
    },
    {
      title: "Composer",
      controls: [],
      registry: [
        "border-trail"
      ],
    }
  ],
  registry: [
    "border-trail"
  ],
  props: [
    {
      rows: [
        {
          name: "active",
          type: "boolean",
          default: "true",
          description: "Show the trail. Turning it off fades it out, so tie it to \"working\"."
        },
        {
          name: "size",
          type: "number",
          default: "96",
          description: "Length of the trail along the border, in px."
        },
        {
          name: "speed / duration",
          type: "number / number",
          default: "160 / -",
          description: "Steady speed in px per second, or seconds per lap (wins)."
        },
        {
          name: "width",
          type: "1 | 2 | 3",
          default: "1",
          description: "Ring width in px."
        },
        {
          name: "color",
          type: "string",
          default: "accent",
          description: "Trail colour. Default our accent (override with --su-trail)."
        },
        {
          name: "still",
          type: "number",
          default: "0.55",
          description: "Opacity of the still ring shown with reduced motion, 0 to 1."
        },
        {
          name: "hostBorder",
          type: "number",
          default: "1",
          description: "The host's border width, which the ring sits on. Use 0 inside an overflow-hidden host."
        },
        {
          name: "paused",
          type: "boolean",
          description: "Hold the trail where it is."
        },
        {
          name: "Motion",
          type: "-",
          description: "A CSS motion path (offset-path) drawn from the measured border and redrawn on resize, masked to the ring. Pauses offscreen and in hidden tabs. Reduced motion: no trail, a still tinted ring."
        }
      ]
    }
  ],
  handles: [
    "Runs a short trail of light round its host's border at a steady speed, turning the corners with the border radius.",
    "Fades in and out with `active`, so it can mark work in progress such as a streaming answer or a sync.",
    "Sets the trail's length with `size`, its pace with `speed` or `duration`, its thickness with `width` and its colour with `color`.",
    "Redraws its path when the host resizes and sits on the host's border, so the content is untouched.",
    "Pauses offscreen, in hidden tabs and with `paused`.",
    "Shows a still ring tinted with the colour, at `still` opacity, with reduced motion."
  ],
  states: [
    {
      state: "First render",
      moves: "The trail starts its lap once the border is measured",
      timing: "none"
    },
    {
      state: "Lap",
      moves: "The trail runs round the border at a steady speed",
      timing: "linear, perimeter ÷ speed"
    },
    {
      state: "active turns off",
      moves: "The trail fades out and stops",
      timing: "280ms, ease out"
    },
    {
      state: "active turns on",
      moves: "The trail fades in and carries on",
      timing: "280ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "No trail; a still ring in the trail colour",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "shine-border",
      title: "Shine border",
      note: "Pairs with it: Shine Border points at the one thing to choose; Border Trail says something is working."
    },
    {
      slug: "chat-composer",
      title: "Chat composer",
      note: "Pairs with it: run the trail round the composer while an answer streams."
    },
    {
      slug: "agent-loader",
      title: "Agent loader",
      note: "Pairs with it: a loader inside, a trail round the edge."
    }
  ],
  notes: [],
  whenToUse: [
    "A field or card while something is happening to it: an answer streaming into a composer, a source being indexed, a card syncing.",
    "One active item in a list of otherwise still ones."
  ],
  whenNotToUse: [
    "Pointing at the option to choose: use [Shine Border](/docs/shine-border).",
    "Progress people need to read: show a percentage or a [Progress](/docs/progress) bar as well, since the trail is decorative."
  ]
};

export default meta;
