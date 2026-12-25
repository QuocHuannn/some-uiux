import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tear-off-tabs",
  title: "Tear-off Tabs",
  description:
    "A notice with a row of paper tabs along its foot, one for each place. Pull a tab and it stretches, rips and is yours; gaps are the ones other people have. A button does the same, a refused place puts the tab back, and yours can be returned.",
  section: "Blocks",
  category: "Engagement",
  usedFor: ["Places in a class, a car or a tour", "Things to give away", "A notice on a neighbourhood or staff page"],
  examples: [
    { title: "Tear-off Tabs", controls: [], registry: ["tear-off-tabs"] },
    { title: "A lift to the match", controls: [], registry: ["tear-off-tabs"] },
    { title: "Moving boxes", controls: [], registry: ["tear-off-tabs"] },
  ],
  registry: ["tear-off-tabs"],
  props: [
    {
      title: "TearOffTabs",
      rows: [
        { name: "title / children", type: "ReactNode / ReactNode", default: "A sample notice", description: "The notice itself." },
        { name: "tab", type: "string", default: "A sample", description: "Written down each tab, 16 letters at most." },
        { name: "places / taken", type: "number / number[]", default: "9 / []", description: "How many tabs there are, and which ones other people have, counted from 0. Up to twelve stay wide enough for a finger." },
        { name: "value / defaultValue / onValueChange", type: "number | null / number | null / (tab) => void", default: "- / null / -", description: "The tab that is theirs." },
        { name: "onTake", type: "(tab) => void | Promise", description: "Claims the place. If the promise rejects with an Error, the tab goes back and the message is shown." },
        { name: "onReturn", type: "((tab) => void | Promise) | null", description: "Gives it back. null leaves the button out." },
        { name: "mine", type: "ReactNode", default: "A sample", description: "What stands on the tab they keep." },
        { name: "takeLabel / returnLabel / full / errorText", type: "string / string / ReactNode / string", default: "Short lines", description: "The words around it." },
        { name: "headingLevel / className", type: "2 | 3 | 4 / string", default: "3 / -", description: "The level of the title, and classes for the card." },
      ],
    },
  ],
  handles: [
    "A tab is only theirs once your promise says so. Until then it is off the paper and the button waits.",
    "A short pull springs back, a long one or a tap tears it.",
    "The gaps are the count: no number has to be believed.",
    "Every tab tears along its own edge, the same on every visit.",
    "On a touch screen a sideways pull tears; up and down still scrolls the page.",
  ],
  states: [
    { state: "Pull", moves: "The tab stretches and leans after the finger", timing: "follows the hand" },
    { state: "Rip", moves: "It drops away and leaves a torn edge", timing: "340ms" },
    { state: "Refused", moves: "The tab is back on the paper, with one line", timing: "0ms" },
    { state: "Reduced motion", moves: "It is gone at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ticket-tear", title: "Ticket Tear", note: "One ticket with one stub." },
    { slug: "take-a-number", title: "Take a Number", note: "A queue where the order matters." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["The paper tabs are a picture to a screen reader. The button under them does all that a pull does, says how many are left, and hands the focus to the tab you keep. Putting it back returns the focus to the button. A pull leaves the focus where it is."] },
  ],
  whenToUse: ["There are few places, and seeing them go is part of it."],
  whenNotToUse: ["More than twelve places: say the number instead.", "Places that differ from each other: use [Seat Map](/docs/seat-map)."],
};

export default meta;
