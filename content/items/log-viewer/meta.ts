import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "log-viewer",
  title: "Log Viewer",
  description: "A live log that stays smooth with a hundred thousand lines and more: only the rows in view are drawn, also when long lines wrap. It follows the end until you scroll up, then counts what came in and takes you back. Filter by level, search, pick lines to copy or link, and read terminal colours in light and dark.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Output of a service, a job or a device",
    "Build and deploy logs, with their terminal colours",
    "A link to the very line where it went wrong"
  ],
  examples: [
    { title: "Log Viewer", controls: ["How fast lines come in", "Pause Calm Busy"], registry: ["log-viewer"] },
    { title: "A build with colours", controls: [], registry: ["log-viewer"] },
    { title: "Empty, then cut off", controls: [], registry: ["log-viewer"] },
    { title: "Only the latest lines", controls: [], registry: ["log-viewer"] }
  ],
  registry: ["log-viewer"],
  props: [
    {
      title: "LogViewer",
      rows: [
        { name: "lines", type: "readonly LogLine[]", default: "required", description: "{ text, at?, level?, source? }, oldest first. Pass a new array when lines come in and keep the line objects: only the new ones are read. `text` may hold ANSI colours and line breaks." },
        { name: "label", type: "string", default: "required", description: "Names the log for screen readers." },
        { name: "state / onReconnect", type: "\"loading\" | \"live\" | \"ended\" | \"lost\" / () => void", default: "\"live\"", description: "Where the stream stands. An ended log starts at the top and does not follow. With onReconnect a lost one offers Reconnect." },
        { name: "firstLineNumber", type: "number", default: "1", description: "Number of the first line. When you keep only the latest lines, raise it by as many as you drop: numbers, links and the reading place stay right." },
        { name: "defaultFollow / onFollowChange", type: "boolean / (follow) => void", default: "true while live", description: "Start at the end and stay there; told when the person lets go or comes back." },
        { name: "defaultLevels / defaultSearch", type: "LogLevel[] / string", default: "[] / \"\"", description: "The filter at first. No level picked shows every line, also those without a level." },
        { name: "defaultWrap / defaultTimeFormat", type: "boolean / \"clock\" | \"elapsed\" | \"hidden\"", default: "true / \"clock\"", description: "Both can be changed in the view menu." },
        { name: "timeZone / origin", type: "string / number", default: "\"UTC\" / first line", description: "Zone of the clock; the moment elapsed time counts from." },
        { name: "defaultSelection / onSelectionChange", type: "{ from, to } | null / (range) => void", default: "null", description: "Picked lines by number, both ends included. A line that has not arrived yet is picked as soon as it does." },
        { name: "linkFor", type: "(range) => string", default: "this page + #L120-L128", description: "The link that is copied." },
        { name: "hashPrefix", type: "string | null", default: "\"L\"", description: "What stands before the number in the address. Give two viewers on one page their own. Null: leave the address alone." },
        { name: "formatLine / fileName", type: "(line) => string / string", default: "time level source text / \"log.log\"", description: "A line as it is copied and downloaded; name of the file." },
        { name: "height / empty / className", type: "number / ReactNode / string", default: "440 / - / -", description: "Height of the lines in px; what to say when there are none." }
      ]
    },
    {
      title: "Helpers in log-viewer-utils.ts",
      rows: [
        { name: "parseAnsi / plainText / said", type: "(text) => AnsiRun[] / (text) => string / (line) => string", description: "A line cut at its colour codes; the same line without them; its source and text together, which is what search reads. Cursor moves are dropped and a progress bar keeps its last state." },
        { name: "createScanner / RowHeights", type: "() => (query) => LogScan / class", description: "The search that reads only new lines, and the row places behind the list. Both work without React." }
      ]
    },
    {
      title: "Keys",
      rows: [
        { name: "↑ ↓ PgUp PgDn Home End", type: "in the lines", description: "Move to a line. With Shift the pick grows. A line taller than the window is read to its end first. End on a live log follows it again." },
        { name: "⌘C, Esc", type: "in the lines", description: "Copy the picked lines; let go of them." },
        { name: "⌘F or /", type: "anywhere in the viewer", description: "Search in the source and the text. Enter goes to the next match, Shift Enter to the one before." }
      ]
    }
  ],
  handles: [
    "Scrolling up lets go of the end at once. New lines are counted and nothing moves under your eyes, also when old lines are dropped from the start.",
    "Press and drag to select text while the log is running: it stands still until you let go.",
    "A long line, a stack trace or a changed width: the line at the top edge stays where it is.",
    "The browser's own find would only see the rows that are drawn, so ⌘F inside the viewer goes to its search.",
    "A link to a line that has not arrived yet waits for it. A link to a line that is no longer kept says so.",
    "Copy takes the lines you see: with a filter on, a range leaves out what the filter hides."
  ],
  states: [
    { state: "Following", moves: "New lines push the old ones up", timing: "at once" },
    { state: "Paused", moves: "A pill counts the new lines", timing: "at once" },
    { state: "Loading, empty, no match, lost", moves: "Each says what it is, with a way on where there is one", timing: "none" }
  ],
  worksWith: [
    { slug: "live-metrics", title: "Live Metrics", note: "The numbers above the log." },
    { slug: "code-block", title: "Code Block", note: "For a few lines of output in a text." }
  ],
  notes: [
    { title: "How many lines", paragraphs: ["Two hundred thousand lines are searched in about 20 ms on a laptop, and ten new lines cost about 2 ms. A browser cannot make a page part taller than some 17 million px, which is around 800,000 lines. Before that, drop the oldest and raise firstLineNumber."] },
    { title: "Which log to use", paragraphs: ["Text lines from one source belong here. HTTP requests with a status, headers and a body: [Request logs](/docs/request-logs). Events between an app and an agent, with JSON payloads: [Agent Event Log](/docs/agent-event-log). A command an agent runs, with its result: [Agent Terminal](/docs/agent-terminal). Where the time went in one request: [Trace Waterfall](/docs/trace-waterfall)."] }
  ],
  whenToUse: ["Lines of text that keep coming, or that are too many to print.", "People send each other the line they mean."],
  whenNotToUse: ["Rows with fields people sort and filter: use a [Data Table](/docs/data-table).", "A handful of lines: a [Code Block](/docs/code-block) is enough."]
};

export default meta;
