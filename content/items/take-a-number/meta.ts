import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "take-a-number",
  title: "Take a Number",
  description:
    "A queue you join by pulling a paper ticket. The Now Serving sign rolls to each number called, the dispenser hands out one ticket at a time, and the ticket in your hand counts the people ahead and estimates the wait. Give it back to leave; a number called while you were away can be swapped for a new one.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Live sessions with a line: office hours, portfolio reviews, support clinics, demo booths",
    "Scarce shared resources handed out in order: a test device, a GPU slot, a review buddy",
    "Waitlists where a visible number feels fairer than a vague 'you are in the queue'",
  ],
  examples: [{ title: "Take a Number", controls: ["Reviewer", "Call the next number", "Queue", "Open Closed"], registry: ["take-a-number", "button", "segmented-control"] }],
  registry: ["take-a-number"],
  props: [
    {
      rows: [
        { name: "serving", type: "number", description: "The number being called now. The sign's drums roll to each new value, up or down." },
        { name: "ticket", type: "number | null", description: "The number this person holds, or null before they take one. Equal to serving means it is their turn; lower means it was called while they were away." },
        { name: "onTake", type: "() => void | Promise<void>", description: "Asks your server for a number; set ticket when it arrives. Return a promise to show the dispenser printing until it settles." },
        { name: "onLeave", type: "() => void", description: "Gives the ticket back, or throws away one that was already called. Leave it out to hide the ticket's button." },
        { name: "label", type: "string", description: "Accessible name of the queue." },
        { name: "minutesPerTicket", type: "number", description: "Average minutes per number. Adds 'about 30 min' to the ticket and the status line." },
        { name: "digits", type: "number", default: "2", description: "Digits the sign and ticket always show, zero-padded (07, 007)." },
        { name: "closed", type: "boolean", default: "false", description: "Nobody can join: the hanging ticket is gone and the dispenser says the queue is closed. Tickets already out stay valid." },
        { name: "labels", type: "Partial<TakeANumberLabels>", default: "TAKE_A_NUMBER_LABELS", description: "Words for the sign, the dispenser (take, take again, printing), the ticket and its buttons, and the closed notice." },
        { name: "announce", type: "boolean", default: "true", description: "Reads each change of place in a polite live region. Turn it off when several queues share a page." },
        { name: "className / style", type: "string / CSSProperties", description: "The root's class and style." },
      ],
    },
  ],
  handles: [
    "One ticket per person: while a live ticket is in hand the dispenser stays focusable but aria-disabled, and its description says which number you already hold",
    "The ticket tears off the roll and drops into place with a small bounce; the sign's drums roll digit by digit like the kit's odometer",
    "The ticket counts the people ahead and, with minutesPerTicket, the minutes; at your turn it is outlined in green and the sign's lamp lights",
    "Give it back moves focus to the dispenser before the ticket goes, and a ticket the app removes while its button has focus does the same",
    "A number called while you were away is struck through, with a button to throw it away and a dispenser that offers a new number",
  ],
  states: [
    { state: "Take", moves: "Dispenser shows Printing, then the ticket drops from above with a small bounce", timing: "your request, then 560ms" },
    { state: "Number called", moves: "Changed digits of the sign roll, one place after another", timing: "420ms" },
    { state: "Your turn", moves: "Ticket outlined green, sign lamp lights and pulses", timing: "instant" },
    { state: "Missed", moves: "Ticket dims and its number is struck through; dispenser offers a new number", timing: "instant" },
    { state: "Closed", moves: "Hanging ticket fades out, dispenser locked with a reason", timing: "280ms" },
    { state: "Reduced motion", moves: "Ticket appears in place, digits change without rolling, lamp steady", timing: "instant" },
  ],
  worksWith: [
    { slug: "ticket-tear", title: "Ticket Tear", note: "A ticket people tear themselves, for a moment of commitment." },
    { slug: "queue-monitor", title: "Queue Monitor", note: "The operator's view of many queues at once." },
    { slug: "animated-number", title: "Animated Number", note: "A rolling number on its own." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The queue is a labelled group. The visible status line under it is the dispenser's description and says where you stand in a full sentence; a polite live region repeats it after each change, so people hear when a number is called and when it is their turn without having to look.",
        "The ticket's and sign's colours are physical (red plastic, cream paper) and do not change with the theme; text on them keeps a high contrast in light and dark. Colour is never the only signal: your turn is spelt out on the ticket and in the status line.",
      ],
    },
    {
      title: "Keep the numbers on the server",
      paragraphs: [
        "The component only shows numbers; it never makes them up. Hand out tickets from one counter on the server so two people never hold the same number, push serving to every client when it changes, and keep a person's ticket in their session so a reload does not lose their place.",
      ],
    },
  ],
  whenToUse: ["People wait in line for something served one at a time, and a number they hold makes the wait feel fair and predictable."],
  whenNotToUse: [
    "Jobs queued by software, not by people: use [Queue Monitor](/docs/queue-monitor).",
    "A sign-up for later with no order of service: a plain waitlist form is clearer.",
  ],
};

export default meta;
