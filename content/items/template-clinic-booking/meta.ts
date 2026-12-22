import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-clinic-booking",
  title: "Clinic Booking",
  description:
    "The website of one small vet practice where the waiting-room bench is the booking calendar. Every cushion is twenty minutes, an animal on it is an appointment somebody has, and an empty one is a free seat, so people choose who sits beside them along with the time: say whom to avoid, and the bench slides to the first seat that suits. A way in for people who don't know which visit they need, visits with length and price, people with their own hours, three weeks of seats with full and closed days, a short form, a visit you can move, cancel or save to a calendar, and a number for what cannot wait. A yellow wall by day, a petrol one at night.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A vet, dentist, physiotherapist or doctor with one or a few practitioners", "Any small practice where people book a person and a length of time", "A groomer, hairdresser or repair counter with its own waiting room", "The page a reminder text links to, to move or cancel a visit"],
  examples: [
    { title: "Clinic booking", controls: [], registry: ["template-clinic-booking"] },
    { title: "A visit to move", controls: [], registry: ["template-clinic-booking"] },
    { title: "A dentist", controls: [], registry: ["template-clinic-booking"] },
  ],
  registry: ["template-clinic-booking"],
  props: [
    {
      rows: [
        { name: "practice", type: "Practice", default: "a made-up vet in Galway", description: "Everything on the page: name, headline, time zone, currency, visits with length, price and who does them, people with their own weekly hours, kinds of animal, what to bring, the \"what is happening?\" answers, who may be avoided on the bench, the phone and who answers at night." },
        { name: "getBook", type: "(from, days) => Promise<Booked[]>", default: "a made-up book", description: "Every appointment from an ISO day on, with only the time, length, person and kind of animal. Asked again after a booking, a move or a cancellation. A rejection shows a message with Try again." },
        { name: "onBook", type: "(visit, previous) => Promise<string>", description: "Books the visit, or moves `previous`, and returns the reference. Reject with an Error to keep the form (or the old seat) and show its message; the book is then read again." },
        { name: "onCancel", type: "(visit) => Promise<void>", description: "Cancels after the confirmation." },
        { name: "defaultVisit", type: "{ visit, reference }", description: "Opens on a visit that is already booked, as from the link in a reminder." },
        { name: "practice.words", type: "Partial<ClinicWords>", default: "CLINIC_WORDS", description: "Every label and sentence the page adds around your data. Set the ones you want to say differently, or all of them for another language." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "clinic-booking-data.ts", description: "PRACTICE, CLINIC_WORDS, their types and the demo book. clinic-booking-utils.ts holds the bench maths without React; animals.tsx the drawings: thirteen animals, and a coat, a backpack and an umbrella for a waiting room of people." },
      ],
    },
  ],
  handles: [
    "Slides the bench to the first free seat that suits: the visit, the person and who may sit beside you. Show a later one walks on through three weeks, and any free cushion on it can be pressed.",
    "Draws the book as it is: each person's own hours and breaks make the benches, long visits take two cushions, and a gap that is too short for the visit is empty but cannot be chosen.",
    "Asks what is happening in the owner's words and names the visit, or says to ring when a form is the wrong place to decide.",
    "Shows three weeks of days with what is left on each; full, closed and finished days open too, say why, and offer the next seat.",
    "Keeps the choice honest: a visit that no longer fits the chosen seat frees it and says so, and a seat somebody else took leaves the form filled in.",
    "Books, then moves or cancels: while you look for another seat the old one stays yours, and it is marked on the bench.",
    "Knows whether the desk is open on the practice's clock and changes the urgent number to the night hospital when it is not. Visitors in another time zone are told whose time they are reading.",
    "Opens on a visit whose time has passed, or whose hours have changed since, and still says what was booked.",
  ],
  states: [
    { state: "First render", moves: "Empty cushions; the animals sit down once the clock and the book are read", timing: "after mount" },
    { state: "Another seat", moves: "The bench slides until the new seat is under the sign, and the two animals beside it look over", timing: "640ms" },
    { state: "Seat taken", moves: "The outline becomes your animal, which lands on the cushion", timing: "420ms" },
    { state: "Idle", moves: "Animals blink and wag now and then, each at its own time", timing: "every 5 to 6 seconds" },
    { state: "The book did not open", moves: "A message with Try again on the sign and over the benches; choices are kept", timing: "at once" },
    { state: "Reduced motion", moves: "Nobody blinks, and the bench jumps to the seat", timing: "0ms" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. The animal, the person and who may sit beside you." },
    { slug: "phone-input", title: "Phone Input", note: "Installed with it. The number for the reminder." },
    { slug: "form-field", title: "Form Field", note: "Installed with it. Labels, hints and errors." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. Giving the seat back." },
    { slug: "weekly-hours", title: "Weekly Hours", note: "The editor for the same hours data, for the practice's side." },
    { slug: "time-slots", title: "Time Slots", note: "A plain list of times, when neighbours do not matter." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawings are decorative. Each free cushion is a button that reads the time and the neighbours, such as \"10:40, a cat before you, nobody after\"; taken ones are read as taken and by what kind of animal. Tab stops once on the bench and once on the days; arrow keys, Home and End walk them.",
        "After booking, moving or cancelling, focus moves to the heading of what took the place of the form.",
      ],
    },
    {
      title: "Your own practice",
      paragraphs: [
        "`unit` is the length of a cushion; visits and hours are multiples of it. Give a visit a `ring` sentence and it is listed with its price but never offered online. For people instead of animals give one kind of patient with the coat, backpack and umbrella drawings: the switch for it goes away, and `words` renames the fields. The dentist example is made that way. Headings use a round system font where there is one; set `--su-display` for a font of your own.",
        "The page shows the kind of animal in each seat and nothing else. Send no names from `getBook`.",
      ],
    },
  ],
  whenToUse: ["One practice with a few people who each keep their own hours.", "Visitors who care about more than the hour: who they see, how long it takes, and who else is waiting."],
  whenNotToUse: ["A table, not a person: start from [Restaurant](/docs/template-restaurant).", "Only a time to pick inside your own app: use [Time Slots](/docs/time-slots) or [Booking Card](/docs/booking-card)."],
};

export default meta;
