import type { Assignment, ClassStudent, ScoreBook } from "@/components/ui/some-uiux/blocks/education/class-core";
import type { Quiz, QuizQuestion } from "@/lib/some-uiux/quiz";

/** The Year 8 class used by the Gradebook, Student Progress and Class Roster examples. */
const NAMES = ["Ada Okafor", "Ben Hartley", "Chloe Mbeki", "Dev Raman", "Elena Voss", "Farid Karimi", "Grace Lindqvist", "Hiro Tanabe", "Isla Moreau", "Jon Pereira", "Kira Novak", "Leo Santos", "Mina Haddad", "Noah Brandt"];

export const STUDENTS: ClassStudent[] = NAMES.map((name) => {
  const first = name.split(" ")[0]!.toLowerCase();
  return { id: first, name, email: `${first}@school.example` };
});

export const ASSIGNMENTS: Assignment[] = [
  { id: "fractions", title: "Fractions quiz", max: 10, topic: "Number", at: "2026-09-19" },
  { id: "angles", title: "Angles test", max: 20, topic: "Geometry", at: "2026-09-26" },
  { id: "charts", title: "Charts task", max: 10, topic: "Data", at: "2026-10-03" },
  { id: "equations", title: "Equations quiz", max: 10, topic: "Number", at: "2026-10-17" },
  { id: "shapes", title: "Shapes project", max: 30, topic: "Geometry", at: "2026-10-24" },
  { id: "averages", title: "Averages test", max: 20, topic: "Data", at: "2026-11-07" },
  { id: "ratios", title: "Ratios quiz", max: 10, topic: "Number", at: "2026-11-10" },
  { id: "science", title: "Science quiz", max: 3, topic: "Science", at: "2026-11-13" },
];

const SCORES: (number | null)[][] = [
  [6, 15, 7.5, 6, 22.5, 16.5, 6.5, 0],
  [5, 8.5, 6, 6, 14, 13.5, 6, 1],
  [5.5, 14, 4.5, 6, 20, 9.5, 7.5, 3],
  [3, 10.5, 5, 4.5, null, 11, 5, 3],
  [null, 12, 7.5, 7.5, 20, 14, 8, 2],
  [6.5, 14.5, 5, 7, 20, 10, 7, 0],
  [3.5, 11.5, 5, 4.5, 20, 12.5, 5, 0],
  [8, 13.5, 7.5, 9, 22.5, 17.5, 8, 2],
  [8, 15, 6.5, 8, 23.5, 15.5, 7.5, 2],
  [7.5, null, 9, 7, 25, 20, 8, 3],
  [9.5, 14, 9, 9.5, 21.5, 18, 10, 1],
  [6.5, 14.5, 5, 7, 21, 9.5, 6.5, 0],
  [4.5, 12, 6, 4, 19.5, 11, 4, 3],
  [8, 13.5, 7.5, 7.5, 18.5, 15, 9, 2],
];

export const BOOK: ScoreBook = Object.fromEntries(STUDENTS.map((s, i) => [s.id, Object.fromEntries(ASSIGNMENTS.map((a, j) => [a.id, SCORES[i]![j]!]))]));

/** The Agents 101 quiz of the Quiz Builder, Quiz Player, Live Results and Answer Pad examples. */
export const QUESTIONS: QuizQuestion[] = [
  {
    id: "loop",
    kind: "single",
    prompt: "What does an agent do first in its loop?",
    choices: [
      { id: "a", label: "Reads the task and what it knows so far" },
      { id: "b", label: "Writes the final answer" },
      { id: "c", label: "Asks a person to approve" },
      { id: "d", label: "Closes the run" },
    ],
    answer: ["a"],
    explanation: "It looks at the task and its context before it picks a tool. The answer comes last.",
  },
  {
    id: "approve",
    kind: "multi",
    prompt: "Which of these should wait for a person to approve?",
    choices: [
      { id: "a", label: "Deleting a production table" },
      { id: "b", label: "Reading a public docs page" },
      { id: "c", label: "Emailing a customer" },
      { id: "d", label: "Listing files in a folder" },
    ],
    answer: ["a", "c"],
    points: 2,
    explanation: "Anything that cannot be undone, or that reaches a person outside the team, needs a yes first.",
  },
  {
    id: "retry",
    kind: "truefalse",
    prompt: "A failed tool call can be retried by the agent.",
    answer: ["true"],
    explanation: "A retry is a new call with the same arguments. Cap how many, so a stuck run still ends.",
  },
  {
    id: "prompt",
    kind: "short",
    prompt: "What is the text you send to a model called?",
    answer: ["prompt", "a prompt", "the prompt"],
    explanation: "The prompt. Everything the model knows about the task comes through it.",
  },
  {
    id: "budget",
    kind: "single",
    prompt: "A run keeps spending past its budget. What stops it?",
    choices: [
      { id: "a", label: "A cap the run checks before each step" },
      { id: "b", label: "A longer prompt" },
      { id: "c", label: "More tools" },
    ],
    answer: ["a"],
    timeLimitSec: 20,
    explanation: "Check the cap before each step, not after the bill arrives.",
  },
];

export const QUIZ: Quiz = { id: "agents-101", title: "Agents 101", questions: QUESTIONS };

/** The first Quiz Player example: three of the questions. */
export const SHORT_QUIZ: Quiz = { id: "agents-101", title: "Agents 101", questions: [QUESTIONS[0]!, QUESTIONS[2]!, QUESTIONS[1]!] };
