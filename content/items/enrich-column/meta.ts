import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "enrich-column",
  title: "Enrich Column",
  description: "An AI column for a table of accounts, leads or tickets. One prompt is run for every row, a few at a time: each cell waits in the queue, shimmers with what the model is doing, then lands on an answer with a link to where it was found, or on a failure with Retry. Stop cancels the run, editing the column runs it again, and the footer counts what is filled and what failed.",
  section: "Components",
  category: "Data display",
  usedFor: ["Looking up company facts for a list of accounts", "Classifying or summarising every ticket or document with one prompt", "Lead research in a CRM or sales tool", "Any table where an agent fills one column row by row"],
  examples: [
    { title: "Enrich Column", controls: ["In flight", "1 2 4", "Failures", "One row About a third"], registry: ["enrich-column", "segmented-control"] },
    { title: "Saved values, many rows", controls: ["Rows", "Forty One None"], registry: ["enrich-column", "segmented-control"] },
  ],
  registry: ["enrich-column"],
  props: [
    {
      rows: [
        { name: "title / note", type: "string / string", description: "The table name in the top bar, and a short note after the row count (sample data, 4 saved)." },
        { name: "rows", type: "{ id, name, detail?, logo? }[]", description: "One entry per table row. detail is a muted second line (a domain), dropped on narrow tables; logo is a 16px glyph." },
        { name: "rowLabel", type: "string", default: '"Name"', description: "Header of the first column." },
        { name: "defaultColumn / onColumnChange", type: "{ name, prompt } / (column) => void", description: "The AI column as first shown. The edit control in its header opens an inline editor; saving reports the new column and runs every row again." },
        { name: "enrich", type: "(row, { prompt, column, signal, attempt, setActivity }) => Promise<{ value, source? }>", description: "Your lookup for one row. Call setActivity to change the shimmering label, pass the signal on to fetch, and throw an Error with a short reason to fail the cell. attempt counts tries of that row." },
        { name: "initialCells", type: "Record<rowId, EnrichColumnCell>", description: "Values you saved earlier, shown as done until the column runs again." },
        { name: "concurrency", type: "number", default: "2", description: "How many rows are looked up at the same time. Each new request starts at least 140ms after the previous one." },
        { name: "autoRun", type: "boolean", default: "false", description: "Run the column once when the table first comes into view, if no cell has anything yet." },
        { name: "model", type: "{ name, detail?, mark? } | null", description: "Credited in the footer; detail folds away on narrow tables." },
        { name: "editable", type: "boolean", default: "true", description: "Show the edit control in the AI column header." },
        { name: "simulated", type: "boolean", default: "false", description: "Adds Simulated, nothing was sent to the announcements." },
        { name: "onCellChange / onRunComplete", type: "(row, cell) => void / (cells) => void", description: "Every state change of a cell, and every cell once a run has nothing left in flight. Use them to persist values." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "A worker pool keeps at most `concurrency` lookups in flight and starts them 140ms apart, so the column fills from the top down",
    "Every lookup has its own AbortController: Stop, a new run, retrying that row or unmounting cancels it, and a stopped cell falls back to its last value",
    "Workers read the latest rows, column and enrich function through refs, so saving a new prompt mid-run never mixes old and new input",
    "Each state change swaps the cell content with a 160ms fade and 2px rise in place; rows never change height on desktop",
    "A finished cell's check mark strokes itself in over 240ms, and work in progress reads as kit Shimmer text beside a spinner",
    "Callbacks run after the cell is stored, never inside a React state updater",
    "The header stays put while forty rows scroll under it, and long names or values truncate with the full text on hover",
  ],
  states: [
    { state: "Not run", moves: "Muted label; a run button appears on hover or focus", timing: "-" },
    { state: "Queued", moves: "Clock icon and Queued", timing: "160ms swap" },
    { state: "Running", moves: "Spinner and a shimmering activity label that changes as the lookup moves on", timing: "160ms swap; 2s shimmer" },
    { state: "Done", moves: "Tick draws; value with its source link", timing: "240ms tick" },
    { state: "Failed", moves: "Alert icon, Failed and the reason, a faint red row and Retry", timing: "160ms swap" },
    { state: "Editor", moves: "Folds open under the top bar", timing: "glide" },
    { state: "Reduced motion", moves: "Swaps and the tick land at once; the shimmer holds still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "enrichment-panel", title: "Enrichment Panel", note: "Reviewing proposed changes to one record field by field, with accept and reject; Enrich Column fills one column across many records." },
    { slug: "data-table", title: "Data Table", note: "For sorting, filtering and paging the rest of the table around the AI column." },
    { slug: "shimmer-text", title: "Shimmer text", note: "The running label inside each cell." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is a real table: each row's name is its row header, and the AI column's header carries its name and prompt. Every cell state pairs an icon with words (Queued, the current activity, the answer, Failed with a reason), so nothing relies on colour.",
        "A polite status region announces when a run starts, stops and finishes with its counts, plus single-row runs and retries. Row buttons are named after their row (Run Halcyon Freight, Retry Northgate Robotics) and source links say they open a new tab. In the editor, Ctrl or Command with Enter saves and runs, and Escape closes it and puts focus back on the edit button.",
      ],
    },
    {
      title: "Enrich Column or Enrichment Panel",
      paragraphs: ["Enrichment Panel is the review step for one record: it lines up the current value against what the agent proposes for each field, and only accepted fields are written. Enrich Column is the bulk step: one prompt over many rows, with live progress and per-row retry. A CRM often uses both, the column to fill a list and the panel to review one account."],
    },
  ],
  whenToUse: ["A table where one AI lookup or classification runs for every row and people need to see progress, sources and failures per row."],
  whenNotToUse: [
    "Reviewing changes to a single record: use [Enrichment Panel](/docs/enrichment-panel).",
    "Hundreds of rows at once: virtualise the table body and keep concurrency low, or run the job in the background.",
  ],
};

export default meta;
