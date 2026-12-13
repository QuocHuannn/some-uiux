import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "question-card",
  title: "Question Card",
  description: "One quiz question to answer: pick one, pick many, true or false, or type it. Keys 1 to 9 pick, Enter checks, and the verdict and explanation open below.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "A quiz question",
    "A knowledge check in a lesson",
    "A poll with a right answer",
    "A flashcard that checks typing"
  ],
  examples: [
    {
      title: "Question Card",
      controls: [],
      registry: [
        "question-card"
      ],
    },
    {
      title: "Multiple choice with partial credit",
      controls: [],
      registry: [
        "question-card"
      ],
    },
    {
      title: "True or false, and a typed answer",
      controls: [],
      registry: [
        "question-card"
      ],
    },
    {
      title: "Reveal at the end",
      controls: [],
      registry: [
        "question-card"
      ],
    }
  ],
  registry: [
    "question-card"
  ],
  props: [
    {
      rows: [
        {
          name: "questionrequired",
          type: "QuizQuestion",
          default: "required",
          description: "{ id, kind, prompt, choices?, answer, explanation?, points?, timeLimitSec? } from lib/some-uiux/quiz. kind is single, multi, truefalse or short."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string[]",
          default: "[]",
          description: "The picked choice ids, or the typed text as the first item for a short question."
        },
        {
          name: "submitted / defaultSubmitted",
          type: "boolean",
          default: "false",
          description: "Whether the answer is handed in. It locks the card. Controlled for a review screen."
        },
        {
          name: "onSubmit",
          type: "(value, grade) => void",
          description: "Called when the answer is handed in. grade has correct, fraction, points, max, hits, extras and misses."
        },
        {
          name: "reveal",
          type: "boolean",
          default: "true",
          description: "Show right and wrong after submitting. false locks the answer with no verdict, for a quiz that reveals at the end."
        },
        {
          name: "number",
          type: "number",
          description: "Shows Question 3 above the prompt."
        },
        {
          name: "showKeys / submitLabel",
          type: "boolean / string",
          default: "true / Check answer",
          description: "The 1 to 9 key on each choice, and the button text."
        },
        {
          name: "actions",
          type: "ReactNode",
          description: "Extra content next to the submit button, such as a Next button."
        },
        {
          name: "autoFocus / disabled",
          type: "boolean",
          default: "false",
          description: "Focus the first control on mount; or lock everything."
        },
        {
          name: "Keyboard",
          type: "keys",
          description: "1 to 9 pick a choice (T and F for true or false), Enter checks the answer, the arrow keys and Space work as on real radio buttons and checkboxes. In the text box of a short question digits are typed."
        },
        {
          name: "Screen readers",
          type: "live region",
          description: "Right and wrong are announced as Correct, Partly right or Not quite, with the right answer. A wrong or missed choice also says so in its own label."
        },
        {
          name: "Motion",
          type: "180ms ease-out",
          description: "The verdict folds open once; choice colours change in 120ms. Nothing plays on first render or with reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Renders single choice, multiple choice, true or false and a typed answer from one question object.",
    "Picks with the keys 1 to 9 (T and F for true or false), hands the answer in with Enter, and keeps the arrow keys and Space of real radio buttons and checkboxes.",
    "Grades with partial credit for multiple choice and shows the right answer, the points and your explanation in a verdict that opens below.",
    "Marks right and wrong with a glyph as well as colour, and says Correct or Not quite and the right answer through a polite live region.",
    "Locks after the answer is handed in, or locks without a verdict when the quiz reveals at the end.",
    "Works controlled for a review screen: pass the saved value and submitted, and it shows the verdict with no controls."
  ],
  states: [
    {
      state: "Pick",
      moves: "The choice takes the selected border and fill",
      timing: "120ms, ease-out"
    },
    {
      state: "Check answer",
      moves: "The verdict and explanation fold open",
      timing: "180ms, ease-out"
    },
    {
      state: "Right or wrong",
      moves: "Green or red border and a check or cross",
      timing: "120ms, ease-out"
    },
    {
      state: "First render",
      moves: "Nothing plays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The verdict appears at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "quiz-player",
      title: "Quiz Player",
      note: "Runs a list of these one at a time with progress, a timer and a score."
    },
    {
      slug: "quiz-builder",
      title: "Quiz Builder",
      note: "Authors the questions this card renders."
    },
    {
      slug: "radio-group",
      title: "Radio Group",
      note: "The plain control when there is no right answer."
    }
  ],
  notes: [],
  whenToUse: [
    "One question in a lesson or a knowledge check, where the person answers and sees at once if they were right and why.",
    "A true or false, multiple choice or typed question you build the page around yourself."
  ],
  whenNotToUse: [
    "Running a whole quiz with progress, a timer and a score: use [Quiz Player](/docs/quiz-player).",
    "A choice with no right answer, such as a setting: use [Radio Group](/docs/radio-group).",
    "Writing the questions: use [Quiz Builder](/docs/quiz-builder)."
  ]
};

export default meta;
