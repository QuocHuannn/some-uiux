import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-tool-library",
  title: "Tool Library",
  description:
    "The site of a neighbourhood library that lends drills, tents and a cider press. Its catalogue is a shadow board: a thing that is home hangs on its hook, a thing that is out leaves a painted outline with the day it comes back. Say what you want to do and the things it takes stay lit; choose another day and the wall fills or empties. What you pick goes into one bag with one day to fetch it and one to return it. After that every thing has a slip with its date stamped on, to renew, hand in, own up to being late, or report broken.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A tool library, toy library or library of things", "Equipment that a club, school or housing block lends to its people", "A small rental shop with a counter and opening hours", "The page a \"due on Saturday\" reminder links to"],
  examples: [
    { title: "Tool Library", controls: [], registry: ["template-tool-library"] },
    { title: "Party things in Ghent", controls: [], registry: ["template-tool-library"] },
    { title: "Saturday at the counter", controls: [], registry: ["template-tool-library"] },
  ],
  registry: ["template-tool-library"],
  props: [
    {
      rows: [
        { name: "library", type: "Library", default: "a made-up shed with 24 things in Hobart", description: "Everything on the page: `things` with copies, longest loan and drawing, `jobs` with what they take and use up, `tiers` of cards, `hours` and `holidays`, `late` days, `renewals`, `paint` of the outlines, `rules` and texts. Money is in whole units of `currency`." },
        { name: "getBookings", type: "(from, to) => Promise<Booking[]>", default: "a made-up book", description: "What other people have and have asked for, one entry for each copy. A rejection shows a message with Try again. Read again after every hold." },
        { name: "onSignIn", type: "(number, email) => Promise<Account>", default: "one demo card", description: "Opens a card with its loans. Reject with an Error when the two don't belong together." },
        { name: "onHold", type: "(request) => Promise<Account>", description: "Puts the bag on hold and returns the card, a new one for somebody who joins. Reject with an Error when a thing went meanwhile: the bag and the form stay." },
        { name: "onLoan", type: "(loan) => Promise<void>", description: "Saves a slip that changed: taken down, renewed, a promised day, broken, hung back. A rejection leaves it as it was and says so." },
        { name: "onDrop", type: "(loan) => Promise<void>", description: "Lets go of something that was on hold, or clears the slip of one that nobody came for. A rejection keeps the slip and says so." },
        { name: "defaultAccount / defaultJob", type: "Account / string", description: "Opens with a card, as from a reminder, or with a job chosen." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "tool-library-data.ts", description: "SECOND_SHED, its types and the demo book. tool-library-utils.ts holds the rules without React; things.tsx the 24 drawings." },
      ],
    },
  ],
  handles: [
    "Starts from the job: \"put up a shelf\" lights the drill, the detector and the level, says why each, and puts them all in the bag in one press. Typing \"hole\" or \"stain\" works as well.",
    "Shows the whole wall for any day: what is home, how many copies, and the day a missing thing is back.",
    "Keeps to open days: things are fetched and returned only when somebody is there, and a returned thing goes out again on the next open day, after it was looked over.",
    "Finds one day for everything in the bag, and one press moves to it when something is out.",
    "Lets the thing that is wanted back first set the last day for all of them, and says which one that is.",
    "Counts what a card carries at once, and lets nothing else go while one thing is late: no new hold, and no picking up of an old one.",
    "Adds up what is paid at the counter: a year's card, what gets used up, late days.",
    "Renews from the old date by the rules, or says why not: somebody asked for it, it was renewed enough, or it is late already.",
    "Handles late: what it costs so far, that it costs nothing if it comes on the next open day, and a promised day the next person hears of.",
    "Takes a report of what broke. The thing stays off the wall, and late days stop counting.",
    "Lets people take a thing down and hang it back themselves, only while the shed is open.",
  ],
  states: [
    { state: "Another day", moves: "Things lift off their hooks and leave the outline, or drop back onto it", timing: "300ms" },
    { state: "A job or a search", moves: "What it doesn't take fades into the board", timing: "300ms" },
    { state: "In the bag", moves: "The thing leaves the wall, and its outline turns blue", timing: "300ms" },
    { state: "Reading the book", moves: "An empty board with its labels", timing: "until it is read" },
    { state: "Late", moves: "The stamp on the slip is red", timing: "at once" },
    { state: "Reduced motion", moves: "Things are there or not there", timing: "0ms" },
  ],
  worksWith: [
    { slug: "opening-hours", title: "Opening Hours", note: "Installed with it. Whether the shed is open, and every rule that hangs on it." },
    { slug: "add-to-calendar", title: "Add to Calendar", note: "Installed with it. One entry to fetch things and one to bring them back." },
    { slug: "chip-group", title: "Chip Group", note: "Installed with it. The jobs." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. Letting go of something on hold." },
    { slug: "stamp", title: "Stamp", note: "Stamping a slip by hand, for the person at the counter." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every hook is a button that says the thing and whether it is on the hook, in the bag, or the day it is back. The outline is never the only sign: a label under it says the same in words.",
        "A slip's sentence takes focus after its buttons did something, because the button may be gone. Things that stand in the way of a hold take focus when it is pressed.",
      ],
    },
    {
      title: "Your own things",
      paragraphs: [
        "A thing picks one of the drawings in things.tsx by `art`. Add your own there: draw it with fills and strokes only, and the outline paints itself from the same shapes.",
        "Write the longest loan, the copies and what it is like to carry. The last one saves the most phone calls.",
      ],
    },
    {
      title: "Rules worth checking on your server",
      paragraphs: [
        "Run `latestReturn()` again where the hold is written, and reject with an Error when a thing went. Late days are worked out from the clock of the library, so keep `timeZone` right.",
        "A card number and an address are a weak pair. Send a link by email instead when the card shows more than loans.",
      ],
    },
  ],
  whenToUse: ["Things that come back: a few copies of each, picked up and returned at a counter.", "People know the job better than the name of the tool."],
  whenNotToUse: ["Things that are sold: start from [Product Catalog](/docs/template-product-catalog).", "Rooms and nights: [Guesthouse](/docs/template-guesthouse)."],
};

export default meta;
