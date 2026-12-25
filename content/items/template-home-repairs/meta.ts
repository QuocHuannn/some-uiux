import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-home-repairs",
  title: "Home Repairs",
  description:
    "The site of a small repair crew, where the bucket is the calendar. Somebody stands in front of a drip and taps along with it; the page counts, says how long the bucket lasts, and marks on its side the visits that come before it is full. A few questions about what is wrong narrow a price range, and each one says how much it is worth. Photos go along, a visit is a real arrival window that knows the trade's hours, holidays and long jobs, and it can be moved or cancelled by the terms. What to do right now stands on the page in plain steps, with the right number to ring.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A plumber, roofer, joiner or electrician with a few people and a van", "A repair service that wants to say a price before the visit", "Booking arrival windows with limited crews", "The page a \"we're coming tomorrow\" message links to"],
  examples: [
    { title: "Home Repairs", controls: [], registry: ["template-home-repairs"] },
    { title: "Rain through the roof", controls: [], registry: ["template-home-repairs"] },
    { title: "The evening before", controls: [], registry: ["template-home-repairs"] },
  ],
  registry: ["template-home-repairs"],
  props: [
    {
      rows: [
        { name: "crew", type: "Crew", default: "three made-up plumbers in North Shields", description: "Everything on the page: `problems` with their questions, minutes and parts, `rates`, `windows` and how many crews go out, `cancel` terms, the `area` by postcode, `urgent` steps, and `scene` (\"pipe\" or \"ceiling\"). Money is in cents, tax included." },
        { name: "getDiary", type: "(from) => Promise<DiarySlot[]>", default: "a made-up diary", description: "Arrival windows from an ISO day on, with crews left in each. A rejection shows a message with Try again. Read again after a refused booking." },
        { name: "onBook", type: "(request) => Promise<string>", description: "Books the visit and returns its reference. Reject with an Error when the time has gone: the form stays, and asks for another time." },
        { name: "onMove / onCancel", type: "(visit, to) => Promise<void> / (visit) => Promise<void>", description: "Changes a visit. A rejection leaves the old time standing and says so." },
        { name: "onPhoto", type: "(file, onProgress) => Promise<void>", description: "Sends one picture, reporting 0 to 1. Reject to offer a retry on that picture." },
        { name: "defaultProblem / defaultDrip", type: "string / Drip", default: "the one that drips / a guess", description: "What is open first, and a drip that was counted already." },
        { name: "defaultVisit", type: "Visit", description: "Opens on a visit that is booked, as from a link in a message." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "home-repairs-data.ts", description: "CREW, its types and the demo diary. home-repairs-utils.ts holds prices, the bucket and the dates without React; bucket.tsx the drawing." },
      ],
    },
  ],
  handles: [
    "Counts a drip from taps on a button, by finger, mouse or keyboard. It takes the middle of the last gaps, so one late press does not matter, and a typed number works as well.",
    "Turns the count into litres, the hour the bucket is full, and how often it has to be emptied before each visit.",
    "Knows when it is no longer a drip: a bucket that fills within three hours gets the first emergency step and the phone number, or, at an hour when nobody picks up, the steps to follow until somebody does. A saucepan that is too small gets the advice to use a bucket.",
    "Works out a price range from minutes and parts over every way the open questions can go. An answer never widens it, \"I don't know\" is a real answer, and the lines add up to the total.",
    "Says no where the job is somebody else's: gas, a blocked sewer, a house too high for the ladder.",
    "Offers arrival windows by crew, on the trade's clock: closed holidays, windows that start too soon, afternoons that are too short for a long job, and working days for a part to arrive.",
    "Takes up to six photos with a preview, progress and a retry for each, turns away what is not a picture or too large, and says by when somebody has looked at them.",
    "Checks the postcode before anything is sent, and keeps the form when a time has gone meanwhile.",
    "Moves or cancels for nothing until a set hour the day before, and names the fee before you press after that. A visit that is already inside that time says so before it is booked.",
    "Says who picks up the phone at this hour and what coming out would cost.",
  ],
  states: [
    { state: "A drip", moves: "A drop swells at the joint, falls to the water and leaves a ring, at the counted pace", timing: "60 seconds over the count" },
    { state: "Tapping", moves: "A drop falls with every press, and only then", timing: "380ms" },
    { state: "Another visit or bucket", moves: "The water stands where it will be when the crew comes", timing: "at once" },
    { state: "Running", moves: "A steady stream and a full bucket, with the first steps under it", timing: "at once" },
    { state: "An answer", moves: "The stretch of pipe on the price scale gets shorter", timing: "420ms" },
    { state: "Reduced motion", moves: "One still drop; the count and the lines are the same", timing: "0ms" },
  ],
  worksWith: [
    { slug: "attachment-fill", title: "Attachment Fill", note: "Installed with it. Photos that fill with colour as they go up." },
    { slug: "opening-hours", title: "Opening Hours", note: "Installed with it. Office hours, holidays and who is on call." },
    { slug: "add-to-calendar", title: "Add to Calendar", note: "Installed with it. The arrival window, with a reminder." },
    { slug: "phone-input", title: "Phone Input", note: "Installed with it. The number the crew rings when it sets off." },
    { slug: "time-slots", title: "Time Slots", note: "Exact times of one day, for a workshop people come to." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawing is decorative: how long the bucket lasts and what is in it when the crew comes stand in a sentence under it, and the lines on its side are a list. The tap button counts Enter and Space as well.",
        "Errors move focus to the field. Booking, moving and cancelling move it to the sentence that says what happened.",
      ],
    },
    {
      title: "The advice on the page",
      paragraphs: [
        "The emergency steps follow public advice for the UK and Ireland (water companies and WaterSafe for a burst pipe, Northern Gas Networks for a smell of gas, Electrical Safety First for water near electrics), and the emergency numbers are real. Check both for the country you work in before you publish, and keep the steps short enough to read with wet hands.",
        "A drop counts as a quarter of a millilitre, the figure the US Geological Survey works with. Real ones are between a fifth and a third, which is why the page says \"about\".",
      ],
    },
    {
      title: "Your own trade",
      paragraphs: [
        "Give each problem the minutes and parts it takes when nothing is known, then what each answer adds. Use times from your last ten jobs; the page only adds them up. A trade without a drip can leave `drips` off its problems and replace the drawing in bucket.tsx.",
        "Headings use DIN Alternate or Bahnschrift, which macOS and Windows have; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["The price depends on things the customer can see.", "People arrive worried, on a phone, and need an order of steps."],
  whenNotToUse: ["Visits at an exact time in one place: start from [Clinic Booking](/docs/template-clinic-booking).", "Only a contact form."],
};

export default meta;
