import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ask-your-data",
  title: "Ask Your Data",
  description: "A question box that answers with a chart. Type a question in plain words and the card shows its work on a two-step rail: first the SQL is written into an open panel, then the panel folds away while the query runs and the row count rolls. The answer arrives as stacked or grouped bars, a trend line or a table of rows, with a legend, a readout you can move with the arrow keys and a one-line takeaway written under it. The SQL stays one click away to read or copy.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["Self-serve questions on a dashboard or admin page", "An analytics answer inside an assistant's reply", "Showing the generated SQL so people can check it", "Product demos of text-to-SQL"],
  examples: [
    { title: "Ask Your Data", controls: ["Next run", "Works SQL fails Query fails"], registry: ["ask-your-data", "segmented-control"] },
    { title: "Streamed SQL, opens as a trend", controls: [], registry: ["ask-your-data"] },
  ],
  registry: ["ask-your-data"],
  props: [
    {
      rows: [
        { name: "question / defaultQuestion / onQuestionChange", type: "string / string / (q) => void", description: "The text in the field. autoRun asks the starting question." },
        { name: "writeSql", type: "(question, { signal }) => Promise<string> | AsyncIterable<string>", description: "Your model. A whole string is revealed four tokens every 34ms in a panel already sized for it; an async iterable shows chunks as they come and the panel grows with them." },
        { name: "runQuery", type: "(sql, { signal, question, onProgress }) => Promise<AskDataResult>", description: "Runs the SQL with a read-only role and shapes the rows. Call onProgress(rows) to roll the count; throw an Error carrying the database's own text and it appears under the step." },
        { name: "AskDataResult", type: "{ title, subtitle?, categories, series: { id, label, values, color? }[], stacked?, view?, categoryLabel?, format?, insight?, rows?, ms? }", description: "stacked (default true) stacks bars and shows totals in the legend, readout and table; false groups bars side by side for averages and rates. format formats every number. No categories or series means nothing matched." },
        { name: "view / defaultView / onViewChange", type: '"bars" | "lines" | "table"', default: '"bars"', description: "How the answer is drawn; a result's own view wins over the default." },
        { name: "source", type: "{ name, dialect? }", description: "The database, named above the field." },
        { name: "suggestions", type: "string[]", description: "Offered before the first question, after a stop and when nothing matched." },
        { name: "onResult / onError", type: "(result, { question, sql }) / (error, { question, step })", description: "A charted answer (to save or log it), or a failed step (sql or query). Stopping calls neither." },
        { name: "autoRun", type: "boolean", default: "false", description: "When the card has been half visible for a second and nobody touched it, the starting question runs. That run is silent." },
        { name: "simulated", type: "boolean", default: "false", description: "Adds Simulated, nothing was queried to the announcements." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Ask and Stop are one submit button with reserved width; Enter asks, Escape anywhere in the card stops, and Try again hands focus to that button as it leaves",
    "Every run has its own AbortController shared by both steps: Stop, a new question or unmounting cancels the model call and the query",
    "A whole SQL string reserves its height in an invisible copy before the first token fades in over 140ms",
    "The SQL panel is open while it is written and folds when the query starts, unless the person opened or closed it themselves",
    "Bars grow up from zero in 320ms, staggered by no more than 180ms in total; each line strokes itself in over 460ms; switching views crossfades in 160ms",
    "Plain SVG sized by one ResizeObserver; x labels thin to stay at least 46px apart, and the tooltip flips to the side with room",
    "The takeaway streams four words every 40ms into a line whose final height is reserved",
  ],
  states: [
    { state: "Before a question", moves: "Field and suggestions", timing: "-" },
    { state: "Writing SQL", moves: "Step 1 shimmers; SQL tokens fade into the open panel", timing: "34ms ticks, 140ms fade" },
    { state: "Running", moves: "Panel folds; step 2 shimmers and its row count rolls", timing: "fold 180ms" },
    { state: "Answer", moves: "Title, view switch, legend, chart, takeaway", timing: "320ms bars, 460ms lines" },
    { state: "Nothing matched", moves: "A quiet line and the suggestions", timing: "-" },
    { state: "Failed", moves: "The failing step turns red with the message; Try again", timing: "instant" },
    { state: "Stopped", moves: "Steps keep what they had; Try again and suggestions", timing: "instant" },
    { state: "Reduced motion", moves: "SQL and takeaway appear whole, no rise, draw or shimmer; every state stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "For fixed charts with no question to ask." },
    { slug: "template-analytics-landing", title: "Analytics Landing", note: "A landing page that tells the same story to buyers." },
    { slug: "tool-call-card", title: "Tool Call Card", note: "A database query as one step in a longer agent run." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The question field has a label, the steps are an ordered list whose markers say in words whether each step is running, done, failed or stopped, and the run is aria-busy while it works. Show SQL reports aria-expanded and points at the panel through aria-controls; the SQL itself is a focusable, labelled block that scrolls.",
        "The chart is a focusable group: Left, Right, Home and End move a readout that is announced (Mar: Station Rd 1,510, Harbour St 1,104, Mill Lane 702, total 3,316) and Escape clears it. Rows is a real table with column and row headers. A polite status region speaks when SQL is being written, the query runs, the answer arrives with its takeaway, and on failure; the autorun stays silent.",
      ],
    },
    {
      title: "Wiring a real model",
      paragraphs: [
        "Give the model the schema and ask for one read-only statement; run it with a role that can only read and a statement timeout. In runQuery, turn rows into categories and series, stay at four or five series, and set stacked to false for averages. Let the model write the takeaway from the returned rows only, with real numbers.",
      ],
    },
  ],
  whenToUse: ["Questions people put to their own data without writing SQL, where the generated query should stay visible for checking."],
  whenNotToUse: [
    "A fixed chart with no question: use [Chart](/docs/chart).",
    "Writing and tuning SQL by hand: use a SQL editor.",
  ],
};

export default meta;
