import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "digital-clock",
  title: "Digital Clock",
  description:
    "The time on seven-segment digits: faint unlit segments, a blinking colon, any time zone, 24 or 12 hours with an AM/PM mark, seconds or not. Ticks on the second only while visible, reads the minute to screen readers, and shows a fixed time when given one.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Local time for people spread across zones: support rotas, on-call screens, team pages",
    "Wall displays and kiosks (an operations room, a studio, a front desk) where time is read from across the room",
    "Showing a scheduled time in a hardware look: a cut-off, a departure, a store opening",
  ],
  examples: [
    { title: "Digital clock", controls: ["Format", "24 h 12 h", "Display", "Seconds Slant"], registry: ["digital-clock", "segmented-control", "switch"] },
    { title: "Team clocks", controls: [], registry: ["digital-clock"] },
  ],
  registry: ["digital-clock"],
  props: [
    {
      rows: [
        { name: "timeZone", type: "string", default: "device zone", description: "IANA zone name, e.g. \"Europe/Lisbon\"." },
        { name: "hour12", type: "boolean", default: "false", description: "12 hours: a blank leading digit before 10 and AM or PM beside the digits." },
        { name: "showSeconds", type: "boolean", default: "true", description: "Adds the seconds pair." },
        { name: "blink", type: "boolean", default: "true", description: "The colons blink once a second (never with a fixed value or reduced motion)." },
        { name: "slant", type: "boolean", default: "true", description: "Leans the digits 6° like an LED display." },
        { name: "value", type: "Date", description: "Shows this time instead of the current one; it does not tick." },
        { name: "label", type: "string", description: "Read before the time, e.g. a city: \"Denver, 7:05 AM\"." },
        { name: "className / style", type: "string / CSSProperties", description: "Font size sets the digit height and colour the lit segments." },
      ],
    },
  ],
  handles: [
    "Ticks on the second boundary, so the seconds change together with the device clock, not up to a second late",
    "Stops ticking offscreen and in a hidden tab, and reads the clock again when it returns: never a stale time",
    "Unlit segments stay faint, like real glass, and lit ones fade in over 90ms when a digit changes",
    "Before hydration every segment is unlit instead of a fake 00:00, so the server markup is honest and matches",
    "Screen readers read a <time> to the minute; nothing is announced every second",
  ],
  states: [
    { state: "Before hydration", moves: "All segments unlit", timing: "until mounted" },
    { state: "Tick", moves: "Changed segments fade on or off", timing: "90ms" },
    { state: "Colon", moves: "Blinks on the half second", timing: "1s" },
    { state: "Offscreen / hidden tab", moves: "Not ticking; colon paused", timing: "instant" },
    { state: "Fixed value", moves: "Still digits, colon steady", timing: "none" },
    { state: "Reduced motion", moves: "Digits swap without a fade; colon steady", timing: "instant" },
  ],
  worksWith: [
    { slug: "countdown", title: "Countdown", note: "Time left to a moment rather than the time now." },
    { slug: "timezone-picker", title: "Timezone Picker", note: "Let people choose the zone the clock follows." },
    { slug: "led-matrix", title: "LED Matrix", note: "Scrolling text and patterns in the same hardware mood." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The segments are decorative; a visually hidden <time> carries the time to the minute, with the label first (\"Lisbon, 14:05\"). It is not a live region, so a screen reader hears the time when it reaches the clock rather than every second.",
        "Unlit segments sit at 12% opacity: they give the display its shape but never form a second, readable digit.",
      ],
    },
    {
      title: "Server rendering",
      paragraphs: [
        "The current time is only read after mount, so static pages and the server never print a time that is wrong by the time it loads. Pass `value` for a time known on the server, such as a scheduled departure.",
      ],
    },
  ],
  whenToUse: ["The time itself is the content, or a hardware look suits the surface: rotas, wall screens, a mood piece."],
  whenNotToUse: [
    "A timestamp inside text or a table: format it as text, which reads and translates better.",
    "Time left before something happens: use [Countdown](/docs/countdown).",
  ],
};

export default meta;
