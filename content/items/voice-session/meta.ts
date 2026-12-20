import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voice-session",
  title: "Voice Session",
  description:
    "A voice agent's call screen in one block: a header with the agent, the connection and the clock; a stage that shows what the agent is doing (any Voice Visualizer look, or bars) with a live caption of the newest words; a control bar with mute and your level, the microphone picker, the transcript, a phone keypad and End; a transcript you can also type into; and a details panel for the session. The start button is the click that unlocks audio. Controlled: you pass the session's state and turns from your voice stack and handle the callbacks.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Voice agent web call", "Support or sales voice bot", "Voice mode of an assistant", "Agent on a phone line"],
  examples: [
    { title: "Voice Session", controls: ["Stage", "Aura Radial Grid Wave Bars", "Network", "Good Drops once Fails", "Use my microphone"], registry: ["voice-session"] },
    { title: "On a phone line, with the keypad", controls: [], registry: ["voice-session"] },
  ],
  registry: ["voice-session", "voice-visualizer", "bar-visualizer", "mic-selector", "dtmf-keypad"],
  props: [
    {
      rows: [
        { name: "agentName / agentAvatar", type: "string / ReactNode", description: "Who the call is with. The avatar defaults to a monogram." },
        { name: "status", type: "\"idle\" | \"connecting\" | \"connected\" | \"reconnecting\" | \"ended\" | \"error\"", description: "The connection. Idle, ended and error show the start button (Start call, Call again, Try again)." },
        { name: "agentState", type: "AgentState", default: "\"listening\"", description: "Listening, thinking or speaking while connected; drives the stage and the line under it." },
        { name: "visualizer", type: "\"aura\" | \"radial\" | \"grid\" | \"wave\" | \"bar\"", default: "\"aura\"", description: "The stage: a Voice Visualizer look, or Bar Visualizer." },
        { name: "agentStream / agentLevel / simulate", type: "MediaStream / number / boolean", description: "The agent's voice for the stage." },
        { name: "micStream / micLevel", type: "MediaStream / number", description: "Your microphone, for the level beside the mute button. The block never opens it." },
        { name: "muted / onMutedChange", type: "boolean / (muted) => void", default: "false", description: "Mute, from the button or the picker's switch." },
        { name: "micDevices / micDeviceId / onMicDeviceChange", type: "AudioDevice[] / string / (id) => void", description: "The microphone picker (Mic Selector). Without onMicDeviceChange it is hidden; without micDevices it lists the browser's." },
        { name: "turns", type: "VoiceTurn[]", description: "{ id, role: \"agent\" | \"user\", text, final?, latencyMs?, spoken? }, oldest first. Unfinished turns show muted and are hidden from screen readers until final; latencyMs prints \"Replied in 640 ms\". Set spoken: false on an agent reply that came as text only: screen readers read it out once final (spoken replies and the person's own turns are not read, since they were heard)." },
        { name: "transcriptOpen / defaultTranscriptOpen / onTranscriptOpenChange", type: "boolean", default: "false", description: "The transcript beside the stage (under it on phones). With it closed, the newest words show as a caption." },
        { name: "onSendText", type: "(text: string) => void", description: "A text box under the transcript, enabled while connected (not while reconnecting)." },
        { name: "onDtmf", type: "(key: DtmfKey) => void", description: "A keypad button in the control bar; the DTMF Keypad sends each key as it is pressed." },
        { name: "elapsedMs", type: "number", description: "Time on the call, for the header clock and the ended line." },
        { name: "details", type: "{ label, value }[]", description: "Rows for the details panel behind the info button: session id, region, model, codec, latency." },
        { name: "onStart / onEnd", type: "() => void", description: "Connect (the click also unlocks audio playback) and hang up." },
        { name: "error", type: "string", description: "What went wrong, under \"Could not connect\"." },
        { name: "labels", type: "Partial<VoiceSessionLabels>", description: "Every string, for translation." },
      ],
    },
  ],
  handles: [
    "Starts from a click, so the browser lets the agent's audio play (the autoplay gate), and shows Try again or Call again after an error or the end.",
    "Shows connecting, live with a clock, reconnecting with a line that says the call resumes on its own, ended with its length, and could not connect with your message.",
    "Follows the newest transcript turn unless the person scrolled up; unfinished words show muted and are not announced; the agent's reply time shows under each answer.",
    "Reads only text replies to screen readers, each as a new announcement, so the agent's spoken words and the person's own are not read over the call; turns already on screen (history) stay silent.",
    "The control bar is a labelled group of buttons with tooltips, each its own Tab stop: mute with your live level, the microphone picker, transcript and keypad toggles (aria-pressed) and End, which becomes an icon on narrow screens.",
    "Announces the connection and the agent's turn in a role=\"status\" line, not the clock.",
    "The transcript or keypad sits beside the stage on wide screens and under it on phones.",
  ],
  states: [
    { state: "Idle", moves: "The stage rests; Start call and a line about audio", timing: "none" },
    { state: "Connecting / reconnecting", moves: "The stage plays its connecting pattern; the header dot turns amber", timing: "per the visualizer" },
    { state: "Live", moves: "The stage follows listening, thinking and speaking; the caption fills in word by word", timing: "per the visualizer" },
    { state: "Muted", moves: "The mute button turns red with a crossed microphone; the line under the stage says the microphone is muted while the agent listens", timing: "120ms" },
    { state: "Ended / error", moves: "The stage goes idle and the start button returns, with the call length or the error", timing: "none" },
    { state: "Reduced motion", moves: "The stage shows a still picture per state; nothing else moves", timing: "0ms" },
  ],
  worksWith: [
    { slug: "voice-visualizer", title: "Voice Visualizer", note: "The stage's four looks." },
    { slug: "dtmf-keypad", title: "DTMF Keypad", note: "The keypad behind the control bar button." },
    { slug: "mic-selector", title: "Mic Selector", note: "The microphone picker in the control bar." },
    { slug: "call-overlay", title: "Call Overlay", note: "A small call pill that floats over the rest of an app." },
  ],
  notes: [],
  whenToUse: [
    "The main screen of a voice agent call in a web app, or the voice mode of an assistant.",
    "A support or phone-line agent that needs a keypad and a transcript.",
  ],
  whenNotToUse: [
    "A call that runs while the person keeps using the app: use [Call Overlay](/docs/call-overlay).",
    "Push-to-talk dictation into a field: use [Voice Button](/docs/voice-button).",
  ],
};

export default meta;
