import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-wedding",
  title: "Wedding",
  description:
    "A couple's site for their guests, built around one group photograph with a hole in it. Everybody who has said yes stands in the picture, one figure each; the visitor's household is cut out of it until they answer. Saying yes makes a person step in, and saying no puts their portrait up on a stake. Every event is another photograph, and the clothes in it are the dress code. A name or the code on the card finds the invitation, one person answers for the whole household (each event, plates, allergies), and the answer can be changed until midnight on the deadline. Then the practical part: which boat still makes the ceremony, the last one home, and who has a bed.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A wedding site with RSVPs for a household", "An anniversary, a big birthday or a family reunion over several days", "Any invitation where one person answers for a group and chooses meals", "The page a save-the-date or a paper card links to"],
  examples: [
    { title: "Wedding", controls: [], registry: ["template-wedding"] },
    { title: "A day in town, answer to change", controls: [], registry: ["template-wedding"] },
    { title: "After the deadline", controls: [], registry: ["template-wedding"] },
  ],
  registry: ["template-wedding"],
  props: [
    {
      rows: [
        { name: "wedding", type: "Wedding", default: "a made-up wedding on an island", description: "Everything on the page: the names and how the couple look, events with their place, time, clothes, scenery and plates, the deadline and whose clock it is on, the crossing, beds, notes and whom to ring." },
        { name: "onFind", type: "(query) => Promise<Found>", default: "looks in HOUSEHOLDS", description: "Finds an invitation by a full name or the code on the card, with the answer already given if there is one. Return `several` when a name is on two invitations, `none` when it is on none; the page asks for the code and never says who else is invited. A rejection offers another try." },
        { name: "onReply", type: "(household, reply) => Promise<void>", description: "Saves the answer, and is called again when it is changed. Reject with an Error to keep the form and show its message. Check the deadline on your side too." },
        { name: "defaultFound", type: "{ household, reply? }", description: "Opens on an invitation that is already found, as from the link in an email." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots. It decides whether answers are taken and which held rooms have been given back." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "wedding-data.ts", description: "WEDDING, HOUSEHOLDS and their types. wedding-utils.ts holds the rules without React; people.tsx and picture.tsx the drawing. A guest's `look` sets skin, hair, glasses, pose and what they wear at each kind of event." },
      ],
    },
  ],
  handles: [
    "Finds an invitation by a full name in any case and with or without accents, or by the code. Half a name is not enough, two guests with one name are asked for the code, and nobody else's name is ever shown.",
    "Answers for the household on one sheet: a small photograph for every person at every event, with Coming and Can't under it, and one press for all of it.",
    "Knows what is still missing and says where: an unanswered event, a plate, the name of a plus-one, a child without one of the grown-ups. Sending goes to the first gap.",
    "Offers the children's plate to children, and says so when a plate does not suit what somebody ticked they cannot eat.",
    "Takes answers until midnight at the venue, whatever the visitor's time zone. An answer can be opened and changed until then; sending checks the clock again.",
    "Keeps the old answer standing while a new one is written, and through a failed attempt to send it. Answers that were filled in but not sent are still there when the same invitation is opened again on the page.",
    "Works out which sailing leaves enough time to walk there, marks the last one that does, and strikes the ones that are too late. Boats home after midnight count as that night.",
    "Follows the household: only their events are in the switches, the form, the boats and the calendar file.",
  ],
  states: [
    { state: "Nobody found yet", moves: "One hole in the picture, for whoever is reading", timing: "at once" },
    { state: "Found", moves: "The hole becomes the household's own shapes", timing: "at once" },
    { state: "Coming", moves: "The person steps up into their place", timing: "460ms" },
    { state: "Can't", moves: "A portrait on a stake is put up", timing: "420ms" },
    { state: "Deadline passed", moves: "The form goes away; the answer stays, with whom to ring", timing: "at midnight at the venue" },
    { state: "Reduced motion", moves: "Figures and portraits are simply there", timing: "0ms" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. The events, and every Coming or Can't." },
    { slug: "chip-group", title: "Chip Group", note: "Installed with it. What somebody can't eat." },
    { slug: "radio-group", title: "Radio Group", note: "Installed with it. The plates." },
    { slug: "email-input", title: "Email Input", note: "Installed with it. Catches a mistyped domain before the copy is sent." },
    { slug: "map-view", title: "Map View", note: "A map for the venue, when the way there is not a ferry." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The pictures are decorative. Every answer is a radio group named after the person and the event, with arrow keys inside it. Pressing somebody in the large picture changes their answer too, but it is only a shortcut: nothing needs it.",
        "After an invitation is found, sent, changed or refused, focus goes to the sentence that says what happened. A gap in the form is marked with an outline and in words.",
      ],
    },
    {
      title: "Your own wedding",
      paragraphs: [
        "Put the guest list on your server and answer `onFind` from there: a list shipped to the browser can be read by anyone. A name on its own is easy to guess, and an answer says what somebody cannot eat, so return `reply` only for the code or a link you sent. `coming` is how many others have said yes, and that is how many figures are drawn, up to 96.",
        "There are five sceneries (`meadow`, `quay`, `jetty`, `steps`, `diner`) and three kinds of clothes (`fine`, `warm`, `swim`). `travel` works for any crossing with set times: list the few that matter and how long the walk is.",
        "Headings use a slab serif where the system has one; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["Guests answer for a household, for more than one event.", "The way there has a timetable, or a last chance to arrive."],
  whenNotToUse: ["Selling tickets or a programme with parallel sessions: start from [Conference](/docs/template-conference).", "Only a list of names before a launch: use [Waitlist](/docs/waitlist)."],
};

export default meta;
