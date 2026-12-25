import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-fitness-studio",
  title: "Fitness Studio",
  description:
    "The website of a neighbourhood studio where the timetable is a wall of photocopied papers. Every paper is a class, every tab along its foot is a place, and taking a spot is tearing one off: pull it and it stretches, rips and comes away. With no tabs left you write your name underneath in pencil, and you are in when somebody sticks one back. Mark the parts of your week that are free and the rest of the wall folds up. A pass is a card with a hole for every class, bought in the same step as the first spot. Giving a place back is free until a set number of hours before, and later too when somebody is waiting.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A gym, yoga, pilates, boxing or dance studio with a weekly timetable", "Pottery, language or cooking classes with a few places each", "Any small place that sells class passes and keeps a waiting list", "The page members open to see, move or cancel what they booked"],
  examples: [
    { title: "Fitness studio", controls: [], registry: ["template-fitness-studio"] },
    { title: "A regular", controls: [], registry: ["template-fitness-studio"] },
    { title: "Six reformers", controls: [], registry: ["template-fitness-studio"] },
  ],
  registry: ["template-fitness-studio"],
  props: [
    {
      rows: [
        { name: "studio", type: "Studio", default: "a made-up studio in Toronto", description: "Everything on the wall: name, headline, time zone, 12 or 24-hour clock, classes with their paper colour and picture, the weekly timetable, parts of the day, passes, rules, coaches, closures and questions." },
        { name: "api", type: "StudioApi", default: "a made-up front desk", description: "week() returns how full each class is; buy(), take(), wait() and cancel() do the rest, and cancel() is told whether somebody on the list takes the place. Any of them can reject with an Error, whose message is shown; the places are then counted again. wait() may also return a `moved` promise that resolves when a place came free." },
        { name: "defaultMember", type: "Member | (now) => Member", description: "Somebody who is signed in: name, passes and the spots they have or wait for." },
        { name: "defaultFree", type: "string[]", default: "[] (any time)", description: "Parts of the week that are free, such as \"mon-eve\": a weekday and the id of a part of the day." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "fitness-studio-data.ts", description: "STUDIO, REFORMER, their types and the demo desk. fitness-studio-utils.ts holds the rules without React: who can still get in, which pass pays, what a cancellation costs. flyer.tsx draws the papers, tabs and cards." },
      ],
    },
  ],
  handles: [
    "Puts the next class that fits, with a place left, at the top as one big paper, and walks on through two weeks.",
    "Filters by when somebody is free, not by what the studio offers: a planner of days and parts of the day, with quick choices.",
    "Books in one press with a pass, or asks for one first and takes the spot in the same step. A torn tab goes back if nothing is bought.",
    "Keeps a waiting list in order until a set time before the class. Nothing is spent until a place comes free, and a class held for the list cannot be spent twice. When the list closes, the class it held is free again.",
    "Uses the right pass: one without a count first, then the one that runs out soonest, and never one that ends before the class.",
    "Says what giving a place back costs before it is done: free, late but passed on to somebody who can still be called, or used up.",
    "Refuses two classes that overlap and names the one in the way. When somebody was quicker it says so and counts again.",
  ],
  states: [
    { state: "Pull a tab", moves: "It stretches, rips past a point and follows the hand; let go early and it springs back", timing: "with the pointer" },
    { state: "Tab torn", moves: "The scrap drops away and its place stays ragged", timing: "380ms" },
    { state: "Another class on top", moves: "The next paper is pinned up", timing: "420ms" },
    { state: "Off the waiting list", moves: "The pencil line turns into a tab in your pocket, and it is announced", timing: "when it happens" },
    { state: "Not counted yet, or not reachable", moves: "Papers stay up without numbers and offer no place, with Count again", timing: "at once" },
    { state: "Reduced motion", moves: "Tabs come off without falling", timing: "0ms" },
  ],
  worksWith: [
    { slug: "responsive-dialog", title: "Responsive Dialog", note: "Installed with it. A paper held up close." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. What giving a place back costs." },
    { slug: "radio-group", title: "Radio Group", note: "Installed with it. The passes." },
    { slug: "week-rail", title: "Week Rail", note: "A row of days with progress, for the member's own app." },
    { slug: "take-a-number", title: "Take a Number", note: "Another queue made of paper." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Tearing is an extra. The tabs are hidden from assistive technology and each paper has a button that does the same, so everything works from the keyboard. On a touch screen a tab tears sideways and up and down still scrolls the page.",
        "The planner is one Tab stop with arrow keys. The papers on the wall read the class, day, time, coach and places left.",
      ],
    },
    {
      title: "Your own studio",
      paragraphs: [
        "`rules` sets the free cancellation and when the waiting list closes. A class can have fewer places on one day with `places` in the timetable. `parts` are the rows of the planner. Papers come in five colours and five pictures; add your own in `flyer.tsx`.",
        "Send counts from `week()`, never names: the pencil list shows other people as a scribble.",
      ],
    },
  ],
  whenToUse: ["Classes that repeat every week with a few places each.", "Visitors who start from when they are free rather than from what is on."],
  whenNotToUse: ["One person with one customer at a time: start from [Clinic Booking](/docs/template-clinic-booking).", "Only a time to pick: use [Time Slots](/docs/time-slots)."],
};

export default meta;
