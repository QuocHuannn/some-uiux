import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-event-log",
  title: "Agent Event Log",
  description: "The raw events between an app and an agent session, newest at the bottom: sent and received arrows, timestamps, repeated deltas folded into one row, errors in red and announced, filters and search, payloads as JSON with copy, and Jump to latest.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Debug a realtime or voice agent session", "Find the event that failed", "Inspect an event's payload", "Follow a session as it streams"],
  examples: [
    { title: "Agent Event Log", controls: ["Stream", "On Paused", "Event", "Send an error"], registry: ["agent-event-log"] },
    { title: "Relative time, many events", controls: [], registry: ["agent-event-log"] },
    { title: "Empty", controls: [], registry: ["agent-event-log"] },
  ],
  registry: ["agent-event-log"],
  props: [
    {
      rows: [
        { name: "events", type: "AgentEvent[]", description: "{ id, name, direction: \"client\" | \"server\" | \"system\", at, data?, error? }, oldest first. Append as they arrive." },
        { name: "error", type: "boolean", default: "inferred", description: "Without it, an event counts as an error when its name contains \"error\" or its payload has an error field (`isErrorEvent` is exported). Errors are red, counted in the header and announced." },
        { name: "title", type: "string", default: "\"Events\"", description: "Heading; the line under it counts events and errors." },
        { name: "height", type: "number", default: "360", description: "Height of the scrolling list in px." },
        { name: "timeFormat", type: "\"clock\" | \"relative\"", default: "\"clock\"", description: "Local clock time with milliseconds, or seconds since the first event." },
        { name: "collapseRepeats", type: "boolean", default: "true", description: "Folds a run of the same event (audio or text deltas) into one row with × N; its payload is the last one and names the time span. Errors never fold." },
        { name: "follow", type: "boolean", default: "true", description: "Keeps the newest row in view until the reader scrolls up; then a button counts new rows and jumps back." },
        { name: "onClear", type: "() => void", description: "Shows Clear in the header." },
        { name: "limit", type: "number", default: "1000", description: "Rows kept on screen; older ones are dropped with a note." },
        { name: "empty", type: "ReactNode", default: "\"No events yet.\"", description: "Shown when events is empty." },
      ],
    },
  ],
  handles: [
    "Marks each event as sent (violet up arrow) or received (green down arrow), with the word read out, and stamps it with a clock or relative time.",
    "Folds runs of the same event into one row with a count, so a stream of audio deltas takes one line.",
    "Opens a row to its payload as coloured JSON with Copy, and for a folded run says which of how many it shows and over what time span.",
    "Filters by direction and by name, and says when nothing matches.",
    "Follows the newest event, stops when the reader scrolls up, and offers \"N new\" to jump back.",
    "Counts errors in the header, tints their rows red and announces each new one, without announcing the stream.",
  ],
  states: [
    { state: "New event", moves: "List scrolls to the bottom while following", timing: "instant" },
    { state: "Jump to latest", moves: "Jumps to the end and follows again", timing: "instant" },
  ],
  worksWith: [
    { slug: "run-trace", title: "Run Trace", note: "The same run as nested spans with timing." },
    { slug: "json-inspector", title: "JSON Inspector", note: "Explore one large payload." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each row is a button with aria-expanded. Direction is an arrow plus a spoken word (Sent, Received, System). The list is an ordered list labelled oldest first; payloads are focusable so long JSON scrolls by keyboard. A polite live region announces error events only.",
      ],
    },
  ],
  whenToUse: ["Debugging a realtime, voice or streaming agent session, where every client and server event matters."],
  whenNotToUse: ["A readable account of what the agent did: use [Run Trace](/docs/run-trace) or [Tool Call Card](/docs/tool-call-card).", "Shell output: use [Agent Terminal](/docs/agent-terminal)."],
};

export default meta;
