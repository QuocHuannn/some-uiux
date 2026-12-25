import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "form-builder",
  title: "Form Builder",
  description: "People put a form together themselves: ten kinds of question, edited where they stand, moved by drag or keys, required or not, and shown only after a certain answer. Beside it the form is alive: it can be filled in and checks its answers. In and out as JSON, and the finished form is a component of its own.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["Sign-ups and registrations", "Surveys inside your product", "Intake forms each customer makes their own"],
  examples: [
    { title: "Form Builder", controls: [], registry: ["form-builder"] },
    { title: "From nothing", controls: [], registry: ["form-builder"] },
    { title: "The finished form", controls: [], registry: ["form-builder"] }
  ],
  registry: ["form-builder"],
  props: [
    {
      title: "FormBuilder",
      rows: [
        { name: "label", type: "string", default: "required", description: "The name for screen readers." },
        { name: "value / defaultValue", type: "FormSchema", default: "- / an empty form", description: "The form. A defaultValue that arrives late is taken up as long as nothing was changed." },
        { name: "onChange", type: "(form) => void", description: "The whole form after every change. Save it as it is; it is plain JSON." },
        { name: "kinds", type: "QuestionKind[]", default: "all ten", description: "Kinds of question on offer: text, long, email, number, date, one, many, list, yesno, rating." },
        { name: "onTry", type: "(answers) => void | Promise", description: "Gets the answers somebody sends from the preview." },
        { name: "className", type: "string", description: "Added to the outer element." }
      ]
    },
    {
      title: "FormView",
      rows: [
        { name: "form", type: "FormSchema", default: "required", description: "The form to ask. Use it wherever the finished form lives." },
        { name: "onSubmit", type: "(answers) => void | Promise", description: "Answers by question id, only of questions that were asked and answered. The button waits for a promise; a rejection keeps everything filled in." },
        { name: "thanks", type: "ReactNode", default: "a list of the answers", description: "Shown after sending." },
        { name: "active / className", type: "string | null / string", description: "Id of a question to point at while it is edited. Classes for the form." }
      ]
    },
    {
      title: "FormQuestion",
      rows: [
        { name: "id, kind, title", type: "string", default: "required", description: "The id stays the same for the life of the question; answers are kept under it." },
        { name: "hint / required", type: "string / boolean", description: "Help under the field; whether it needs an answer." },
        { name: "options", type: "{ id, label }[]", description: "For one, many and list." },
        { name: "min / max", type: "number", description: "Smallest and largest number, or how many boxes may be ticked." },
        { name: "showIf", type: "{ question, op, value? }", description: "op is \"is\", \"not\", \"min\", \"max\", \"filled\" or \"empty\". The question has to come earlier." }
      ]
    },
    {
      title: "Helpers in form-builder-utils.ts",
      rows: [
        { name: "formFromJson / formToJson", type: "functions", description: "Read a form with one sentence about what is wrong in it; write it out." },
        { name: "askedQuestions / formProblems / formAnswers", type: "functions", description: "Which questions are asked, what is wrong and what is sent. Run formProblems on the server too." }
      ]
    }
  ],
  handles: [
    "A question that is hidden counts as not answered, so what depends on it hides as well, and nothing hidden is sent.",
    "Hide a question and bring it back: its answer is still there.",
    "A question moved above the one it depends on says so and is always shown until that is put right. Nobody loses a question without a word.",
    "Another kind keeps the title, the help and the options.",
    "Paste a list into an option and every line becomes one.",
    "In options Enter adds the next one and Backspace takes out an empty one. An Enter that belongs to an input method does neither.",
    "A question taken out can be brought back to where it was.",
    "JSON with a mistake is refused in one sentence that names the question.",
    "On a wide screen the preview stays in sight. Under a fixed header of your own, set --su-sticky-top to its height."
  ],
  states: [
    { state: "Question opened", moves: "Its fields unfold in place, and a line marks it in the preview", timing: "180ms" },
    { state: "Question moved", moves: "It lifts, the others make room and it settles", timing: "410ms" },
    { state: "Not finished", moves: "An amber line says what is missing; the preview works all the same", timing: "at once" },
    { state: "Sent with a mistake", moves: "The reasons show under the fields and the first one takes the focus", timing: "at once" }
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "Label, help and error of every question." },
    { slug: "sortable", title: "Sortable", note: "Moves the questions." },
    { slug: "quiz-builder", title: "Quiz Builder", note: "When answers are right or wrong." }
  ],
  notes: [
    { title: "Keyboard", paragraphs: ["The grip of a question picks it up with Space, the arrows move it and Space puts it down. Move up and Move down are also in its menu, for those who do not drag."] },
    { title: "Which one to use", paragraphs: ["For questions with points use the [Quiz Builder](/docs/quiz-builder). For a form an agent asks for at run time use the [Elicitation Form](/docs/elicitation-form). For steps that do things use the [Workflow Builder](/docs/workflow-builder)."] }
  ],
  whenToUse: ["Your customers need forms of their own and should not wait for you.", "The questions change more often than your code."],
  whenNotToUse: ["A form that never changes: write it with [Form Field](/docs/form-field)."]
};

export default meta;
