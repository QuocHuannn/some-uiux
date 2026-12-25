import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-notary-office",
  title: "Notary Office",
  description: "The site of a small notary, where you read the last page first. Somebody was told to get a paper notarized and doesn’t know what that means. They say it in their own words and see the signature page of that paper: a line and a “sign here” tab for everybody who has to be there, a list for each of them, and a date line that is the calendar. Every thing that is ready lifts one more piece of the dry seal out of the paper. The cost is added up line by line, public fees and rules carry their source, and changing who witnesses changes which times are free.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A notary, conveyancer or commissioner of oaths with a small office",
    "Any appointment several people have to come to, each with their own papers",
    "A clear answer to “what do I bring and what will it cost”",
    "The page a “see you tomorrow” message links to"
  ],
  examples: [
    {
      title: "Notary Office",
      controls: [],
      registry: [
        "template-notary-office"
      ]
    },
    {
      title: "Two wills, one table",
      controls: [],
      registry: [
        "template-notary-office"
      ]
    },
    {
      title: "Saturdays in Dawson Creek",
      controls: [],
      registry: [
        "template-notary-office"
      ]
    }
  ],
  registry: [
    "template-notary-office"
  ],
  props: [
    {
      rows: [
        {
          name: "office",
          type: "Office",
          default: "a made-up notary in Creston, British Columbia",
          description: "Everything on the page: `acts` with their signers, questions, fees, waiting days and rules, `hours`, `holidays`, the second witness in `staff`, `taxes`, and `sources` the rules and fees point to by id. Money is in cents before tax."
        },
        {
          name: "getDiary",
          type: "(from, to) => Promise<Busy[]>",
          default: "a made-up diary",
          description: "What is taken between two days, for the notary or for the second witness. A rejection shows a message with Try again. Read again after a refused booking."
        },
        {
          name: "onBook",
          type: "(request) => Promise<string>",
          description: "Books the time, sends the confirmation the page speaks of, and returns its reference. Reject with an Error when it has gone: names, email and note stay, and the page asks for another time."
        },
        {
          name: "onMove / onCancel",
          type: "(visit, to) => Promise<void> / (visit) => Promise<void>",
          description: "Changes a visit. A rejection leaves the old time standing and says so."
        },
        {
          name: "defaultAct / defaultAnswers",
          type: "string / Answers",
          default: "the first paper / its first options",
          description: "What is open first."
        },
        {
          name: "defaultReady",
          type: "string[]",
          description: "Things that are ready already, as \"you.id\" for what is shared between papers, or \"will.you.list\"."
        },
        {
          name: "defaultVisit",
          type: "Visit",
          description: "Opens on a visit that is booked, as from a link in a message."
        },
        {
          name: "storageKey",
          type: "string | null",
          default: "\"su:notary-office\"",
          description: "Where answers, names and ticks are kept in this browser. Null keeps nothing."
        },
        {
          name: "now",
          type: "Date",
          default: "the visitor’s clock, after mount",
          description: "Freezes the clock, for tests and screenshots."
        },
        {
          name: "theme / className",
          type: "\"auto\" | \"light\" | \"dark\" / string",
          default: "\"auto\" / -",
          description: "Follows the host page’s theme, or keeps one. Classes for the page root."
        },
        {
          name: "Data",
          type: "notary-office-data.ts",
          description: "OFFICE, each paper on its own (CONSENT, POWER, WILL, OATH, COPY, HOME), SOURCES and HOLIDAYS. notary-office-utils.ts holds who comes, the bill, the tax and the free times without React; seal.tsx the seal."
        }
      ]
    }
  ],
  handles: [
    "Finds the paper from a sentence somebody would say, and changes the signature lines, the lists, the minutes and the price with every answer.",
    "Keeps what is ready in the browser, follows a second tab, and ticks shared things such as ID once for every paper.",
    "Leaves things only some people have out of the count, so the seal can be finished without them.",
    "Offers only starts that fit before lunch and closing time, after the days the office needs to write it, and while the second witness is in. It says which times came off because of the witness, and how to get them back.",
    "Works back from the day the paper is needed: later days leave the calendar, and it says so when even the first day is too late.",
    "Copies the free times of a day as a message, to ask the others before anything is booked.",
    "Adds up fee, GST, PST and public fees to the cent, with GST on title searches and not on registration, with property transfer tax by its brackets and the first home exemption with its sliding end. What is paid to somebody else later stands apart and out of the total.",
    "Says no where the law does: a will in which somebody waits past 25 for their share is sent to a lawyer.",
    "Notices when a time that was picked no longer fits, after an answer or the diary changed, and keeps the form.",
    "Writes a message for each person who comes along, with the time, the address and what that person brings.",
    "Moves or cancels a visit, and says afterwards what is still missing from the list."
  ],
  states: [
    {
      state: "A thing is ready",
      moves: "Its piece of the seal comes up out of the paper",
      timing: "500ms fade"
    },
    {
      state: "Another answer",
      moves: "Lines, tabs, lists, price and free times change together",
      timing: "at once"
    },
    {
      state: "Day and time picked",
      moves: "The date line is written out in blue",
      timing: "at once"
    },
    {
      state: "Reduced motion",
      moves: "The seal changes without the fade",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "calendar",
      title: "Calendar",
      note: "Installed with it. The days with a free start."
    },
    {
      slug: "checkbox",
      title: "Checkbox",
      note: "Installed with it. What each person brings."
    },
    {
      slug: "add-to-calendar",
      title: "Add to Calendar",
      note: "Installed with it. The visit, with everybody’s list in the notes."
    },
    {
      slug: "opening-hours",
      title: "Opening Hours",
      note: "Installed with it. Office hours and holidays."
    },
    {
      slug: "signature-pad",
      title: "Signature Pad",
      note: "For papers that may be signed on a screen. These may not."
    }
  ],
  notes: [
    {
      title: "General information, not legal advice",
      paragraphs: [
        "The rules in the default data are British Columbia’s, read at their source on 25 December 2026: who witnesses a will or an enduring power of attorney, what a notary may write, the Wills Registry and land title fees, property transfer tax, and GST and PST on a notary’s bill. The holidays are the province’s own list for 2027, plus this office’s days around Christmas. They change. Read them again before you publish, and change `checked` when you do.",
        "Office fees, waiting days, two pieces of ID and the ten minutes alone with the client are this office’s own, and the page says so."
      ]
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The seal and the empty signature lines are decorative. How much is ready stands in a sentence next to the seal and is announced when it changes. Each list is named after the person who brings those things.",
        "Picking a time, booking, moving and cancelling move focus to the sentence that says what happened. Errors move it to the field."
      ]
    },
    {
      title: "Another country, another paper",
      paragraphs: [
        "An act is data: signers, questions, fees and rules. An option can add signers, things to bring, minutes, money or a refusal. A signer can appear only for some answers (`only`) or sign on another day (`laterIf`). Fees by the piece use `each` and `times`.",
        "Headings use Copperplate, which macOS has and Office installs on Windows; set `--su-display` for a font of your own."
      ]
    }
  ],
  whenToUse: [
    "People have to come together, each with something in their hands.",
    "The price has parts that aren’t yours, and people ask which."
  ],
  whenNotToUse: [
    "One person and one kind of visit: start from [Clinic Booking](/docs/template-clinic-booking).",
    "Signing on a screen."
  ]
};

export default meta;
