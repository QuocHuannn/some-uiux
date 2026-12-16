import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voice-recorder",
  title: "Voice Recorder",
  description:
    "A thread of voice notes with a composer that records real audio. The microphone is asked for only when you press record; a bar then shows your level as it comes in with a timer, and stopping opens a review where you play, scrub, send or bin the take. Sent notes join the thread as bubbles that play and scrub too, one at a time. A refused or missing microphone leaves a plain sentence and a way to try again.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Voice notes in a team or support chat", "Field notes where talking is quicker than typing", "Leaving a spoken answer on a ticket or a review"],
  examples: [{ title: "Voice Recorder", controls: ["Last sent", "Discarded"], registry: ["voice-recorder"] }],
  registry: ["voice-recorder"],
  props: [
    {
      rows: [
        { name: "defaultNotes", type: "VoiceNote[]", default: "[]", description: "The thread so far, oldest first: { id, src, duration, peaks, from?, meta? }. src is a URL or a loader that resolves to one the first time the note plays; peaks are 0..1 bar heights in any number; from marks a note from someone else." },
        { name: "onSend", type: "(note: VoiceNote, audio: Blob) => void", description: "Each take you send, with the recorded audio (the browser's MediaRecorder format, usually webm or mp4). Upload it here; the bubble plays from a local object URL meanwhile." },
        { name: "onDiscard", type: "() => void", description: "A take was binned with the bin button or Escape." },
        { name: "maxSeconds", type: "number", default: "90", description: "Recording stops by itself after this long and goes to review." },
        { name: "title / subtitle", type: "string", description: "Header of the thread." },
        { name: "hint", type: "string", default: "\"Press the mic and say what you need\"", description: "Line beside the record button." },
        { name: "sentMeta", type: "string", default: "\"Sent\"", description: "Small line under the notes you send." },
        { name: "label", type: "string", default: "\"Voice notes\"", description: "Accessible name of the section." },
      ],
    },
  ],
  handles: [
    "Nothing touches the microphone until record is pressed; a refusal, a missing device or an insecure page shows the reason beside the button, which then says Try recording again",
    "Recording uses the browser's MediaRecorder and reads the level from the same stream every 80ms; the bars of the take are those readings, so review and bubble show the real shape of what was said",
    "Focus follows the flow: record moves to Stop, Stop to Send, and Send or Discard back to record, all on one button that changes its job",
    "Only one note plays at a time: starting another pauses the first; any bar is a seek point by click, drag or the arrow keys",
    "The microphone, the recorder and every object URL it made are released on stop, on discard and on unmount",
  ],
  states: [
    { state: "Asking", moves: "The record button pulses while the permission prompt is up", timing: "until answered" },
    { state: "Recording", moves: "Bars scroll in from the right with the level; a red dot pulses", timing: "every 80ms" },
    { state: "Review / playing", moves: "Bars fill left to right as the take plays", timing: "per frame" },
    { state: "Sent", moves: "The thread scrolls to the new bubble", timing: "smooth" },
    { state: "Reduced motion", moves: "No pulsing; the thread jumps instead of scrolling smoothly", timing: "instant" },
  ],
  worksWith: [
    { slug: "voice-button", title: "Voice Button", note: "Push-to-talk when the words go to a model, not into a thread." },
    { slug: "live-waveform", title: "Live Waveform", note: "The microphone hook and level readings this is built on." },
    { slug: "voice-form", title: "Voice Form", note: "Filling form fields by talking." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The recorder is a named section with a named list of messages. Every control is a named button, and the playback ones carry the length (\"Play voice note from Ines, 0:12\", \"Send voice note, 0:07\"). Each waveform is a slider: arrows move a second, Page Up and Page Down five, Home and End the ends.",
        "Starting, stopping, sending, binning and microphone problems are said in a polite status line. Escape bins the take while recording or in review. The drawn bars, the live level and the timers are hidden from screen readers; the button names carry the times.",
      ],
    },
  ],
  whenToUse: ["People send short spoken messages to each other in a thread.", "Speaking is faster than typing for the person on the move."],
  whenNotToUse: ["The speech goes to a model or a transcriber: use [Voice Button](/docs/voice-button).", "A form filled by voice: use [Voice Form](/docs/voice-form)."],
};

export default meta;
