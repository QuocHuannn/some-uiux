import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "score-survey",
  title: "Score Survey",
  description:
    "One question answered with a number, 0 to 10 in a row or a few steps on an arc, then a second question that depends on the score. The note stays when you change your mind, and a send that fails keeps everything.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["Would you recommend us, after a stay or a purchase", "How easy was it, right after a task", "A short check after a repair, a visit or a lesson"],
  examples: [
    { title: "Score Survey", controls: [], registry: ["score-survey"] },
    { title: "Sending a parcel back", controls: [], registry: ["score-survey"] },
    { title: "After the repair", controls: ["Connection"], registry: ["score-survey"] },
  ],
  registry: ["score-survey"],
  props: [
    {
      title: "ScoreSurvey",
      rows: [
        { name: "question / description / headingLevel", type: "ReactNode / ReactNode / 2 | 3 | 4", default: "required / - / 3", description: "The question and a line that says what it is about." },
        { name: "look", type: "\"row\" | \"arc\"", default: "\"row\"", description: "A strip of numbers, or a gauge for three to seven steps." },
        { name: "min / max", type: "number", default: "0 / 10, or 1 / 5 on the arc", description: "The first and the last score." },
        { name: "low / high / words", type: "string / string / string[]", description: "What the ends mean, and a word for each score. The arc shows the word in the middle." },
        { name: "followUps", type: "{ upTo, question, placeholder? }[]", default: "[]", description: "The second question for scores up to upTo. A score past the last one asks nothing." },
        { name: "value / defaultValue / onValueChange", type: "number | null / number | null / (score) => void", description: "The score." },
        { name: "onSubmit", type: "({ score, note }) => void | Promise", description: "Return the promise of your save: the button waits, and if it rejects the answer stays and can be sent again." },
        { name: "thanks", type: "string | (answer) => string", description: "What to say once it is sent." },
        { name: "submitLabel / errorText / className", type: "string", default: "\"Send\" / …", description: "The button, and what to say when sending failed." },
      ],
    },
  ],
  handles: [
    "No red to green: colours that judge a score push people toward a better one.",
    "People are never told which group their score puts them in.",
    "A note typed for one score is still there after picking another. It is only sent when the score you send asks for one.",
    "The score cannot change while it is being sent, and stays on show afterwards.",
    "Eleven numbers fit a phone in one row, each tall enough for a thumb.",
  ],
  states: [
    { state: "Pick a score", moves: "The marker glides over; the scale fills up to it", timing: "410ms" },
    { state: "Second question", moves: "The card opens; between scores only the words change", timing: "410ms" },
    { state: "Sending, failed", moves: "A spinner in the button; then one line beside it", timing: "until answered" },
    { state: "Sent", moves: "The note folds away and the thanks takes its place", timing: "410ms" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "likert-chart", title: "Likert Chart", note: "To show what everyone answered." },
    { slug: "rating", title: "Rating", note: "Stars, for reviews that others will read." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["Both looks are native radio buttons with the word for the score in their name, so arrow keys pick and Tab goes on to the note. After sending, focus moves to the thanks."] },
  ],
  whenToUse: ["One question, asked right after something happened.", "The number is only useful with a reason next to it."],
  whenNotToUse: ["A public review: use [Rating](/docs/rating).", "Feedback at any moment, without a score: use [Feedback Morph](/docs/feedback-morph).", "Several questions in a row: use [Onboarding Survey](/docs/onboarding-survey)."],
};

export default meta;
