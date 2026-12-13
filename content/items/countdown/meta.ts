import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "countdown",
  title: "Countdown",
  description: "Time left until a moment, split into days, hours, minutes and seconds. Only the digit that changes animates, so the figure stays calm and simply ticks. Choose a rolling digit or a split-flap flip.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Launch day timer",
    "Waitlist closing",
    "Sale ending",
    "Event starting"
  ],
  examples: [
    { title: "Countdown", controls: ["Variant", "Separators", "Captions"], registry: ["countdown"] },
    { title: "Minute rollover", controls: [], registry: ["countdown"] },
    { title: "Minute rollover, flip", controls: [], registry: ["countdown"] },
    { title: "Sizes and units", controls: [], registry: ["countdown"] }
  ],
  registry: ["countdown"],
  props: [
    {
      rows: [
        { name: "to", type: "Date | number", default: "required", description: "The target moment, as a Date or epoch milliseconds." },
        { name: "units", type: "(\"days\" | \"hours\" | \"minutes\" | \"seconds\")[]", default: "all four", description: "The units shown. The largest absorbs everything above it, so without days three days reads as 72 hours." },
        { name: "variant", type: "\"roll\" | \"flip\"", default: "\"roll\"", description: "roll: the old digit drops out and the new one drops in from above. flip: a split-flap, the top half folds over the bottom." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\" | \"display\"", default: "\"md\"", description: "Digit size. lg and display scale down in a narrow window; display is meant for a hero." },
        { name: "labels", type: "boolean | Partial<Record<unit, string>>", default: "true", description: "A caption under each unit: the default names, your own words, or none." },
        { name: "separators", type: "boolean", default: "false", description: "Puts a colon between units." },
        { name: "onDone", type: "() => void", description: "Called once when it reaches zero, or on mount if the moment is already past." },
        { name: "now", type: "number", description: "A frozen clock in ms for tests and screenshots; otherwise the visitor's clock is used." },
        { name: "placeholder", type: "string", default: "\"--\"", description: "Shown until the browser clock is read, so server and client render the same." },
        { name: "className", type: "string", description: "Classes on the root." },
        { name: "Accessibility", type: "-", description: "The root has role timer and speaks the time left to the minute, not every second tick." }
      ]
    }
  ],
  handles: [
    "Counts down to a date in any mix of days, hours, minutes and seconds, the largest unit taking what is above it.",
    "Animates only the digit that changes, with carries rippling in from the right, as a roll or a flip.",
    "Waits for the browser clock before showing numbers, so server and client never disagree, while holding the final space.",
    "Gives every digit a fixed box so nothing shifts as it ticks.",
    "Is announced as a timer to the minute rather than on every second.",
    "Calls onDone once when the time is up."
  ],
  states: [
    { state: "First render", moves: "A dash holds each digit until the clock is read", timing: "none" },
    { state: "Roll", moves: "The old digit drops 8px out, the new one drops in from above", timing: "180ms ease out, up to 40ms after the digit to its right" },
    { state: "Flip", moves: "The top half folds down, then the new lower half settles", timing: "120ms + 120ms ease out, up to 40ms behind" },
    { state: "Time up", moves: "Digits rest at zero and onDone runs", timing: "none" },
    { state: "Reduced motion", moves: "Digits change without movement", timing: "0ms" }
  ],
  worksWith: [
    { slug: "animated-number", title: "Animated Number", note: "For a value driven by data instead of the clock." },
    { slug: "announcement-bar", title: "Announcement Bar", note: "Put the time left next to a site-wide notice." }
  ],
  notes: [],
  whenToUse: [
    "Days, hours, minutes and seconds to a launch, a deadline or the end of a sale, where seeing the digit move matters."
  ],
  whenNotToUse: [
    "A number that changes with data, not time: use [Animated Number](/docs/animated-number).",
    "A short expiry line inside a banner: use [Announcement Bar](/docs/announcement-bar)."
  ]
};

export default meta;
