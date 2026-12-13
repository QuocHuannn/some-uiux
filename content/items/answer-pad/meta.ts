import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "answer-pad",
  title: "Answer Pad",
  description: "The student's phone view: big tap targets, one answer, locked after it is sent, with waiting, right and wrong states.",
  section: "Blocks",
  category: "Education",
  usedFor: [
    "A student's phone in a live quiz",
    "A classroom response screen",
    "A poll vote"
  ],
  examples: [
    {
      title: "Answer Pad",
      controls: [
        "RevealOffline Next question"
      ],
      registry: [
        "answer-pad"
      ],
    }
  ],
  registry: [
    "answer-pad"
  ],
  props: [
    {
      rows: [
        {
          name: "question",
          type: "QuizQuestion",
          description: "single, multi, truefalse or short."
        },
        {
          name: "onSubmit",
          type: "(value: string[]) => void | Promise<void>",
          description: "Called once. The pad locks at once; a rejection keeps the answer queued and retries when the phone is back online."
        },
        {
          name: "revealed",
          type: "boolean",
          default: "false",
          description: "Show right or wrong and mark the right choices."
        },
        {
          name: "closed",
          type: "boolean",
          default: "false",
          description: "Time is up and no answer was sent."
        },
        {
          name: "secondsLeft",
          type: "number",
          description: "The clock, top right."
        },
        {
          name: "sent",
          type: "string[]",
          description: "An answer already sent: the pad opens locked."
        }
      ]
    }
  ],
  handles: [
    "Gives each choice a tap target at least 96px tall.",
    "Locks the pad on the first answer and shows it at once, then sends it in the background.",
    "Keeps an answer that failed to send, says so, and sends it again when the phone is online.",
    "Handles pick one, pick several (with Lock in), true or false and a typed answer.",
    "Shows right, partly right or wrong when the teacher reveals, with the right choices marked."
  ],
  states: [
    {
      state: "Tap",
      moves: "The tile presses in, then fills",
      timing: "120ms, ease-out"
    },
    {
      state: "Locked",
      moves: "The other tiles dim",
      timing: "120ms, ease-out"
    },
    {
      state: "Reveal",
      moves: "Right tiles go green, a wrong pick goes red",
      timing: "120ms, ease-out"
    },
    {
      state: "Reduced motion",
      moves: "No transitions",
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
      slug: "stream-overlay",
      title: "Stream overlay",
      note: "The audience view."
    }
  ],
  notes: [],
  whenToUse: [
    "A student's phone during a live quiz: tap once, see it lock, wait for the reveal.",
    "A quick class poll where an answer must not be lost on a weak connection."
  ],
  whenNotToUse: [
    "A graded test with many questions on one screen: use the quiz player.",
    "The teacher's or the audience's view: use [Live Results](/docs/live-results)."
  ]
};

export default meta;
