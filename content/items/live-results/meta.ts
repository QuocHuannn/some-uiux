import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "live-results",
  title: "Live Results",
  description: "The teacher's view of a live question: answers against the class size, a bar per choice, who has not answered, and Reveal and Next.",
  section: "Blocks",
  category: "Education",
  usedFor: [
    "A teacher view beside a live question",
    "A host panel for a stream",
    "A poll results screen"
  ],
  examples: [
    {
      title: "Live Results",
      controls: [],
      registry: [
        "live-results"
      ],
    }
  ],
  registry: [
    "live-results"
  ],
  props: [
    {
      rows: [
        {
          name: "question",
          type: "QuizQuestion",
          description: "The question being asked."
        },
        {
          name: "responses",
          type: "QuizResponse[]",
          description: "Every response so far."
        },
        {
          name: "students",
          type: "Student[]",
          description: "The class: its length is the class size and it names who is missing."
        },
        {
          name: "revealed / onReveal / onNext",
          type: "boolean / () => void",
          description: "The Reveal and Next controls."
        },
        {
          name: "position",
          type: "{ index, total }",
          description: "Shows \"Question 2 of 5\" and turns Next into Finish on the last."
        },
        {
          name: "secondsLeft / showNames",
          type: "number",
          default: "- / 8",
          description: "The clock text, and how many missing names to list."
        }
      ]
    }
  ],
  handles: [
    "Counts the newest answer of each student, so a changed answer never counts twice.",
    "Draws one bar per choice, scaled to the busiest choice, plus the overall answered bar against the class size.",
    "Lists who has not answered yet and trims the list to a few names and a +N.",
    "Marks the right choices and dims the rest when you reveal.",
    "Keeps every number in a fixed-width column, so a new answer never moves the layout."
  ],
  states: [
    {
      state: "An answer arrives",
      moves: "The answered count ticks up and the bars grow",
      timing: "280ms, ease-in-out"
    },
    {
      state: "Reveal",
      moves: "The right choice turns green, the others fade",
      timing: "180ms, ease-out"
    },
    {
      state: "Reduced motion",
      moves: "Counts and bars jump to their value",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "stream-overlay",
      title: "Stream overlay",
      note: "The same moment, drawn for the audience."
    },
    {
      slug: "answer-pad",
      title: "Answer pad",
      note: "What each student sees."
    }
  ],
  notes: [],
  whenToUse: [
    "The teacher's screen while a question is open: who answered, how they split, who is missing.",
    "A host panel beside a stream that controls reveal and next."
  ],
  whenNotToUse: [
    "The view the audience watches: it has no controls: use [Stream Overlay](/docs/stream-overlay).",
    "Charts of a finished quiz: use [Chart](/docs/chart)."
  ]
};

export default meta;
