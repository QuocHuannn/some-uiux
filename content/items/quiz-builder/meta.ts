import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "quiz-builder",
  title: "Quiz Builder",
  description: "Author a quiz: add, remove and reorder questions, pick the kind, mark the right answers, add an explanation, points and a time limit, import and export JSON. All from the keyboard.",
  section: "Blocks",
  category: "Education",
  usedFor: [
    "A teacher's quiz editor",
    "A course admin",
    "A question bank",
    "An assessment tool"
  ],
  examples: [
    {
      title: "Quiz Builder",
      controls: [],
      registry: [
        "quiz-builder"
      ],
    }
  ],
  registry: [
    "quiz-builder"
  ],
  props: [
    {
      rows: [
        {
          name: "value / defaultValue / onChange",
          type: "Quiz",
          default: "empty quiz",
          description: "The quiz being edited: { id, title, questions }. Controlled or not. onChange gets the whole quiz after every edit, valid or not."
        },
        {
          name: "onGenerate",
          type: "(text, signal?) => Promise<QuizQuestion[]>",
          description: "Shows Generate from text. Call your own model or service and return questions; they are added at the end with ids that do not clash. A rejected promise shows its message. The kit makes no model calls."
        },
        {
          name: "generateHint",
          type: "ReactNode",
          default: "a short line",
          description: "The text above the generate box."
        },
        {
          name: "validateQuiz / validateQuestion",
          type: "(…) => string[]",
          description: "From lib/some-uiux/quiz: the plain-language problems that stop a quiz from being asked or graded. Use them to block saving."
        },
        {
          name: "parseQuiz / serializeQuiz",
          type: "(text) / (quiz)",
          description: "The JSON the Import and Export panels use. parseQuiz returns the quiz or the reasons it could not be read."
        },
        {
          name: "Keyboard",
          type: "keys",
          description: "Arrow up and down walk the questions, Alt and the arrows move the open one. In a choice, Enter adds the next one and Backspace in an empty one removes it. In a short answer, the same for accepted texts."
        },
        {
          name: "Screen readers",
          type: "live region",
          description: "Adding, removing and moving a question are announced with its new position. Each choice and its right mark have their own labels."
        },
        {
          name: "Motion",
          type: "180ms ease-out",
          description: "Import, export and generate fold open. Nothing plays on first render or with reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Adds, removes and reorders questions; Alt and the arrow keys move one, plain arrows walk the list.",
    "Switches a question between single choice, multiple choice, true or false and short answer, keeping what still fits.",
    "Marks the right choices, takes several accepted texts for a short answer, and adds an explanation, points and a time limit.",
    "Enter in a choice adds the next one and Backspace in an empty one removes it, so a question can be typed without the mouse.",
    "Says what is missing under the question and as a count in the footer; the quiz is always emitted so you decide what blocks saving.",
    "Imports and exports JSON, and takes an optional async function that turns pasted text into questions. The kit makes no model calls."
  ],
  states: [
    {
      state: "Reorder",
      moves: "The question takes its new place in the list",
      timing: "none"
    },
    {
      state: "Panels",
      moves: "Import, export and generate fold open",
      timing: "180ms, ease-out"
    },
    {
      state: "Pick a kind",
      moves: "The kind control fills",
      timing: "120ms, ease-out"
    },
    {
      state: "First render",
      moves: "Nothing plays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Panels open at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "quiz-player",
      title: "Quiz Player",
      note: "Runs the quiz you author here."
    },
    {
      slug: "question-card",
      title: "Question Card",
      note: "Previews each question as a student sees it."
    },
    {
      slug: "sortable",
      title: "Sortable",
      note: "If you want drag to reorder as well as keys."
    }
  ],
  notes: [],
  whenToUse: [
    "Authoring a quiz: questions of four kinds, right answers, explanations, points and time limits, with JSON import and export.",
    "An admin screen where the questions may come from text through your own model or service."
  ],
  whenNotToUse: [
    "Taking the quiz: use [Quiz Player](/docs/quiz-player).",
    "One question as a student sees it: use [Question Card](/docs/question-card).",
    "Putting a plain list in order by dragging: use [Sortable](/docs/sortable)."
  ]
};

export default meta;
