import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "points-boost",
  title: "Points Boost",
  description:
    "A callout for a time-limited points multiplier that informs without rushing. The multiplier sits in a tile beside what it applies to and when it runs, in the reader's own time zone: \"Starts Saturday at 9:00 AM\", \"Until 9:00 PM tonight, about 3 hours left\", \"Ended yesterday at 9:00 PM\". Nothing ticks by the second, nothing turns red or pulses. The words update each minute and at midnight, a start or an end while the page is open is read once, and one press dismisses it.",
  section: "Blocks",
  category: "Engagement",
  usedFor: ["Double-points weekends and event bonuses in learning, fitness or loyalty apps", "A scheduled bonus announced ahead of time", "A banner above a points history or levels page"],
  examples: [{ title: "Points Boost", controls: ["Clock", "Live Before During After"], registry: ["points-boost"] }],
  registry: ["points-boost"],
  props: [
    {
      title: "PointsBoost",
      rows: [
        { name: "multiplier", type: "number", default: "required", description: "2 reads ×2; 1.5 reads ×1.5." },
        { name: "title / description", type: "string / ReactNode", default: "required / -", description: "The boost's name and what it applies to." },
        { name: "start / end", type: "Date | string", description: "When it runs. Without them it is simply active, with no time line." },
        { name: "status", type: "\"scheduled\" | \"active\" | \"finished\"", description: "Overrides the status the times and the clock give." },
        { name: "action", type: "{ label, href?, onClick? }", description: "A button, or a link when `href` is set." },
        { name: "onDismiss", type: "() => void", description: "Shows a close button named \"Dismiss <title>\". When you unmount the boost, move focus somewhere stable (the example focuses its Show again button)." },
        { name: "timeZone", type: "string", default: "the reader's", description: "The IANA zone for times and day words." },
        { name: "now", type: "Date | number", default: "the real time", description: "A fixed clock for previews and tests. Left out, the time is read after mount and then on each minute." },
        { name: "announce", type: "boolean", default: "true", description: "Read a start (\"… has started: points count 2 times until 9:00 PM.\") or an end that happens while the page is open. Never on load." },
      ],
    },
    {
      title: "useMinuteClock(enabled?)",
      rows: [{ name: "returns", type: "number | null", description: "Milliseconds now: null on the server and the first render, then updated on each minute and when the tab becomes visible again." }],
    },
  ],
  handles: [
    "No false urgency: time left is rounded (\"about 3 hours left\", \"less than an hour left\") and changes once a minute at most. There are no seconds, no red, no pulsing and no \"hurry\" copy.",
    "Times are shown in the reader's own zone with a day word that rolls over at their midnight: today, tonight (from 6 PM), tomorrow, yesterday, a weekday within the week, or a date.",
    "The status follows the clock: a scheduled boost turns active at its start and finished at its end without a reload, and only those changes are read out.",
    "A finished boost goes grey and says that points earned during it are kept.",
    "The time is read after mount, so the server render matches; until then the time line keeps its height empty.",
  ],
  states: [
    { state: "Scheduled", moves: "Accent tile; \"Starts … at …\", and \"in about 5 hours\" within a day", timing: "—" },
    { state: "Starts while open", moves: "The tile pops once; the start is read politely", timing: "180ms" },
    { state: "Finished", moves: "The tile turns grey; \"Ended … at …\"", timing: "—" },
    { state: "Reduced motion", moves: "No pop", timing: "0ms" },
  ],
  worksWith: [
    { slug: "points-levels-timeline", title: "Points Levels Timeline", note: "The levels the boosted points count toward." },
    { slug: "countdown", title: "Countdown", note: "Only where a live countdown is the point, such as a launch; not for nudging people to earn points." },
  ],
  notes: [
    {
      title: "A boost is news, not a deadline",
      paragraphs: ["Say what counts extra and when, early enough that people can plan for it. Do not stack boosts to keep people anxious, do not show them only to some people at random, and never end one early. If you send reminders, send one, not a countdown."],
    },
  ],
  whenToUse: ["A real, time-limited multiplier that changes how points are earned.", "Announcing a bonus ahead of time."],
  whenNotToUse: ["Ongoing rules that never end: put them in the levels or help page.", "Sales and offers built to pressure: this block avoids that on purpose."],
};

export default meta;
