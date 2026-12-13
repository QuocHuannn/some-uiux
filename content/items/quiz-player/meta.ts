import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "quiz-player",
  title: "Quiz Player",
  description: "Runs a whole quiz: a progress bar, an optional timer per question, feedback after each answer or at the end, a score summary, a review and resume. Keys 1 to 9 pick, Enter checks and continues.",
  section: "Blocks",
  category: "Education",
  usedFor: [
    "A lesson check",
    "A certification quiz",
    "A timed practice set",
    "Onboarding questions with a score"
  ],
  examples: [
    {
      title: "Quiz Player",
      controls: [],
      registry: [
        "quiz-player"
      ],
    },
    {
      title: "Reveal at the end, with a timer",
      controls: [],
      registry: [
        "quiz-player"
      ],
    },
    {
      title: "Save and resume",
      controls: [],
      registry: [
        "quiz-player"
      ],
    }
  ],
  registry: [
    "quiz-player"
  ],
  props: [
    {
      rows: [
        {
          name: "quizrequired",
          type: "Quiz",
          default: "required",
          description: "{ id, title, questions }. The same model the Quiz Builder edits (lib/some-uiux/quiz)."
        },
        {
          name: "feedback",
          type: "\"instant\" | \"end\"",
          default: "\"instant\"",
          description: "instant shows right and wrong after each question. end locks each answer and reveals everything on the summary."
        },
        {
          name: "studentId",
          type: "string",
          default: "\"student\"",
          description: "Whose answers these are in the responses."
        },
        {
          name: "onComplete",
          type: "({ score, responses }) => void",
          description: "Once, when the last answer is handed in. score has points, max, percent, correct and a grade per question; responses are QuizResponse objects."
        },
        {
          name: "passPercent",
          type: "number",
          description: "Shows Passed or Not passed on the summary."
        },
        {
          name: "partialCredit",
          type: "boolean",
          default: "true",
          description: "Multiple choice earns points for the right picks, less the wrong ones. false is all or nothing."
        },
        {
          name: "defaultProgress / onProgress",
          type: "QuizProgress",
          description: "Plain data: { index, answers, locked, at, finished }. Save it from onProgress, hand it back to resume. Questions that no longer exist are dropped."
        },
        {
          name: "storageKey",
          type: "string",
          description: "Save and resume in localStorage under this key; cleared when finished. It never throws when storage is off."
        },
        {
          name: "summaryActions",
          type: "ReactNode",
          description: "Extra buttons on the summary, next to Review answers and Try again."
        },
        {
          name: "Timer",
          type: "timeLimitSec",
          description: "A question with timeLimitSec counts down from its start (once a second), turns red in the last ten and locks the answer as it stands at 0. Resuming restarts the clock of the open question."
        },
        {
          name: "Keyboard",
          type: "keys",
          description: "1 to 9 pick, Enter checks, then focus lands on Next so Enter carries on; on the summary it lands on Review answers."
        },
        {
          name: "Motion",
          type: "180ms ease-out, score 280ms",
          description: "Progress segments change colour, the verdict folds open and the score rolls up once. Nothing plays on first render or with reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Runs a quiz one question at a time with a segmented progress bar: right, wrong, answered, current and to do.",
    "Counts down a per-question timer when a question has a limit, and locks the answer as it stands when time runs out.",
    "Gives feedback after each question, or locks answers and reveals everything on the summary.",
    "Ends on a score summary with points, a result for each question and an optional pass mark, then a review of every answer.",
    "Saves progress as plain data (onProgress) or in localStorage (storageKey) and resumes where the person left off.",
    "Takes the whole quiz from the keyboard: keys 1 to 9 pick, Enter checks and continues, and focus lands on Next, then on Review."
  ],
  states: [
    {
      state: "Answer handed in",
      moves: "The progress segment turns right, wrong or answered",
      timing: "180ms, ease-out"
    },
    {
      state: "Verdict",
      moves: "The explanation folds open under the question",
      timing: "180ms, ease-out"
    },
    {
      state: "Score",
      moves: "The percentage rolls up to its value once",
      timing: "280ms, ease-out"
    },
    {
      state: "Timer",
      moves: "Counts once a second; turns red in the last ten",
      timing: "none"
    },
    {
      state: "First render",
      moves: "Nothing plays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Everything lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "question-card",
      title: "Question Card",
      note: "Installed with it: the card that does the answering."
    },
    {
      slug: "quiz-builder",
      title: "Quiz Builder",
      note: "Authors the quiz the player runs; both read the same model."
    },
    {
      slug: "animated-number",
      title: "Animated Number",
      note: "For a live score board beside the player."
    }
  ],
  notes: [],
  whenToUse: [
    "A lesson check or a certification quiz that runs from the first question to a score and a review.",
    "A timed practice set, or onboarding questions where progress should survive a reload."
  ],
  whenNotToUse: [
    "One question inside your own layout: use [Question Card](/docs/question-card).",
    "Writing or editing the questions: use [Quiz Builder](/docs/quiz-builder)."
  ]
};

export default meta;
