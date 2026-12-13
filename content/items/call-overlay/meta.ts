import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "call-overlay",
  title: "Call Overlay",
  description: "A call and recording overlay for AI voice apps, built on Live Activity. A pill with the clock, mute and end opens into a card with who is speaking, hold, record and a confirmed end. Controlled: you pass the state and handle the events, and the component never opens a microphone. The live layer adds a level meter, a transcript line and a device menu.",
  section: "Blocks",
  category: "Agents",
  variants: [
    {
      title: "Call Overlay",
      description: "A call and recording overlay for AI voice apps, built on live-activity: connecting, live, on hold, muted, recording and ended in a collapsed pill with a timer, mute and end, opening into a card with who is speaking, hold, record and a confirmed end. A recording variant has pause, stop and discard. Controlled; bring your own timer and audio."
    },
    {
      title: "Call overlay, live",
      description: "The live layer of the call overlay: a live level meter from a MediaStream (useMicLevel, no getUserMedia inside), a transcript line that updates as people speak, and a microphone and speaker picker in the card."
    }
  ],
  usedFor: [
    "Voice agent call",
    "Recording in progress",
    "Support line",
    "Voice assistant",
    "Meeting capture"
  ],
  examples: [
    {
      title: "Call Overlay",
      controls: [
        "Status",
        "Connecting Live Hold Ended",
        "Speaker",
        "Nobody Aria You",
        "Muted Recording Open"
      ],
      registry: [
        "call-overlay"
      ],
    },
    {
      title: "Recording",
      controls: [
        "Open",
        "Start again"
      ],
      registry: [
        "call-overlay"
      ],
    },
    {
      title: "Live levels, transcript and devices",
      controls: [
        "Open Muted",
        "Use my microphone"
      ],
      registry: [
        "call-overlay-live"
      ],
    }
  ],
  registry: [
    "call-overlay",
    "call-overlay-live"
  ],
  props: [
    {
      rows: [
        {
          name: "name / avatar",
          type: "string / ReactNode",
          description: "The other side of the call. Without an avatar, initials."
        },
        {
          name: "status",
          type: "\"connecting\" | \"live\" | \"hold\" | \"ended\"",
          description: "Drives the dot and the word. Muted and recording are flags, not states."
        },
        {
          name: "muted / onMutedChange",
          type: "boolean / (muted) => void",
          default: "false",
          description: "Your microphone is off. The overlay shows it and reports the press; you turn the microphone off."
        },
        {
          name: "onHoldChange",
          type: "(hold: boolean) => void",
          description: "Hold was pressed (true) or Resume was pressed (false). You set status."
        },
        {
          name: "recording / onRecordingChange",
          type: "boolean / (rec) => void",
          default: "false",
          description: "A red dot in the pill and the word Recording. You start and stop the recorder."
        },
        {
          name: "elapsedMs",
          type: "number",
          description: "The clock, in milliseconds. You own it: useCallTimer is one way."
        },
        {
          name: "speaker",
          type: "\"agent\" | \"you\" | null",
          default: "null",
          description: "Who is speaking, for the line in the card."
        },
        {
          name: "onEnd / confirmEnd",
          type: "() => void / boolean",
          default: "true",
          description: "End asks first, inline in the card (never a native dialog), then calls onEnd."
        },
        {
          name: "expanded / defaultExpanded / onExpandedChange",
          type: "boolean",
          default: "false",
          description: "The card is open. The row is a button with aria-expanded."
        },
        {
          name: "meter / transcript / devices",
          type: "ReactNode",
          description: "Slots the live layer fills: a level meter, a line of speech and a device menu."
        },
        {
          name: "tone",
          type: "\"auto\" | \"inverse\" | \"surface\"",
          default: "\"surface\"",
          description: "surface is the page's own card lifted with a hairline. inverse is a dark pill in light mode and a light one in dark mode; its destructive button reads best on a dark page."
        },
        {
          name: "RecordingOverlay",
          type: "paused, onPausedChange, onStop, onDiscard, elapsedMs, title?",
          description: "A red dot, the clock, pause or resume and stop. Discard asks first."
        },
        {
          name: "LiveCallOverlay",
          type: "stream?, agentLevel?, transcript?, microphones?, speakers?",
          description: "CallOverlay plus a meter that follows stream or agentLevel, a transcript line and a device menu."
        },
        {
          name: "useMicLevel",
          type: "(stream, { everyMs, history, active }) => { level, levels }",
          description: "An AnalyserNode reading, 0 to 1. You open the microphone; the hook never asks for permission or stops your tracks."
        }
      ]
    }
  ],
  handles: [
    "Shows a call as a pill: a status dot, the word for the call, the clock, mute and end, one row tall.",
    "Opens into a card with who is speaking, hold, record and an inline step that asks before it ends the call.",
    "Treats muted and recording as flags on a live call, so the word reads Live, Muted or Recording without a state for every pair.",
    "Speaks to a screen reader once when the state changes, with the time so far, and never on a tick of the clock.",
    "Records in a separate pill with a red dot, pause or resume, stop, and a Discard that asks first.",
    "Follows a microphone with a level meter from a MediaStream you open, with a transcript line and a device menu."
  ],
  states: [
    { state: "First render", moves: "Nothing. The pill paints as it is, open or shut", timing: "none" },
    { state: "Open or close", moves: "The card folds open under the row; closing is faster", timing: "180ms, ease out (120ms to close)" },
    { state: "State word changes", moves: "Connecting, Live, Muted, On hold or Ended swaps in place", timing: "180ms, ease out" },
    { state: "Press a control", moves: "Filled and outlined buttons press in to 0.97", timing: "120ms, ease out" },
    { state: "Mute, hold or record", moves: "The button fills to show it is on; the dot and the word follow", timing: "120ms, ease out" },
    { state: "Each second", moves: "The clock text changes, nothing moves", timing: "none" },
    { state: "Level meter", moves: "Bars rise and fall with the voice, a little at a time", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "Every change lands at once; the meter becomes bars that light up", timing: "0ms" }
  ],
  worksWith: [
    { slug: "live-activity", title: "Live Activity", note: "The shell the pill and the card are built on." },
    { slug: "agent-activities", title: "Agent Activities", note: "A waveform with tokens per second for the same call." },
    { slug: "activity-stack", title: "Activity Stack", note: "Keeps the call with other running work in a corner." }
  ],
  notes: [],
  whenToUse: [
    "A voice agent call in the corner of your app: who you are talking to, how long, mute and end, always within reach.",
    "A recording in progress with pause, stop and discard, in a pill that does not cover the page."
  ],
  whenNotToUse: [
    "A waveform and tokens per second for an agent on a call: use [Agent Activities](/docs/agent-activities).",
    "Many things running at once: use [Activity Stack](/docs/activity-stack).",
    "A bare capsule for your own content: use [Live Activity](/docs/live-activity)."
  ]
};

export default meta;
