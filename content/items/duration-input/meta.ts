import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "duration-input",
  title: "Duration Input",
  description:
    "A length of time in segments you type, step or write in shorthand. Pick any run of units (days, hours, minutes, seconds, milliseconds); typing “90m” or “1h30m” into the first segment sets the whole length as shorthand, and pasting 1:30, 1.5h, 2 days 3 hours or PT1H30M fills every segment. The value is read back in words, lengths outside min and max are flagged with the reason, and the form gets milliseconds.",
  section: "Components",
  category: "Forms",
  usedFor: ["Timeouts, retries and cooldowns in job and agent settings", "Retention, expiry and session lengths", "Debounce and polling intervals"],
  examples: [
    { title: "Duration Input", controls: [], registry: ["duration-input"] },
    { title: "Shorthand and states", controls: ["Units", "h m · d h m · m s ms · w d", "State", "Default · Invalid · Read-only · Disabled"], registry: ["duration-input"] },
  ],
  registry: ["duration-input"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "number | null", default: "null", description: "Milliseconds; null while empty." },
        { name: "units", type: "DurationUnit[]", default: "[\"h\", \"m\"]", description: "Any run of w, d, h, m, s, ms, shown largest first. The largest takes any overflow (100 hours stays 100h without days)." },
        { name: "min / max", type: "number", default: "0 / -", description: "Shortest and longest, in ms. A typed length outside is kept and flagged (“Longest is 6 hours.”); the arrow keys stay inside." },
        { name: "presets", type: "number[]", description: "Chips under the field, in ms, written in the field's units." },
        { name: "readback / showIso", type: "boolean", default: "true / false", description: "The value in words under the field, and its ISO 8601 form beside them." },
        { name: "announce", type: "boolean", default: "true", description: "Reads out carries (“90 minutes is 1 hour 30 minutes”), pastes and presets." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "28, 32 or 36px, the same scale as Input." },
        { name: "disabled / readOnly / invalid", type: "boolean", description: "Dimmed; focusable but fixed; a red ring from outside." },
        { name: "id / name / aria-*", type: "string", description: "id goes on the first segment for FormField or <label for>; name submits the milliseconds." },
        { name: "parseDuration / spellDuration / formatDuration / toIsoDuration", type: "pure functions", description: "Read shorthand with a reason for every refusal; write a value in words, in short form and as ISO 8601." },
      ],
    },
  ],
  handles: [
    "Digits fill a segment and move on once no other digit could follow, as in the Time Picker; the first segment takes any number of digits and commits when you leave it.",
    "A unit letter (w, d, h, m, s) after digits turns the typing into shorthand that replaces the whole length: 45m, then 2h, makes 2h 45m. A letter on its own jumps to that segment.",
    "Overflow carries into the next unit up and is announced: 90m becomes 1h 30m, read out as “90 minutes is 1 hour 30 minutes”.",
    "Pasting reads 1h30m, 1h 30m, 1.5h, 90m, 90 (in the segment's unit), 1:30, 0:00:45.5, PT1H30M, P1DT2H and “2 hours and 5 minutes”, and refuses negatives, repeated units, months and years with the reason.",
    "Arrow Up and Down step a segment with carry and borrow (00:59 → 01:00), Page Up and Down by ten, Home and End to the segment's ends; steps stay inside min and max.",
    "Backspace empties a segment, steps back from an empty one, and empties the field once every segment is zero.",
    "Each segment is a native input with a numeric keyboard on phones.",
  ],
  states: [
    { state: "Empty", moves: "Every segment shows -- in muted ink; a hint under the field", timing: "none" },
    { state: "Segment focus", moves: "The segment takes a primary tint; the field shows its focus ring", timing: "120ms, ease out" },
    { state: "Out of range / bad paste", moves: "Red ring and the reason rises in under the field, announced", timing: "180ms, ease out" },
    { state: "Disabled / read-only", moves: "Dimmed and inert / focusable but unchanged", timing: "none" },
    { state: "Reduced motion", moves: "The reason appears without the rise", timing: "0ms" },
  ],
  worksWith: [
    { slug: "time-picker", title: "Time Picker", note: "Alternative: a time of day rather than a length of time." },
    { slug: "number-field", title: "Number Field", note: "Alternative: one number in one unit." },
    { slug: "form-field", title: "Form Field", note: "Gives it a label, a hint and an error line." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a group named by its label; each segment is a text input with role spinbutton, a name (Hours, Minutes…), its range and a value text (“1 hour”, “Empty”). The readback is tied to every segment with aria-describedby, so the whole length is read with each segment. Carries, pastes and presets are announced in a polite live region.",
      ],
    },
  ],
  whenToUse: ["Any setting that is a length of time and may need more than one unit."],
  whenNotToUse: ["A time of day: use the [Time Picker](/docs/time-picker).", "A length in a single fixed unit (minutes only): a [Number Field](/docs/number-field) with a suffix is simpler."],
};

export default meta;
