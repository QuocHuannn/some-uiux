import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "live-activity",
  title: "Live Activity",
  description: "A glanceable capsule for work that runs elsewhere: a pill with an icon or avatar, a title and one value that opens into a card with details and actions as one size change. Three basics come with it: status with elapsed time, stages with a sliding marker, and a countdown with draining ticks.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Agent run status",
    "Background job",
    "Countdown to a handoff",
    "Approval waiting",
    "Glanceable status"
  ],
  examples: [
    {
      title: "Live Activity",
      controls: [
        "State",
        "Busy Blocked Finished Failed Idle",
        "Open"
      ],
      registry: [
        "live-activity"
      ],
    },
    {
      title: "Status and time",
      controls: [],
      registry: [
        "live-activity"
      ],
    },
    {
      title: "Stages",
      controls: [
        "Stage",
        "0 1 2 3"
      ],
      registry: [
        "live-activity"
      ],
    },
    {
      title: "Countdown",
      controls: [
        "Restart (30s)"
      ],
      registry: [
        "live-activity"
      ],
    }
  ],
  registry: [
    "live-activity"
  ],
  props: [
    {
      rows: [
        {
          name: "title / subtitle / trailing",
          type: "ReactNode",
          description: "The row: a title, a short line under it, and the one value on the right."
        },
        {
          name: "leading",
          type: "ReactNode",
          description: "An icon or an avatar, in a 32px circle."
        },
        {
          name: "tone",
          type: "\"auto\" | \"inverse\" | \"surface\"",
          default: "\"auto\"",
          description: "inverse is the opposite of the page (dark in light mode, light in dark mode), surface is the page's own card lifted with a hairline and a shadow, auto is inverse for the compact pill and surface for the card."
        },
        {
          name: "state",
          type: "\"idle\" | \"busy\" | \"blocked\" | \"failed\" | \"finished\"",
          description: "Draws the dot at the right edge. busy and blocked pulse. Omit it for no dot."
        },
        {
          name: "expanded / defaultExpanded / onExpandedChange",
          type: "boolean",
          default: "false",
          description: "The card is open. The row is a button with aria-expanded when there is a body or actions."
        },
        {
          name: "children / actions",
          type: "ReactNode",
          description: "The card's body and the buttons under it. With neither, the capsule is a plain pill."
        },
        {
          name: "ActivityStatus",
          type: "state, startedAt, endedAt?, now?, detail?",
          description: "The state in words and a clock that ticks each second and stops at endedAt."
        },
        {
          name: "ActivityProgress",
          type: "stages, current, finished?",
          description: "Stage icons with a marker that slides to the current one. current is an index or a stage id."
        },
        {
          name: "ActivityCountdown",
          type: "endsAt, totalMs, onDone?, now?",
          description: "Time left as a clock and a bar of ticks that drains. onDone fires once at zero."
        },
        {
          name: "ActivityTicks",
          type: "value (0 to 1), color?, track?",
          description: "The tick bar on its own, for your own capsule."
        }
      ]
    }
  ],
  handles: [
    "Holds a leading icon or avatar, a title, one trailing value and a status dot in a capsule that is one row tall.",
    "Opens into a card with a body and actions as a single size change: the row stays put and the body folds open under it.",
    "Keeps the dot, the colours and the text in your tokens, so it reads the same in light and dark.",
    "Shows how long something has been running, ticking each second and stopping at its end time.",
    "Moves a marker between named stages, and swaps the stage word in place instead of replacing the row.",
    "Counts down to a time with a bar of thin ticks that drains, and tells you once when it reaches zero."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The capsule paints as it is, open or shut",
      timing: "none"
    },
    {
      state: "Open or close",
      moves: "The body folds open under the row and fades in; closing is faster",
      timing: "180ms, ease out (120ms to close)"
    },
    {
      state: "Hover the row",
      moves: "Background tint",
      timing: "120ms, ease out"
    },
    {
      state: "Stage change",
      moves: "The marker slides to the new stage, the word swaps",
      timing: "280ms, ease in and out"
    },
    {
      state: "Ticks drain",
      moves: "The filled ticks slide back; they never stretch",
      timing: "280ms, ease in and out"
    },
    {
      state: "Each second",
      moves: "The clock text changes, nothing moves",
      timing: "none"
    },
    {
      state: "Running dot",
      moves: "The status dot pulses while the work runs",
      timing: "loop, only while running"
    },
    {
      state: "Reduced motion",
      moves: "Every change lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "status-dot",
      title: "Status dot",
      note: "Draws the state at the right edge."
    },
    {
      slug: "animated-number",
      title: "Animated number",
      note: "For counts that change in your own trailing value."
    },
    {
      slug: "avatar",
      title: "Avatar",
      note: "Goes in the leading slot for an agent."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
