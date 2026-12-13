import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "run-replay-stage",
  title: "Run Replay Stage",
  description: "Scroll replays a recorded agent run. The stage opens on the question and the first call landed, the agent graph ticks as each call lands, what each call found builds into the answer, and the run stops for an approval you can decide yourself: say no and the answer and the chart change. Drag the handle to jump call to call. On phones and under reduced motion it shows three still frames in order.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The hero band of an agent product", "A case study told by scroll", "A launch post for run replays", "An onboarding tour of one run"],
  examples: [
    { title: "Run Replay Stage", controls: ["Scroll length", "3 views 2 views"], registry: ["run-replay-stage"] },
    { title: "Still frames", controls: [], registry: ["run-replay-stage"] },
  ],
  registry: ["run-replay-stage"],
  props: [
    {
      rows: [
        { name: "run", type: "ReplayRun", default: "required", description: "{ prompt, actors, spans, approval?, answer?, chart?, denied? }. Times are epoch ms on the run's clock; a span's found is what it turned up." },
        { name: "run.denied", type: "{ skip?, answer?, chart? }", description: "What happens on the visitor's no: spans that do not run, the answer and chart after it. Without it, a no stops the run at the ask." },
        { name: "run.chart.landsWithAnswer", type: "number", default: "1", description: "How many rows at the end grow in with the answer; the rows before are shown from the start." },
        { name: "run.chart.barColors", type: "string[]", description: "One colour per bar in row order, to mark the rows the answer is about (ink bars with the bad days in red). Rows without one keep the series colour." },
        { name: "title", type: "ReactNode", description: "Heading above the stage." },
        { name: "description", type: "ReactNode", description: "One or two sentences under it." },
        { name: "scrollLength", type: "number", default: "3", description: "Extra scroll while pinned, in views." },
        { name: "root", type: "RefObject<HTMLElement>", default: "window", description: "A scroll container." },
        { name: "subscribe", type: "(onScroll) => () => void", description: "An outside scroll source." },
        { name: "viewHeight", type: "string", default: "\"100svh\"", description: "One view as a CSS length." },
        { name: "layout", type: "\"auto\" | \"frames\"", default: "\"auto\"", description: "Pinned where it fits, or always the still frames." },
        { name: "decision", type: "\"approved\" | \"denied\" | null", description: "The visitor's decision, controlled. Leave it out to keep it inside." },
        { name: "onDecision", type: "(decision) => void", description: "The visitor decided the approval on the stage." },
        { name: "graphHeight", type: "number", default: "240", description: "The agent graph's height on the stage. The graph fits its box, so a shorter one shows the same team larger." },
        { name: "graphLayout", type: "\"radial\" | \"tree\" | \"horizontal\" | \"center\"", default: "\"horizontal\"", description: "How the team is laid out. Horizontal fills a wide panel with a small team." },
        { name: "graphScale", type: "number", default: "1", description: "Draws the graph this many times larger in the same panel (CSS zoom, text stays sharp)." },
        { name: "frame", type: "(stage) => ReactNode", description: "Wraps the pinned stage, e.g. in your page's sheet with a caption." },
        { name: "endMark", type: "ReactNode", description: "Shown under the answer once it lands: a stamp, a badge, a next step." },
        { name: "labels", type: "Partial<RunReplayStageLabels>", default: "English", description: "replay, calls, waiting, asked, soFar, answer, scrub, stopped, yourCall, copy and the three frame names." },
        { name: "as", type: "\"h2\" | \"h3\"", default: "\"h2\"", description: "Heading level." },
      ],
    },
  ],
  handles: [
    "Maps the scroll to the clock of a recorded run. It opens on the question in full and the first call that landed, so no panel is ever empty; scrolling back rewinds.",
    "Shows the run as it was at that moment: the agent graph filling its panel with each actor's state, the latest calls, and what each landed call found, which builds into the answer.",
    "Keeps the chart on real data the whole time: the rows the run read are there from the start, and the last row grows in with the answer.",
    "Lets the visitor decide the approval on the stage. A no plays the run's denied branch (or stops the run), and the answer and the chart change with it.",
    "Gives the scrubber a handle: drag it, or use the arrow keys to jump call to call; the ticks mark every call and the ask.",
    "Falls back to three still frames in order (working, asks first, done) on phones, short screens, under reduced motion and before JavaScript, with the same decision in frame two.",
  ],
  states: [
    { state: "First render", moves: "The three still frames", timing: "none" },
    { state: "Pinned (640px and wider, 600px tall)", moves: "Opens on the question and the first landed call, then the run's clock follows the scroll", timing: "follows the scroll" },
    { state: "A call lands", moves: "Its row shows the result, the graph node finishes, its finding rises into the answer", timing: "the parts' own motion (180ms)" },
    { state: "Approval", moves: "Waits for your yes with Approve and Deny; the run's recorded decision applies if you scroll on", timing: "on the event" },
    { state: "Answer", moves: "The findings give way to the answer; the last bar grows", timing: "180ms rise; the chart's own grow" },
    { state: "Scrub", moves: "Drag or arrow keys move the scroll to that moment", timing: "follows the hand; arrows scroll smoothly" },
    { state: "Reduced motion", moves: "The three still frames", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-graph", title: "Agent Graph", note: "The team on the stage, ticking as calls land." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "The ask the visitor decides." },
    { slug: "scroll-stage", title: "Scroll Stage", note: "The hook under the clock." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The question is plain text, shown in full from the first frame.",
        "The scrubber is a slider: its value is the run's clock in seconds, the arrow keys jump to the previous or next call, Home and End to the ends.",
        "The approval is the real Approval Prompt with Approve and Deny; the run never waits for it, so scrolling on is always possible.",
        "The still frames are an ordered list, so the story reads in order without scrolling tricks.",
      ],
    },
  ],
  whenToUse: [
    "A landing band or case study that shows an agent finding an answer, call by call, with the one decision a person makes.",
    "A launch post for run replays, where the reader scrubs the run themselves.",
  ],
  whenNotToUse: [
    "Watching a live run: use [Agent Graph](/docs/agent-graph) with a run.",
    "A tour of a team's floor rather than one run: use [Office Walkthrough](/docs/office-walkthrough).",
  ],
};

export default meta;
