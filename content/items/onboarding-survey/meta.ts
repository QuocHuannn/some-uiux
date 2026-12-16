import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "onboarding-survey",
  title: "Onboarding Survey",
  description:
    "A few questions asked right after sign-up, one per step. Each question shows wide tiles with an icon, a label, a short note and a key number: press 1 to 4 to pick and Enter to go on, or use the arrows like any radio group. A segmented line tracks progress, and Skip and Back are always there. After the last answer a checklist ticks off while your own setup request runs, with Try again if it fails, and the card lands on a summary where any answer can be reopened. With the sample questions it plays a demo run by itself until someone touches it.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Personalising a workspace after sign-up", "Choosing defaults from three or four answers", "Re-onboarding after a plan change", "A short in-product survey that changes what people see"],
  examples: [
    { title: "Onboarding Survey", controls: [], registry: ["onboarding-survey"] },
    { title: "Your own questions", controls: [], registry: ["onboarding-survey"] },
    { title: "Edge cases", controls: ["Case", "Long text, six options Answers given, no demo"], registry: ["onboarding-survey", "segmented-control"] },
  ],
  registry: ["onboarding-survey"],
  props: [
    {
      rows: [
        { name: "questions", type: "SurveyQuestion[]", default: "four sample questions", description: "{ id, title, note?, summary?, options: { value, label, detail?, icon? }[] }. Keep each question to two, three or four answers: an even count sits in two columns from 440px, an odd count in one. summary names the question's row on the last step." },
        { name: "initialAnswers", type: "Record<string, string | undefined>", description: "Answers to begin with. Redo the survey returns to these." },
        { name: "checklist", type: "string[] | (answers) => string[]", default: "one line per sample answer, or three general lines", description: "The lines that tick off while setup runs. Write them from the answers so people see what their choices did." },
        { name: "onPrepare", type: "(answers, signal) => Promise<void>", description: "Your setup work, started after the last question. The final checklist line stays busy until it settles, and if it fails the card shows your error beside Try again. Back and unmounting abort signal. Left out, setup is simulated and the summary says so." },
        { name: "onPick", type: "(questionId, value | undefined, answers) => void", description: "Every pick, and every skip with value undefined. Save as you go so a half-finished survey still helps." },
        { name: "onDone", type: "(answers) => void | Promise<void>", description: "The summary's main button. A promise shows a spinner; a rejection shows its message under the button. Left out, it is simulated." },
        { name: "demo", type: "boolean", default: "true for the sample questions", description: "Plays a run by itself (a number key, then Enter) and starts over. The first press, key or focus inside the card ends it for good; it pauses off screen and in a hidden tab, never runs with reduced motion and never announces anything." },
        { name: "summaryTitle / summaryText / doneLabel", type: "string", default: '"Here is your setup" / "Tap a row to answer it differently." / "Continue"', description: "Copy of the last step." },
        { name: "aria-label / className", type: "string", default: '"Getting to know you"', description: "Name of the card (a labelled section) and a class on it. The card fits 320px to 560px." },
      ],
    },
  ],
  handles: [
    "Picks with the number keys, confirms with Enter, and moves with the arrows across the two-column grid like a radio group with one tab stop",
    "Presses the key cap and the main button for an instant when the keyboard is used, so keys and pointer both feel answered",
    "Runs the checklist on a timer while your request runs, and holds the last line until the request settles",
    "Aborts the setup request when someone goes back mid-way or the card unmounts",
    "Reopens any question from the summary and brings you straight back after Save answer",
    "Hands focus to the new step's chosen or first option, the step heading, or Try again, so the keyboard never drops to the page",
  ],
  states: [
    { state: "Next step", moves: "The new step fades in with a 2px rise; the progress segment fills from the left", timing: "160ms; 280ms" },
    { state: "Pick", moves: "The tile darkens its icon and outline; the key cap turns into a check that pops", timing: "120ms; 180ms" },
    { state: "Key press", moves: "The key cap or the Continue button presses in", timing: "150ms" },
    { state: "Setting up", moves: "Each line spins, then a green check pops in", timing: "520ms per line" },
    { state: "Setup failed", moves: "The last line shows an alert and Failed; the message and Try again appear below", timing: "instant" },
    { state: "Reduced motion", moves: "No rise, pop or demo; the checklist runs faster and every end state stays", timing: "200ms per line" },
  ],
  worksWith: [
    { slug: "auth-card", title: "Auth", note: "The sign-up card that comes right before the survey." },
    { slug: "onboarding-illustration", title: "Onboarding Illustration", note: "A picture-led welcome when there is nothing to ask yet." },
    { slug: "onboarding-steps", title: "Onboarding Steps", note: "The setup tasks people work through once the survey has shaped the workspace." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each question is a radio group named by its title. Every answer is a radio that reports aria-checked and its number key through aria-keyshortcuts, and the group has one tab stop. Progress is a progressbar with a percentage. Checklist lines pair every state with words (In progress, Done, Failed) as well as an icon. Picks, steps, setup results and errors go to a polite live region, but only once a person is using the card: the demo stays silent.",
        "Back keeps its place when hidden on the first question, but leaves the tab order and the accessibility tree.",
      ],
    },
    {
      title: "Writing questions",
      paragraphs: [
        "Ask only what changes the first screen, and keep it to three or four questions of two to four options each, so the number keys and the grid hold. Options truncate instead of wrapping, so keep labels to a few words and put detail in the description.",
      ],
    },
  ],
  whenToUse: [
    "Right after sign-up, to ask the two to four things that decide a person's first screen.",
    "A short survey inside the product where each answer changes what someone sees next.",
  ],
  whenNotToUse: [
    "Forms that need typed answers or lots of fields: use [Setup Wizard](/docs/setup-wizard) or a plain form.",
    "Pointing out parts of the real interface: use [Tour](/docs/tour).",
    "One choice inside a settings page: use [Choice Cards](/docs/choice-cards).",
  ],
};

export default meta;
