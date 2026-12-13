import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "thinking-state",
  title: "Thinking State",
  description: "What an agent is doing before it answers: live steps as they stream in, the sources it searched and read, tool calls, its reasoning, and a quiet \u201cThought for 12s\u201d once it is done. The matrix variant adds a glowing 12-pattern pixel-matrix thinking pill.",
  section: "Blocks",
  category: "Chat",
  variants: [
    {
      title: "Thinking State",
      description: "Live steps, searched sources, tool calls, reasoning and a quiet \u201cThought for 12s\u201d once done."
    },
    {
      title: "Thinking Indicator Matrix",
      description: "A high-DPR canvas pixel matrix with 12 deterministic patterns and a frame-rate-normalised phosphor trail (0.85 per 60fps frame). Switching patterns mid-flight blends through the live trail, and the animation pauses when inactive, off-screen, hidden or under reduced motion."
    }
  ],
  usedFor: [
    "Show agent thinking",
    "List sources searched",
    "Stream reasoning text",
    "Summarise thinking time",
    "Header above an answer"
  ],
  examples: [
    {
      title: "Thinking State",
      controls: ["Stop Replay"],
      registry: [
        "thinking-state"
      ],
    },
    {
      title: "Thinking Indicator",
      controls: ["Glyph", "Tone", "Timer Shimmer Stop"],
      registry: [
        "thinking-state"
      ],
    },
    {
      title: "Pixel matrix pill",
      controls: ["Pattern", "Tone", "Amber Accent Emerald Sky", "Surface", "Obsidian Adaptive", "Grid", "5x5 6x6", "Label", "Thinking Reasoning Searching docs Checking SQL", "Active"],
      registry: [
        "thinking-indicator-matrix"
      ],
    }
  ],
  registry: [
    "thinking-state",
    "thinking-indicator-matrix"
  ],
  props: [
    {
      rows: [
        {
          name: "steps",
          type: "ThinkingStep[]",
          description: "Your live steps, in order. Append and update them as events stream in. New steps rise in; the last one without a status follows the run."
        },
        {
          name: "status",
          type: "\"thinking\" | \"done\" | \"stopped\" | \"failed\"",
          default: "\"thinking\"",
          description: "The run. Thinking opens the panel with a shimmering label and a live timer; done folds it to “Thought for 12s”."
        },
        {
          name: "startedAt / endedAt",
          type: "number | Date",
          description: "Run timing (ms or Date). Without them, and without elapsed, the component times the run itself."
        },
        {
          name: "elapsed",
          type: "number",
          description: "Seconds spent, if you track it. Wins over startedAt / endedAt."
        },
        {
          name: "reasoning",
          type: "string",
          description: "Streaming reasoning, muted under the steps. Shows the newest lines while live, with Show more / Show less."
        },
        {
          name: "reasoningLines",
          type: "number",
          default: "3",
          description: "Lines shown before Show more."
        },
        {
          name: "label",
          type: "string",
          default: "\"Thinking…\"",
          description: "Header text while running when no step is running."
        },
        {
          name: "endedLabel",
          type: "(status, seconds) => ReactNode",
          default: "“Thought for 12s”",
          description: "Header text once the run ended (also “Stopped after…”, “Failed after…”)."
        },
        {
          name: "open / defaultOpen / onOpenChange",
          type: "boolean / boolean / (open) => void",
          default: "open while thinking",
          description: "Control the panel. The header is a button with aria-expanded."
        },
        {
          name: "collapseOnDone",
          type: "boolean",
          default: "true",
          description: "Fold the panel when the status turns done."
        },
        {
          name: "onDone",
          type: "(seconds) => void",
          description: "Fires once each time the status turns done."
        },
        {
          name: "maxSources",
          type: "number",
          default: "4",
          description: "Source chips per step before “+N” (a BadgeGroup: tooltip lists the rest, click shows all)."
        },
        {
          name: "indicator",
          type: "\"grid\" | \"chain\" | \"ring\" | \"bars\"",
          default: "breathing dot",
          description: "While thinking, swaps the header dot for a moving mark (see Thinking indicator)."
        },
        {
          name: "variant",
          type: "\"panel\" | \"compact\"",
          default: "\"panel\"",
          description: "A quiet framed panel, or frameless and smaller to sit on top of / inside an AiAnswer."
        },
        {
          name: "ThinkingStep.id / title",
          type: "string",
          description: "title is shown, announced (polite, throttled) and used in the header while the step runs."
        },
        {
          name: "kind",
          type: "\"think\" | \"search\" | \"read\" | \"tool\" | \"step\"",
          description: "Picks the rail icon. Tools show their logo via toolIcon(tool)."
        },
        {
          name: "ThinkingStep.status",
          type: "\"running\" | \"done\" | \"failed\"",
          default: "derived",
          description: "Spinner, check or a red mark. Omit it and the last step follows the run."
        },
        {
          name: "detail",
          type: "ReactNode",
          description: "A muted line under the title (a result, a query)."
        },
        {
          name: "sources",
          type: "{ title, url?, favicon?, icon? }[]",
          description: "Chips with favicon (or logo, or initial) and domain: real links, full title in a tooltip."
        },
        {
          name: "ThinkingIndicatorMatrix",
          type: "variant?, label?, active?, tone?, surface?, grid?, size?, shimmer?",
          default: "\"ring\" / \"amber\" / \"obsidian\" / 5 / \"md\"",
          description: "variant picks one of 12 patterns (ring, pulse, scan, sparkle, snake, ripple, rain, breathe, chase, diagonal, heartbeat, typing); tone amber, accent, emerald or sky; surface obsidian keeps a dark hardware pill on light and dark pages, adaptive follows the page; grid 5 or 6 cells; size md 44px or sm 36px; shimmer sweeps a tinted band across the label while active; active false stops the loop and shows a still matrix."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
