import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "date-reel",
  title: "Date Reel",
  description:
    "Pick a moment on turning drums, like setting an alarm on a phone. Day, hour, minute and AM/PM (or month, date and year, or the time alone) each sit on a curved reel you drag, flick, scroll, tap or turn with the keys, and every reel comes to rest on an entry inside the lens. A line above says the moment in words as the reels move, preset chips send them all to a saved moment, and a confirm button, if you want one, shows its own pending, done and failed states.",
  section: "Components",
  category: "Forms",
  usedFor: ["Scheduling a drop-off, a reminder or a delivery slot on a phone", "A birthday or start date that is quicker to turn to than to type", "A time of day for settings such as quiet hours or an alarm"],
  examples: [
    { title: "Date Reel", controls: ["Booking", "Goes through Fails", "Last change"], registry: ["date-reel", "segmented-control"] },
    { title: "Date only and time only", controls: [], registry: ["date-reel"] },
  ],
  registry: ["date-reel"],
  props: [
    {
      rows: [
        { name: "mode", type: "\"datetime\" | \"date\" | \"time\"", default: "\"datetime\"", description: "The reels shown: day, hour, minute and AM/PM; month, date and year; or the time alone." },
        { name: "value / defaultValue", type: "Date", description: "The chosen moment. A new value from outside turns every reel to it by the shorter way. Pass a fixed defaultValue so the server and the browser draw the same reels." },
        { name: "onChange", type: "(value: Date) => void", description: "Called once the reels settle on a different moment; never on every frame of a spin." },
        { name: "today", type: "Date", default: "day of the first value", description: "The reference day for Today, Tomorrow and \"in 5 days\" on the reels and in the read-back line. Set it to the real day after mount in an app." },
        { name: "minDate / maxDate", type: "Date", default: "a week back, 180 days on", description: "First and last day on the reels. A drag past either end gives a little and springs back. In date mode the defaults are 120 years back and 5 years on." },
        { name: "minuteStep", type: "1 | 5 | 10 | 15 | 30", default: "15", description: "How many minutes apart the minute reel's entries are." },
        { name: "hourCycle", type: "12 | 24", default: "the locale's clock", description: "12 adds an AM/PM reel." },
        { name: "locale", type: "string", default: "\"en-US\"", description: "BCP 47 language tag; Intl formats the names of days and months, times, the AM/PM words and the relative words." },
        { name: "presets", type: "{ label: string; value: Date | ((referenceDay: Date) => Date) }[]", description: "Quick picks under the reels. A press spins every reel to it, one after another; the one matching the value shows pressed." },
        { name: "title", type: "string", description: "Small heading over the read-back line." },
        { name: "onConfirm", type: "(value: Date) => void | Promise<void>", description: "Shows a confirm button. While the promise runs it shows a spinner; then its label reads done or failed until the value changes. The button keeps one width through every state." },
        { name: "labels", type: "DateReelLabels", description: "Words for other languages: the reel names, the \"at\" between day and time, the quick picks group and the four confirm states." },
        { name: "label", type: "string", default: "\"Date and time\"", description: "Accessible name of the whole picker." },
      ],
    },
  ],
  handles: [
    "Every reel is one spring: a flick lands on the entry its speed carries it to, a tap turns the tapped entry into the lens, and a second key press during a spin extends it rather than restarting",
    "Hours, minutes, months and dates go round and round; days and years stop at the range with a rubber-band stretch",
    "A date the month does not have (April 31) is drawn faded, and once the reels stop the date reel rolls back to that month's final day on its own",
    "The read-back line follows the entry in the lens while you turn; onChange and the screen reader hear only the moment you stop on",
    "Each reel repaints eleven recycled entries from its spring, so a range of years costs the same as a week, and nothing runs once every reel is still",
    "Wheel and trackpad scroll only turn the reel under the pointer; a vertical swipe on a reel turns it instead of scrolling the page",
  ],
  states: [
    { state: "Drag / flick", moves: "The reel follows the hand, then glides and settles on the nearest entry", timing: "spring" },
    { state: "Quick pick", moves: "Reels spin to the preset one after another", timing: "70ms apart, spring" },
    { state: "Past an end", moves: "The reel stretches with resistance and springs back", timing: "spring" },
    { state: "Confirm", moves: "Spinner and sweep while pending, then the done or failed label in the same width", timing: "until the value changes" },
    { state: "Reduced motion", moves: "Keys, taps, presets and flicks land at once; a drag still follows the hand", timing: "instant" },
  ],
  worksWith: [
    { slug: "date-picker", title: "Date Picker", note: "Typing a date or picking it on a month calendar." },
    { slug: "time-picker", title: "Time Picker", note: "A typed time field with scrolling columns in a popover." },
    { slug: "time-slots", title: "Time Slots", note: "Free slots from a calendar instead of any moment." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The whole picker is a group with your label, and every reel is a spinbutton named after what it sets, whose spoken value reads such as \"Friday, April 16, 2027\". Arrow Up turns to the next entry and Arrow Down to the one before, Page Up and Page Down take a bigger step (a week of days, a quarter of the clock, 15 minutes, ten years), Home and End go to the first and last entry, Arrow Left and Right move between reels, and typing jumps to the first entry that starts with what you typed (\"7\", \"45\", \"p\", \"au\").",
        "Entries on the reels and the read-back line are hidden from screen readers so a spin does not flood them; a polite status line says the whole moment once the reels stop after your own change, and reports the outcome of confirming. Keyboard focus draws the ring around the reel and colours its centred entry; quick picks are toggle buttons with aria-pressed.",
      ],
    },
  ],
  whenToUse: ["Picking a moment is the task itself and it happens on a phone: a drop-off slot, a reminder, a send time.", "A date far from today that is faster to turn to than to page through on a calendar, such as a birthday."],
  whenNotToUse: ["A month view or a typed date suits the task better: use [Date Picker](/docs/date-picker).", "Only certain slots are free: use [Time Slots](/docs/time-slots)."],
};

export default meta;
