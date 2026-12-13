import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stream-overlay",
  title: "Stream Overlay",
  description: "A live quiz for OBS or any browser source: transparent, safe-area aware, with live answer bars, a countdown ring and a top-5 leaderboard.",
  section: "Blocks",
  category: "Education",
  usedFor: [
    "A live quiz over a stream",
    "A classroom screen",
    "A livestream poll"
  ],
  examples: [
    {
      title: "Stream Overlay",
      controls: [
        "CheckerboardSafe-area guides"
      ],
      registry: [
        "stream-overlay"
      ],
    }
  ],
  registry: [
    "stream-overlay"
  ],
  props: [
    {
      rows: [
        {
          name: "question",
          type: "QuizQuestion",
          description: "The question on screen."
        },
        {
          name: "responses",
          type: "QuizResponse[]",
          description: "Every response so far. The newest of each student counts."
        },
        {
          name: "classSize",
          type: "number",
          description: "Students in the class, for the answered count."
        },
        {
          name: "secondsLeft",
          type: "number",
          description: "Drives the ring with question.timeLimitSec. Leave out for no ring."
        },
        {
          name: "revealed",
          type: "boolean",
          default: "false",
          description: "Mark the right answer and show the explanation."
        },
        {
          name: "leaderboard",
          type: "LeaderRow[]",
          description: "Ranked rows with move. The top five show. Build it with leaderboard()."
        },
        {
          name: "safe",
          type: "action | title",
          default: "action",
          description: "5% or 10% inside the frame."
        },
        {
          name: "size",
          type: "sm | md | lg",
          default: "md",
          description: "Type and panel size, all in container units: at 1920x1080 the question is 37, 43 or 52px, a choice 26, 30 or 36px, a leaderboard name 24, 28 or 33px. It scales with the frame, so 1280x720 is two thirds of that."
        },
        {
          name: "scrim",
          type: "number",
          default: "0.62",
          description: "How dark the glass is, 0 to 1."
        },
        {
          name: "accent",
          type: "string",
          default: "#60a5fa",
          description: "Bar and ring tint."
        },
        {
          name: "guides",
          type: "boolean",
          default: "false",
          description: "Draw the frame edge and the safe area."
        }
      ]
    }
  ],
  handles: [
    "Draws on a transparent background, so a browser source in OBS puts it over any video.",
    "Sizes everything in container units, so the same layout holds at 1920x1080 and 1280x720.",
    "Keeps its content inside the action-safe area (5%) or the title-safe area (10%).",
    "Puts the text on dark glass with a scrim you set, so it reads over bright footage.",
    "Counts down on a ring, grows the answer bars as responses arrive, and marks the right answer on reveal.",
    "Shows the top five with the places each student gained or lost; rows slide to their new place."
  ],
  states: [
    {
      state: "Answer arrives",
      moves: "The choice's bar grows and its count ticks",
      timing: "280ms, ease-in-out"
    },
    {
      state: "Clock ticks",
      moves: "The ring shortens by one second of arc",
      timing: "1000ms, linear"
    },
    {
      state: "Reveal",
      moves: "The right row gets a check; the others fade",
      timing: "180ms, ease-out"
    },
    {
      state: "Ranks change",
      moves: "Rows slide to their new place, the move mark fades in",
      timing: "280ms, ease-in-out"
    },
    {
      state: "Reduced motion",
      moves: "Everything jumps to its value",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "live-results",
      title: "Live results",
      note: "The teacher's view of the same question."
    },
    {
      slug: "answer-pad",
      title: "Answer pad",
      note: "What each student sees."
    }
  ],
  notes: [],
  whenToUse: [
    "A live quiz over a stream or a projector, added to OBS as a browser source.",
    "Any video call or broadcast that needs a transparent, safe-area aware overlay."
  ],
  whenNotToUse: [
    "A full page: the overlay has no background of its own.",
    "The teacher's controls: use [Live Results](/docs/live-results)."
  ]
};

export default meta;
