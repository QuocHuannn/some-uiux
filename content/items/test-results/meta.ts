import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "test-results",
  title: "Test Results",
  description: "A test run by file: a summary and a bar of passed, failed and skipped, failing files open with their errors, slow tests marked, live progress while the run goes on, and Re-run for a test, a file or the run.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show the tests an agent ran", "Point at the failing test and its error", "Re-run a failed test", "Follow a run as it happens"],
  examples: [
    { title: "Test Results", controls: [], registry: ["test-results"] },
    { title: "All passing", controls: [], registry: ["test-results"] },
    { title: "Errors as stack traces", controls: [], registry: ["test-results", "stack-trace"] },
    { title: "Many files, long names", controls: [], registry: ["test-results"] },
    { title: "Empty", controls: [], registry: ["test-results"] },
  ],
  registry: ["test-results"],
  props: [
    {
      rows: [
        { name: "suites", type: "TestSuite[]", description: "{ id?, name, tests: { id?, name, status, durationMs?, error? }[] }. The name is usually the test file; its folder is dimmed." },
        { name: "status", type: "\"passed\" | \"failed\" | \"skipped\" | \"running\" | \"queued\"", description: "Shown as an icon with a spoken name, never by colour alone. While any test is running or queued the header counts \"N of M done\"." },
        { name: "title / command", type: "string", default: "\"Tests\"", description: "Heading, and the command that ran in mono under it." },
        { name: "durationMs", type: "number", default: "sum of tests", description: "Wall time of the run, shown once it ends." },
        { name: "slowMs", type: "number", default: "1000", description: "Tests at or over this get an amber time with the word slow. 0 turns it off." },
        { name: "onRerun", type: "(target) => void", description: "Re-run buttons on the run (\"Re-run failed\" when there are failures), on each failing file and on each failed test. target is { kind: \"all\", failedOnly } | { kind: \"suite\", suite } | { kind: \"test\", suite, test }." },
        { name: "renderError", type: "(test, suite) => ReactNode", description: "Replaces the plain error text of a failed test, for example with a Stack Trace." },
        { name: "defaultOpen", type: "string[]", default: "failing files", description: "Files open on first render. A file that starts failing during the run opens by itself." },
        { name: "defaultFilter", type: "\"all\" | \"failed\"", default: "\"all\"", description: "The All / Failed switch shows once something fails." },
        { name: "empty", type: "ReactNode", default: "\"No tests have run yet.\"", description: "Shown when suites is empty." },
      ],
    },
  ],
  handles: [
    "Sums the run up in a line (\"1 failed · 9 passed · 1 skipped · 1.4 s\") and a bar with one segment per status in proportion.",
    "Counts \"N of M done\" while tests run, with a spinner on the running test, and announces only the start and the end of a run.",
    "Opens failing files on first render and any file that starts failing mid-run, and shows each failure's error under its test, folded past 10 lines.",
    "Marks slow tests with an amber time and the word slow.",
    "Filters to failed tests only, and offers Re-run on the run, a file or a test.",
    "Takes your own error view through renderError, such as a Stack Trace with clickable frames.",
  ],
  states: [
    { state: "Test passes", moves: "Its check draws", timing: "base" },
    { state: "Test fails", moves: "Its cross shakes once and draws", timing: "slow" },
    { state: "File opens or closes", moves: "The tests fold by height", timing: "base; instant with reduced motion" },
    { state: "Bar", moves: "Segments grow to their share", timing: "base" },
  ],
  worksWith: [
    { slug: "stack-trace", title: "Stack Trace", note: "Render a failure's stack with renderError." },
    { slug: "agent-terminal", title: "Agent Terminal", note: "The raw output of the test command." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The block is a labelled section, aria-busy while tests run. Each file is a button with aria-expanded that controls its list of tests. Every status icon has a name (Passed, Failed, Skipped, Running, Queued). A polite live region says when a run starts and how it ended, not every test.",
      ],
    },
  ],
  whenToUse: ["The result of a test command an agent ran, where the reader looks for what failed and why.", "A run in progress the reader follows until it ends."],
  whenNotToUse: ["The raw output of the command: use [Agent Terminal](/docs/agent-terminal).", "A score per case for prompts or models: use [Eval Suite](/docs/eval-suite)."],
};

export default meta;
