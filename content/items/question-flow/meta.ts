import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "question-flow",
  title: "Question Flow",
  description: "A few questions an agent asks before it starts, in one card and one step at a time. An answer can lead to a different next question, Back keeps what was picked, the bar follows the path the answers lead down, and the last step sends every answer at once and leaves a summary in the thread.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Gathering what an agent needs before a task", "A short setup or onboarding interview", "Branching clarifying questions", "A summary of answers in a past turn"],
  examples: [
    { title: "Question Flow", controls: ["Send", "At once, Slow, Fails"], registry: ["question-flow"] },
    { title: "Answered, in a past turn", controls: [], registry: ["question-flow"] },
  ],
  registry: ["question-flow"],
  props: [
    {
      rows: [
        { name: "stepsrequired", type: "FlowStep[]", default: "required", description: "{ id, title, description?, options, selectionMode?, minSelections?, maxSelections?, next? }. Options are { id, label, description?, icon?, disabled?, next? }." },
        { name: "Branching", type: "next", description: "In a single-choice step, the picked option's `next` decides the following step. Otherwise the step's `next`, otherwise the next step in the list. null ends the flow there." },
        { name: "title", type: "ReactNode", description: "Heading of the flow. The step count sits on its right." },
        { name: "value / defaultValue / onValueChange", type: "Record<stepId, string[]>", description: "Every answer by step. Answers on a branch that was left are kept while the person goes back and forth, and dropped when sent." },
        { name: "onStepChange", type: "(stepId: string) => void", description: "The step changed (Next or Back)." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The answers were sent: the card shows each question with its answer and takes no input." },
        { name: "onSubmit", type: "(answers) => void | Promise<unknown>", description: "Called on the last step with the answers on the path taken, in order. A promise keeps the button busy; a rejection keeps the step open with the reason." },
        { name: "submitLabel / submittedLabel", type: "string", default: '"Submit" / "Answers sent"', description: "The last step's button (earlier steps say Next), and the receipt line." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking answers"', description: "Read only with no actions." },
        { name: "showKeys", type: "boolean", default: "true", description: "Shows the 1 to 9 key on each option and the key hint." },
        { name: "nextStep / walkFlow", type: "functions", description: "The branching on its own: nextStep(steps, id, answers) and walkFlow(steps, answers, from?) give the step after one and the whole path." },
      ],
    },
  ],
  handles: [
    "Shows one question at a time with real radio buttons or checkboxes, keys 1 to 9 to pick and Enter for Next.",
    "Follows branches from an answer, counts the steps on the path the answers lead down, and moves the progress bar with it.",
    "Keeps every answer when the person goes Back, and sends only the answers on the final path.",
    "Moves focus to the new step's first choice, so keyboard users never lose their place, and reads the step number politely.",
    "Shows a slow send on the button, keeps the last step open when it fails, and ends in a summary of question and answer.",
  ],
  states: [
    { state: "Next or Back", moves: "The new step rises 6px into place; the bar grows or shrinks", timing: "180ms, ease-out" },
    { state: "Sending", moves: "The button shows a spinner, the choices lock", timing: "Until the promise settles" },
    { state: "Sent", moves: "The step gives way to the summary", timing: "Instant" },
    { state: "Reduced motion", moves: "Steps and the bar change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "option-list", title: "Option List", note: "One question on its own. Each step here is built from its rows." },
    { slug: "preferences-panel", title: "Preferences Panel", note: "Settings that are all visible at once rather than asked in turn." },
    { slug: "gen-ui-frame", title: "Gen UI frame", note: "Register it as a type so an agent can stream it in a spec." },
  ],
  notes: [],
  whenToUse: [
    "An agent needs two to six answers before it can start, and later questions depend on earlier ones.",
    "A setup interview in a chat, where a long form would feel heavy.",
  ],
  whenNotToUse: [
    "One question: use [Option List](/docs/option-list).",
    "Settings the person should see side by side: use [Preferences Panel](/docs/preferences-panel).",
    "A graded quiz: use [Question Card](/docs/question-card).",
  ],
};

export default meta;
