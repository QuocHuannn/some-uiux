import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "rsvp-form",
  title: "RSVP Form",
  description:
    "One person answers an invitation for the whole household, event by event: who comes to what, a plate for those who do, a name for the guest they bring. What is missing is pointed out where it is, and the answer can be read back and changed later.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["Family parties and reunions", "Clubs, classes and volunteer days", "Any invitation with more than one part"],
  examples: [
    { title: "RSVP Form", controls: [], registry: ["rsvp-form"] },
    { title: "Bringing a guest", controls: ["Connection"], registry: ["rsvp-form"] },
    { title: "Changing an answer", controls: [], registry: ["rsvp-form"] },
  ],
  registry: ["rsvp-form"],
  props: [
    {
      title: "RsvpForm",
      rows: [
        { name: "title / description", type: "ReactNode / ReactNode", default: "A sample invitation", description: "What it is, and until when to answer." },
        { name: "guests", type: "{ id, name, open? }[]", default: "Three people", description: "Everybody at the address. open is for a guest they may bring: a name is asked for once that person is coming." },
        { name: "events", type: "{ id, name, when, where?, note?, guests?, meals? }[]", default: "Two events", description: "when is text, ready to read. guests limits who is asked to it. meals is a list to pick one from." },
        { name: "defaultReply", type: "RsvpReply", description: "An answer from before. The form opens on it." },
        { name: "editable", type: "boolean", default: "true", description: "False once it is too late to change an answer." },
        { name: "onSubmit", type: "(reply) => void | Promise", description: "reply has answers, meals, names, needs and note, by guest and then by event. Only what counts is in it: no plate for somebody who stays at home." },
        { name: "needsLabel / noteLabel", type: "string | null / string | null", default: "Food / a note", description: "The two free questions. null leaves one out." },
        { name: "after / errorText", type: "ReactNode / string", default: "Until when it can change / what went wrong", description: "Said under a sent answer, and when sending failed without a message." },
        { name: "locale", type: "string", default: "\"en-US\"", description: "For lists of names." },
        { name: "headingLevel / className", type: "2 | 3 | 4 / string", default: "3 / -", description: "The level of the title, and classes for the card." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of guests or events is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Nobody is coming until somebody says so: no answer and no are two things.",
    "Sending with something missing goes to the first gap and names the person and the event.",
    "A plate picked for somebody who then can't come is remembered while the form is open, and left out of what is sent.",
    "Changing a sent answer can be called off, which brings the old one back.",
    "A failed send keeps every answer and every word.",
  ],
  states: [
    { state: "Coming", moves: "The thumb glides over and the plates unfold", timing: "410ms" },
    { state: "Something missing", moves: "The focus goes to it, with a line in place", timing: "0ms" },
    { state: "Sending, failed", moves: "A spinner in the button; then one line beside it", timing: "until answered" },
    { state: "Sent", moves: "The answer takes the place of the form", timing: "0ms" },
  ],
  worksWith: [
    { slug: "add-to-calendar", title: "Add to Calendar", note: "For the events they said yes to." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["Every answer is a radio group named after the person and the event. Tab goes from person to person, and the arrow keys answer. The heading takes the focus when the answer and the form change places, and an alert says what is missing."] },
  ],
  whenToUse: ["One person answers for several.", "People may come to one part and not to another."],
  whenNotToUse: ["One event for one person: two buttons are enough.", "Finding a day that suits everybody."],
};

export default meta;
