import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-job-board",
  title: "Job Board",
  description:
    "A job board for night work in one city, where every job is a strip of tape on the same clock. Read straight down to see who starts late, who finishes before the trams run and who pays for it, with the last tram and the sunrise as lines through the list. Two handles on that clock are the filter; jobs that miss by a little stay below with how much they miss by. The search lives in the address, a job opens beside the list (over it on a phone) with the shift hour by hour and the pay added up in the open, J and K step through, and an application keeps its draft through checks, a failed send and a job that closes.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A job board for one trade, one city or one kind of hours", "Shift work, seasonal work and rotas", "A careers site where hours decide before titles do", "Volunteer shifts and temporary staff"],
  examples: [
    { title: "Job Board", controls: [], registry: ["template-job-board"] },
    { title: "Early work on a coast, with near misses and a job that closes", controls: [], registry: ["template-job-board"] },
  ],
  registry: ["template-job-board"],
  props: [
    {
      rows: [
        { name: "board", type: "Board", default: "a made-up board for night work", description: "Everything on the page: name, headline, locale, currency, the clock (from, to and its marks), trades, areas, the jobs with hours, days, base pay and extras, the colour of the tape, when employers ring and how long a closed advert stays." },
        { name: "defaultSearch", type: "Partial<Search>", default: "none", description: "The search a visitor starts from when the address has none: { q, trades, area, from, until, pay, taught, view, sort }. Times are minutes on the board's clock." },
        { name: "defaultSaved", type: "string[]", default: "none", description: "Job ids saved on a first visit." },
        { name: "onSend", type: "(job, application, cv) => Promise<string>", description: "Sends an application and returns its reference. Reject with an Error to keep the form and show its message, or with JobClosedError(on, why) to show the closed state and keep the draft." },
        { name: "onWithdraw", type: "(job) => Promise<void>", description: "Takes an application back after the confirmation." },
        { name: "storageKey", type: "string | null", default: "from the board's name", description: "localStorage key for saved jobs, drafts and sent applications. Null keeps them in memory, and so does a browser that refuses to store." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "job-board-data.ts", description: "NIGHTWORK and its types. job-board-utils.ts holds the clock, the pay, the address and the drafts without React." },
      ],
    },
  ],
  handles: [
    "Draws every shift on one axis that runs past midnight, stripes the hours that pay extra, and hatches the hours you have ruled out.",
    "Counts pay one way for every job: base plus extras for the hours they cover, unpaid breaks left out, as an hour and as a week.",
    "Keeps the search and the open job in the address: a link opens the same list, Back closes the job however many you stepped through, and a link to a job that is gone says so.",
    "Shows near misses with the gap in words, such as Ends 30 min later than you want (up to an hour and a half, or a tenth of the pay), and offers what the board has without each filter when nothing fits.",
    "Steps through jobs with J and K or the arrows in the panel, saves with S, applies with A, closes with Escape and lists the keys with ?.",
    "Keeps a draft per job as you type, marks what is missing and goes to the first of it, survives a failed send, goes on sending if you look at another job, then shows the reference and lets you take the application back.",
    "Says when and why a job closed, keeps the advert and the draft's words, and lists the open jobs most like it.",
  ],
  states: [
    { state: "Move a handle on the clock", moves: "Hatching follows through every row and the list closes up", timing: "at once; the address a moment later" },
    { state: "Open a job", moves: "The list makes room and the bars keep their clock; under 1152px the job slides over the list", timing: "as Sheet" },
    { state: "Typing in the form", moves: "Saving, then Saved with the time", timing: "600ms after you stop" },
    { state: "Sending", moves: "The button spins; then the sent notice, or the reason above Try again", timing: "as it answers" },
    { state: "Job closed", moves: "Its tape turns to a dashed outline and it moves below the open ones", timing: "at once" },
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "Installed with it. The two handles on the clock." },
    { slug: "sheet", title: "Sheet", note: "Installed with it. The job over the list on small screens." },
    { slug: "save-state", title: "Save State", note: "Installed with it. What happened to the draft." },
    { slug: "keyboard-shortcuts", title: "Keyboard Shortcuts", note: "Installed with it. The list of keys behind ?." },
    { slug: "careers", title: "Careers", note: "One company's open roles inside a larger site." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The tape is decorative: each row also says its hours, days and pay in words. The clock's handles are two sliders that read times. Opening a job moves focus to its title, closing it returns to the row, and the single-key shortcuts never fire while you are in a field.",
        "Missing fields are counted in an alert, marked one by one, and the first takes the focus. Sending, saving and closing are all announced.",
      ],
    },
    {
      title: "Another clock",
      paragraphs: ["`axis` and `marks` set the clock, and `tape` its colour. The second example runs from two in the morning to six in the evening for boats and farms, with sunrise and the school bus as its lines."],
    },
  ],
  whenToUse: ["Hours, pay and place decide, and people compare many jobs quickly.", "Up to a few hundred jobs, filtered in the browser."],
  whenNotToUse: ["Office jobs that all run nine to five: the clock would say nothing. Use [Careers](/docs/careers).", "Assigning shifts to your own staff: use [Calendar App](/docs/template-calendar-app)."],
};

export default meta;
