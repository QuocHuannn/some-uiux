import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "transcript-viewer",
  title: "Transcript Viewer",
  description: "A transcript that follows the audio word by word: spoken words in full ink, the current one marked, the rest muted, with speakers as paragraphs. Click a word to jump there, or use the arrow keys; a waveform scrubber, the time and a speed button sit under it. Feed it timed words or per-character timings from any provider, and play an audio file, a silent clock, or your own player.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Call recording review", "Podcast or interview", "Text-to-speech preview", "Meeting notes", "Language learning"],
  examples: [
    { title: "Transcript Viewer", controls: [], registry: ["transcript-viewer"] },
    { title: "From character timings, with your own player", controls: [], registry: ["transcript-viewer"] },
  ],
  registry: ["transcript-viewer"],
  props: [
    {
      title: "TranscriptViewer",
      rows: [
        { name: "words", type: "{ text, start, end, speaker? }[]", description: "Timed words in seconds. A change of speaker starts a paragraph with the name above it." },
        { name: "alignment", type: "{ characters, starts, ends }", description: "Per-character timings, the shape most speech APIs return under some name; map their fields onto these." },
        { name: "hideTags", type: "boolean", default: "true", description: "Drop inline tags such as [laughs] and their timing." },
        { name: "src", type: "string", description: "The audio. Without it (and without currentTime) a silent clock plays the transcript at its own pace." },
        { name: "duration", type: "number", description: "Length in seconds. Default the end of the last word until the audio knows." },
        { name: "peaks", type: "number[]", description: "Peaks for the scrubber. Without them it is a flat track." },
        { name: "currentTime / playing / onPlayingChange / onSeek", type: "number / boolean / (b) => void / (s) => void", description: "Use your own player: pass its position and handle the events. No audio is made here then." },
        { name: "rates", type: "number[]", default: "[1, 1.25, 1.5, 2]", description: "Speeds the speed button cycles through; empty hides it." },
        { name: "maxHeight", type: "number | string", default: "224", description: "Height of the scrolling transcript." },
        { name: "header / label", type: "ReactNode / string", default: "– / \"Transcript\"", description: "Something above the transcript, and the region's name." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "useTranscriptPlayer", type: "({ src?, duration?, onEnded? }) => player", description: "The clock on its own: an audio element, or a silent clock computed from the wall clock so a hidden tab never drifts." },
        { name: "composeFromWords / composeFromAlignment", type: "(input) => { segments, words, end }", description: "Words and gaps from either input." },
        { name: "wordIndexAt", type: "(words, t) => number", description: "The word being said at t (binary search)." },
      ],
    },
  ],
  handles: [
    "Re-renders the words only when the current word changes, not every frame, so long transcripts stay smooth.",
    "Scrolls to keep the voice in view while playing, and leaves the reader alone for three seconds after they scroll.",
    "Keyboard: in the transcript, Left and Right move one word, Space or K plays and pauses, Home and End go to the ends; the scrubber is a real slider.",
  ],
  states: [
    { state: "Playing", moves: "The mark moves from word to word; spoken words turn to full ink", timing: "instant per word" },
    { state: "Follow", moves: "The transcript scrolls the current line to a third from the top", timing: "smooth scroll" },
    { state: "Seek", moves: "The mark jumps to the word at the new time", timing: "instant" },
    { state: "Ended", moves: "Every word in full ink", timing: "none" },
    { state: "Empty", moves: "\"No transcript yet.\"", timing: "none" },
    { state: "Reduced motion", moves: "Following jumps instead of scrolling smoothly", timing: "0ms" },
  ],
  worksWith: [
    { slug: "waveform", title: "Waveform", note: "The scrubber under the transcript, and peaksFromAudioBuffer for its bars." },
    { slug: "live-waveform", title: "Live Waveform", note: "While the call is live, before there is a transcript." },
  ],
  notes: [],
  whenToUse: [
    "Review a recording with its transcript: find a moment by reading, jump there by clicking.",
    "Preview text-to-speech with the words lighting up as they are said.",
  ],
  whenNotToUse: [
    "Captions over a video: render them in the video player.",
    "A live, still-growing transcript: render the lines as they arrive, then switch to this viewer for the recording.",
  ],
};

export default meta;
