import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-loop",
  title: "Agent Loop",
  description:
    "A diagram of what a tool-using agent actually does between your request and its answer. Three stops sit on a circle: read, act, check. A glowing marker travels between them. Each time it stops at the top, a new block lands in the memory column and the token total ticks up; at the lower right a tool call hangs from a short thread until its result comes back; at the lower left a verdict appears, and a failed verdict sends the marker on another lap. The lap counter lives in the middle of the circle, and the last lap either seals the circle in colour with a check or leaves it grey with a warning. Readers can pause, advance one event at a time, start again or change the pace.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Explaining agents on a landing page", "Docs on tool use and self-checks", "Why agents take more than one pass", "A recap of a finished run"],
  examples: [
    { title: "Agent Loop", controls: ["Center", "Model name Loop counter only", "Repeat", "Play again after the end"], registry: ["agent-loop", "segmented-control", "switch"] },
    { title: "Support refund", controls: [], registry: ["agent-loop"] },
    { title: "Edge cases", controls: ["Case", "Stops on a failed check Long text No loops No controls, repeats"], registry: ["agent-loop", "segmented-control"] },
  ],
  registry: ["agent-loop"],
  props: [
    {
      rows: [
        { name: "iterations", type: "AgentLoopIteration[]", default: "three laps fixing an empty export", description: "One entry per lap: { gather, calls, verify }. gather is the memory block ({ label, detail?, tokens, icon? }); calls holds one to three tool calls ({ tool, icon?, action, result, status? }) shown one at a time; verify is { passed, note }. Pass [] for an idle diagram with its buttons switched off." },
        { name: "task", type: "string", default: "the sample request", description: "Line under the heading while the run has not finished." },
        { name: "summary", type: "string", default: "lap and call totals", description: "Replaces the task line at the end. Left out, the card writes the totals itself, or notes that the final verdict failed." },
        { name: "model", type: "{ name; mark? } | null", default: 'for the sample, { name: "Lumen 4 Pro" }', description: "Printed inside the circle above the lap counter, with a neutral spark unless you pass a mark. null leaves the counter alone." },
        { name: "title", type: "string", default: '"Agent run"', description: "Heading text; also names the group for assistive technology." },
        { name: "labels", type: "Partial<Record<\"gather\" | \"act\" | \"verify\", string>>", default: "Read up, Use tools, Check work", description: "Your own names for the three stops. Short names fit; long ones are cut with an ellipsis." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Starts by itself once half the card has scrolled into view, unless the reader already used a control. With reduced motion it shows the last frame and waits." },
        { name: "loop", type: "boolean", default: "false", description: "Plays the run again four seconds after it ends, unless the reader paused." },
        { name: "speed / defaultSpeed / onSpeedChange", type: "number", default: "1", description: "Pace multiplier; the footer switch has half, normal and double, and 0 freezes everything. The sample takes about 20 seconds at normal pace." },
        { name: "controls", type: "boolean", default: "true", description: "Hides the footer when false." },
        { name: "onStation", type: "(station, iteration) => void", description: "Called each time the marker arrives at a stop, with the lap number counting from zero." },
        { name: "onDone", type: "({ passed, loops, calls }) => void", description: "Called whenever playback arrives at the final frame." },
        { name: "className / style", type: "string / CSSProperties", description: "Applied to the outer card. --su-agent-loop-accent in style changes the marker, threads and highlighted stops (default --chart-1)." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of iterations, task or summary is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Turns the laps into a fixed list of events up front, so pausing, single steps and replays always show identical frames",
    "Moves the marker from one requestAnimationFrame loop that edits the SVG in place; React only re-renders when an event changes, and the loop sleeps when the card leaves the screen or the tab is hidden",
    "Lengthens the glowing tail while the marker accelerates and shortens it to nothing as it slows into a stop",
    "Keeps an empty slot for every future memory block and a fixed lane for each chip, so nothing below the circle shifts while it plays",
    "Sizes the circle from the measured column width; on narrow cards the lower stops slide down, the stop icons are dropped and a single lane shows whichever chip changed last",
    "Keeps keyboard focus on a button that becomes unavailable (Step at the end, Restart at the start), marking it aria-disabled instead of removing it from the tab order",
  ],
  states: [
    { state: "Marker moving", moves: "Eases along the circle with a tail that grows and shrinks", timing: "820ms, ease in-out" },
    { state: "Arrival", moves: "The stop fills, a faint ring settles round it and a light band crosses its name", timing: "280ms" },
    { state: "Memory block", moves: "Drops 4px into its slot as the token total ticks", timing: "280ms; 420ms tick" },
    { state: "Tool call or verdict", moves: "A thread grows from the stop, then the chip settles at its end; the spinner gives way to a tick or a cross", timing: "180ms thread; glide curve" },
    { state: "Second call", moves: "The previous chip fades as the next one settles in the same place", timing: "80ms fade" },
    { state: "Finished", moves: "The circle fills clockwise in the accent and a check pops into the centre", timing: "760ms; 670ms pop" },
    { state: "Gave up", moves: "The circle stays grey and a warning icon pops into the centre", timing: "670ms pop" },
    { state: "Reduced motion", moves: "Starts on the final frame; playing or stepping jumps the marker and swaps content without travel", timing: "0ms" },
  ],
  worksWith: [
    { slug: "tool-call-card", title: "Tool Call Card", note: "Lists a real run's calls one per line once this diagram has set up the idea." },
    { slug: "context-window", title: "Context Window", note: "Measures a live conversation's memory; the totals here are made up." },
    { slug: "agent-plan", title: "Agent Plan", note: "Shows the steps an agent intends, ticked off as it works." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Everything a sighted reader learns from the diagram is also text: stop names, memory blocks (an ordered list, empty slots hidden), tool calls with their results, and verdicts. The circle, marker, tail and threads are decorative and hidden. The whole card is a group named by its title.",
        "Status words always travel with an icon (Ready, Running, Paused, Done, Stopped). Tool results carry a tick or a cross, with \"failed\" spelled out for screen readers, and verdicts read \"Check passed\" or \"Retry\". A polite live region reads out the event you stepped to or paused on, plus the closing summary; automatic playback is silent.",
      ],
    },
    {
      title: "Writing a run",
      paragraphs: [
        "Two to four laps work well. Labels of one to three words and details, actions and results of roughly thirty characters keep every chip on one line. Make the final verdict pass; earlier laps can fail, or include a call with status \"error\", to motivate the next lap. Mention near the card that the run is an example.",
      ],
    },
  ],
  whenToUse: [
    "Landing pages and docs that walk through how an agent reads, calls tools and checks itself before it answers.",
    "Making the case for repeated passes: an early verdict fails, or a call errors, and the agent goes round once more.",
  ],
  whenNotToUse: [
    "Following a real agent while it works: use [Thinking State](/docs/thinking-state) or [Agent Plan](/docs/agent-plan).",
    "Showing a single call in a transcript: use [Tool Call Card](/docs/tool-call-card).",
    "Showing how much room a conversation has left: use [Context Window](/docs/context-window).",
    "Comparing candidate ideas instead of calling tools: use [Reasoning Tree](/docs/reasoning-tree).",
  ],
};

export default meta;
