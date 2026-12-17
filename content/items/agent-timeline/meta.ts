import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-timeline",
  title: "Agent Timeline",
  description:
    "A lead agent and its helpers laid out on one clock. Every agent owns a row; reasoning, tool use and waiting show up as bars, and connectors mark the moments work changes hands. Press play and a playhead walks through the run while elapsed seconds, tokens and dollars tick up beside it. Drag the ruler to jump around, or press a bar to pin it and fade everything that never traded work with it. It can trail a run that is still going, too.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: ["A history or debugging view that answers how a lead divided the job and where the seconds went", "Replaying a finished run inside a demo, release note or postmortem, with honest numbers", "Watching a multi-agent job unfold while your backend streams its events"],
  examples: [
    { title: "Agent Timeline", controls: [], registry: ["agent-timeline"] },
    { title: "Following a live run", controls: ["Start the run"], registry: ["agent-timeline", "button"] },
  ],
  registry: ["agent-timeline"],
  props: [
    {
      rows: [
        { name: "run", type: "TimelineRun", default: "SAMPLE_RUN", description: "{ title?, agents, steps, handoffs?, startedAt? }. Row order is agent order, so list the lead first. An agent is { id, label, short?, model?, color?, price? }; price is dollars per million tokens and drives the cost counter. The default is a four-agent release-notes job with one failed call and its retry." },
        { name: "steps (in run)", type: "TimelineStep[]", description: "{ id?, agent, kind: \"think\" | \"tool\" | \"wait\", start, end?, title, detail?, tool?, tokens?, cost?, failed?, retry? }. Both times count seconds since the run began. An open step in a live run simply has no end yet." },
        { name: "handoffs (in run)", type: "TimelineHandoff[]", description: "{ from, to, at, note? }: a connector from the giver's row to the receiver's row at that second." },
        { name: "title", type: "string", description: "Text of the heading. Falls back to run.title, and to \"Agent run\" when neither is set." },
        { name: "autoPlay", type: "boolean", default: "true for the sample, false with your data", description: "Start a replay at zero once the card is mostly visible. When off, the card opens on the last frame with Play ready. People who prefer reduced motion always get the last frame first." },
        { name: "speed", type: "number", default: "1", description: "Replay rate to begin with; 1 matches the recorded pace." },
        { name: "speeds", type: "number[]", default: "[1, 2, 4]", description: "Rates offered in the speed switch. With fewer than two the switch is left out." },
        { name: "live", type: "boolean", default: "false", description: "Trail an unfinished run. Time counts from run.startedAt, an epoch timestamp in ms (mounting when absent); bars without an end stretch to the present; the axis lengthens five seconds at a time; play, restart and speed are removed. Keep adding steps and hand-offs as they happen and switch live off at the end." },
        { name: "onStepSelect", type: "(step: TimelineStep | null) => void", description: "Fires with the step when someone pins it and with null when they let go." },
        { name: "onComplete", type: "() => void", description: "Fires when a replay reaches its last second, or when a live run is switched off." },
        { name: "className / style", type: "-", description: "On the root card." },
      ],
    },
  ],
  handles: [
    "Keeps the playhead position in a single CSS variable, so bars, connectors and the playhead are drawn by CSS (scaleX and translate) and React only refreshes the counters around ten times per second",
    "Paints reasoning as a pale wash of the agent's colour, tool use in the full colour and waiting with diagonal hatching; a failed call carries a red edge and a cross, its retry a circular arrow",
    "Reserves room for each counter's final number up front, so nothing in the stats strip jumps while digits climb",
    "Closes on a one-line recap: agent count, run length, how much faster the parallel run was than doing every step one after another, and the total spend",
    "Pins a step to dim every agent outside its circle of hand-offs",
  ],
  states: [
    { state: "Replay", moves: "Playhead sweeps right; the busy bar grows with a soft sheen; connectors grow out of the giving row", timing: "recorded pace × speed" },
    { state: "Scrub", moves: "Dragging the ruler moves the clock; bars and numbers jump with it", timing: "instant" },
    { state: "End of run", moves: "Playhead fades; the status line turns into the recap", timing: "300ms" },
    { state: "Live", moves: "Unfinished bars stretch to the present; the axis grows by five seconds", timing: "every frame" },
    { state: "Reduced motion", moves: "Opens on the last frame without sheen or growing connectors; Play still replays", timing: "instant" },
  ],
  worksWith: [
    { slug: "agent-lanes", title: "Agent Lanes", note: "A rolling window of what each agent is busy with now." },
    { slug: "trace-waterfall", title: "Trace Waterfall", note: "Calls nested by caller with their inputs, outputs and errors." },
    { slug: "run-trace", title: "Run Trace", note: "The same calls, filtered from an agent rail." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Everything sits in a labelled section. Tabbing visits play, restart and the speed switch first, then the ruler's slider, then the chart as a single stop. The slider reads like \"12.4 s of 19.4 s\"; arrows nudge half a second, Shift or Page keys jump five, Home and End go to either end. Inside the chart each bar is a button whose name spells out agent, kind, tool, any failure or retry, the task, start and end seconds and token count. Left and Right walk along a row, Up and Down hop to the closest bar in the neighbouring row, Home and End reach a row's ends, Enter or Space pins, and Escape lets go from anywhere in the card.",
        "Announcements go through a polite live region and only follow something the person did: starting, pausing, and reaching the end of a replay they started. Ticking numbers stay silent and an autoplay says nothing. The detail strip below the chart only repeats the focused bar's name, so screen readers skip it. A failure never relies on red alone; it brings a cross and the word Failed.",
      ],
    },
    {
      title: "Data",
      paragraphs: [
        "Line hand-offs up with the bars around them: a dispatch lands just before the receiver starts, a result just after the giver stops. Mark blocked agents with kind \"wait\" so idle time is obvious and the speed-up in the recap only counts real work. A few hundred bars stay smooth; beyond that, slice the run or merge tiny steps.",
      ],
    },
  ],
  whenToUse: ["One orchestrated run told as a timeline: who worked when, what ran in parallel, and who passed what to whom."],
  whenNotToUse: [
    "A live picture of many agents right now: use [Agent Lanes](/docs/agent-lanes).",
    "Tracking down one slow or broken call with its payloads: use [Trace Waterfall](/docs/trace-waterfall).",
  ],
};

export default meta;
