import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "regex-input",
  title: "Regex Input",
  description:
    "A regular expression field with flag toggles that checks the pattern as you type, says what is wrong in plain words, warns about nested repetition that can hang, and tests it live against your own text with matches highlighted and capture groups listed. Matching runs in a worker that is stopped at a time limit, so a runaway pattern says it was stopped instead of freezing the page or reading as no match.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Filter, routing and moderation rules in admin tools",
    "Log search and field extraction in developer tools",
    "Validation patterns that someone types into a settings page",
  ],
  examples: [
    { title: "Regex Input", controls: ["Preset", "Order ids Errors Runaway Broken"], registry: ["regex-input"] },
    { title: "In a form field", controls: [], registry: ["regex-input", "form-field", "button"] },
  ],
  registry: ["regex-input"],
  props: [
    {
      title: "RegexInput",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string", description: "The pattern without slashes, controlled or not." },
        { name: "flags / defaultFlags / onFlagsChange", type: "string", description: "Flags such as \"im\". Unknown letters and repeats are dropped; u and v switch each other off." },
        { name: "availableFlags", type: "RegexFlag[]", default: "[\"i\", \"m\", \"s\", \"u\"]", description: "Toggles shown in the field. Pass [] to show the flags read-only. Matching always finds every match." },
        { name: "sample / defaultSample / onSampleChange", type: "string", description: "The test text, controlled or not." },
        { name: "showSample", type: "boolean", default: "true", description: "Show the test box, the highlighted preview and the match list." },
        { name: "maxMatches / maxSampleLength / timeoutMs", type: "number", default: "200 / 20000 / 200", description: "Caps for one run. Reaching a cap is always said in the status line." },
        { name: "listRows", type: "number", default: "6", description: "Rows of the match list before it scrolls." },
        { name: "id / name / disabled / readOnly / placeholder", type: "…", description: "The id goes on the pattern input (FormField sets it); name submits the pattern." },
        { name: "aria-describedby / aria-invalid / aria-required", type: "…", description: "Forwarded to the pattern input, merged with its own status line." },
        { name: "announce / messages", type: "boolean / Partial<RegexInputMessages>", default: "true / -", description: "Speak the settled status; every string." },
      ],
    },
    {
      title: "Pure helpers",
      rows: [
        { name: "validateRegex / backtrackRisk", type: "functions", description: "Compile with a plain-words error; find a nested repetition like (a+)+ before it runs." },
        { name: "findRegexMatches / findRegexMatchesAsync / highlightSegments", type: "functions", description: "Matches with groups and positions, inline or in a worker cut off at the time limit; runs for highlighting." },
      ],
    },
  ],
  handles: [
    "The status line always says which is true: no pattern, the error in plain words, N matches, no match, only the first N shown, the unsearched tail, or stopped at the time limit with the matches found so far. A stopped run never reads as no match.",
    "Matching waits for a pause in typing and runs in a worker that is terminated at the time limit, so `^(\\w+\\s?)*$` on a near miss cannot freeze the page. Where no worker can start (a Content Security Policy without `worker-src blob:`), patterns with nested repetition are refused rather than run on the page.",
    "Warns before running when a group that repeats contains something that repeats (`(a+)+`, `(\\w*)*`) or the same branch twice (`(a|a)*`).",
    "Highlights matches in place, alternating two tints so neighbours stay distinct, and lists each with its position and its named or numbered groups. Empty matches (`\\b`, `^` with m) are listed by position.",
    "Flag toggles are pressed buttons with full names and descriptions; turning on u turns off v.",
    "Works inside Form Field: label, hint, error, required and invalid land on the pattern input.",
  ],
  states: [
    { state: "Typing", moves: "Nothing moves; the run starts after a pause", timing: "120ms" },
    { state: "Slow run", moves: "\"Testing…\" appears", timing: "after 450ms" },
    { state: "Flag on", moves: "The flag key fills", timing: "120ms" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "Label, hint and error around the pattern." },
    { slug: "cron-input", title: "Cron Input", note: "The same live readback for schedules." },
  ],
  notes: [
    {
      title: "Server side",
      paragraphs: [
        "This field protects the person typing. A pattern you run on your server still needs a time limit or a linear-time engine there, because the worker only guards the browser.",
      ],
    },
  ],
  whenToUse: ["Anywhere a person writes a regular expression that a system will run."],
  whenNotToUse: ["Search boxes for ordinary people: use plain text search, or [Filter Chips](/docs/filter-chips)."],
};

export default meta;
