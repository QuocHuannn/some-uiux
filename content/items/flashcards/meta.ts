import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "flashcards",
  title: "Flashcards",
  description: "A study deck that knows when each card should come back. Turn a card with Space or a tap, say how well you knew it, and every button tells when you will see it again. Words, pictures or sounds on either side, a swipe for the two common answers, undo, and a short summary at the end.",
  section: "Blocks",
  category: "Education",
  usedFor: ["Words of a new language", "Terms, faces, plants, chords", "Revision before an exam"],
  examples: [
    { title: "Flashcards", controls: [], registry: ["flashcards"] },
    { title: "Pictures and sounds", controls: [], registry: ["flashcards"] },
    { title: "Nothing up today", controls: [], registry: ["flashcards"] }
  ],
  registry: ["flashcards"],
  props: [
    {
      title: "Flashcards",
      rows: [
        { name: "cards", type: "readonly StudyCard[]", default: "required", description: "{ id, front, back }. A side is a string or { text?, note?, image?, audio?, lang? }. They come in the order you give." },
        { name: "label", type: "string", default: "required", description: "Names the deck for screen readers." },
        { name: "progress", type: "Record<id, CardProgress>", default: "{}", description: "What is remembered from other days. A card that is not in it is new. Plain JSON, ready to store." },
        { name: "onRate", type: "(card, rating, progress) => void", description: "Store `progress` under the id of the card. The session itself does not wait for you." },
        { name: "onUndo / onDone", type: "(card, progress | null) => void / (log) => void", description: "Put back what was stored, null for a card that was new. Every card is done for now." },
        { name: "settings", type: "Partial<StudySettings>", default: "steps 1 and 10 min, then 1 day", description: "{ steps, relearn, graduate, easy, longest }: minutes between the first looks, days after them, the longest wait." },
        { name: "ratingLabels", type: "Record<Rating, string>", default: "Again, Hard, Good, Easy", description: "Words on the four buttons." },
        { name: "summaryActions / empty", type: "ReactNode / ReactNode", description: "Buttons on the last screen; what to say when there are no cards." },
        { name: "height / now / className", type: "number / () => number / string", default: "320 / Date.now / -", description: "Height of the card in px; your own clock for tests." }
      ]
    },
    {
      title: "Helpers in flashcards-utils.ts",
      rows: [
        { name: "rate", type: "(progress, rating, now, settings?) => CardProgress", description: "The whole schedule in one pure function. Run it on the server too, so that a client cannot send dates of its own." },
        { name: "isDue / waitText", type: "(progress, now) => boolean / (ms) => string", description: "Count what is up for a badge on the deck; \"10 min\", \"3 days\", \"2 weeks\"." }
      ]
    },
    {
      title: "Keys",
      rows: [
        { name: "Space, Enter", type: "in the deck", description: "Turn the card. With the answer up they press Good, which has the focus." },
        { name: "1 2 3 4", type: "with the answer up", description: "Again, Hard, Good, Easy." },
        { name: "Z, R", type: "in the deck", description: "Take back the last answer; play the sound." }
      ]
    }
  ],
  handles: [
    "Cards or progress that load after the page start the session, and cards added in the middle of one join at the end.",
    "A card you missed comes back in the same session. When only such cards are left they come at once, nobody waits for ten minutes to pass.",
    "Known after a longer wait than planned counts for more, and looking at a card early does not push it far ahead.",
    "A card that waits for days is up from the morning of its day, not from the minute you rated it at.",
    "The keyboard focus stays on the next step, and is never taken from another part of the page.",
    "A held key does not run through the deck, and a swipe that is cut off puts the card back.",
    "A sound that cannot be loaded says so, and stops when the card turns."
  ],
  states: [
    { state: "Turning", moves: "The card turns on its long side", timing: "410ms, at once with reduced motion" },
    { state: "Rated", moves: "It leaves to the left for Again and Hard, to the right for Good and Easy, and the next one rises", timing: "280ms" },
    { state: "Taken back", moves: "It returns from the side it left by, with the answer up", timing: "410ms" }
  ],
  worksWith: [
    { slug: "quiz-player", title: "Quiz Player", note: "To check what stuck, with right and wrong answers." },
    { slug: "streak-calendar", title: "Streak Calendar", note: "The days somebody studied." }
  ],
  notes: [
    { title: "How the dates come about", paragraphs: ["The method is the one most flashcard programs grew from. A new card is looked at again after one and ten minutes, then after a day. From there each Good multiplies the wait by the ease of the card, 2.5 at first. Hard lowers the ease, Easy raises it, and a forgotten card starts again with a quarter of the wait it had."] },
    { title: "Which one to use", paragraphs: ["People judge themselves here. If the page should judge, use a [Quiz Player](/docs/quiz-player). To sort things into yes and no there is the [Swipe Deck](/docs/swipe-deck), and for a single answer by tap the [Answer Pad](/docs/answer-pad)."] }
  ],
  whenToUse: ["Things people have to know by heart, over days and weeks."],
  whenNotToUse: ["Reading or understanding a text.", "A test with a score."]
};

export default meta;
