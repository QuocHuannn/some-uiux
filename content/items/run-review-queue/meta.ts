import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "run-review-queue",
  title: "Run Review Queue",
  description: "A queue where a person grades agent runs: the transcript and its tool calls, good or bad in one key, error labels and the answer the agent should have given. Graded runs export as eval cases, so every bad answer becomes a test.",
  section: "Blocks",
  category: "Review",
  usedFor: [
    "Grading agent runs",
    "Building an eval set",
    "Labelling failures",
    "Prompt change review",
    "Support QA"
  ],
  examples: [
    {
      title: "Run Review Queue",
      controls: [
        "Session under way Fail the next export",
        "Reset"
      ],
      registry: [
        "run-review-queue"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "run-review-queue"
      ],
    },
    {
      title: "Your own labels",
      controls: [],
      registry: [
        "run-review-queue"
      ],
    }
  ],
  registry: [
    "run-review-queue"
  ],
  props: [
    {
      rows: [
        {
          name: "runs",
          type: "ReviewRun[]",
          description: "The runs in queue order. A run has id, title, agent, createdAt and turns (role, text, tools as spans), and optionally model, durationMs and costUsd."
        },
        {
          name: "reviews / defaultReviews",
          type: "Record<string, RunReview>",
          description: "Reviews by run id: grade (up or down), labels and ideal. Pass reviews to control them, or defaultReviews to let the block keep them."
        },
        {
          name: "onReviewChange",
          type: "(runId, review) => void",
          description: "Every change: a grade, a label, the ideal answer. Save it on your side."
        },
        {
          name: "labels",
          type: "ReviewLabel[]",
          default: "Wrong answer, Wrong tool, Missed a step, Made something up, Unsafe, Tone",
          description: "The error labels for a bad run: id, label and an optional description."
        },
        {
          name: "onExport",
          type: "(cases) => Promise | void",
          description: "Adds Export to the header. The cases have Eval Suite's shape (id, title, input, expected, assertion judge, tags). A bad run without an ideal answer is left out. A rejection shows its message."
        },
        {
          name: "title",
          type: "string",
          default: "\"Review queue\"",
          description: "The heading of the block."
        },
        {
          name: "now",
          type: "number",
          description: "Fixes the clock, for tests and screenshots."
        },
        {
          name: "empty",
          type: "ReactNode",
          description: "Replaces the nothing-to-review state."
        },
        {
          name: "toEvalCases / reviewProgress",
          type: "(runs, reviews, labels?) / (ids, reviews)",
          description: "The same export and count on your side, for a server job or a summary."
        }
      ]
    }
  ],
  handles: [
    "Shows one run at a time as the person saw it: the question, the agent's answer and every tool call, with the failed ones open.",
    "Takes a grade in one key: 1 for good moves straight on to the next ungraded run, 2 for bad stays so the person can say what went wrong.",
    "Keeps the review bar in one place with nothing that appears or jumps: error labels and the ideal answer are always there, and using either grades the run bad.",
    "Never loses typed work: pressing a grade twice changes nothing, and moving to another run saves the ideal answer that was being written.",
    "Counts the session (graded, good, bad) and says how many bad runs still need an ideal answer before they can be exported.",
    "Exports the graded runs as eval cases in the Eval Suite's shape: a good run's answer, or a bad run's ideal answer, is what a pass looks like."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The first run opens as it is",
      timing: "none"
    },
    {
      state: "Grade good",
      moves: "The mark appears in the row and the next ungraded run opens",
      timing: "none, colour 120ms"
    },
    {
      state: "Grade bad",
      moves: "The mark appears and the run stays open",
      timing: "none, colour 120ms"
    },
    {
      state: "Progress",
      moves: "The bar fills to the new count",
      timing: "280ms, ease in out"
    },
    {
      state: "Edit the ideal answer",
      moves: "The text turns into a field with Save and Cancel",
      timing: "none"
    },
    {
      state: "Export fails",
      moves: "A line under the header says why; the reviews stay",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Colours and the bar change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "eval-suite",
      title: "Eval Suite",
      note: "Runs the exported cases against every model and prompt version."
    },
    {
      slug: "tool-call-card",
      title: "Tool Call Card",
      note: "Draws the tool calls in each turn."
    },
    {
      slug: "tag",
      title: "Tag",
      note: "GroupThe error labels."
    },
    {
      slug: "agent-inbox",
      title: "Agent Inbox",
      note: "For what waits on a person to decide; this queue is for judging what already ran."
    }
  ],
  notes: [],
  whenToUse: [
    "A person grades agent runs one by one from the keyboard: good or bad, what went wrong, and the answer it should have given.",
    "Turning reviewed runs into eval cases, so every bad answer becomes a regression test."
  ],
  whenNotToUse: [
    "Scoring many cases automatically against expected answers: use [Eval Suite](/docs/eval-suite).",
    "Requests an agent is waiting on a person to approve or answer: use [Agent Inbox](/docs/agent-inbox).",
    "Following one run step by step as it happens: use [Run Trace](/docs/run-trace)."
  ]
};

export default meta;
