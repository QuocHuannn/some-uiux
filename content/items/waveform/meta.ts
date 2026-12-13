import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "waveform",
  title: "Waveform",
  description: "Audio as bars on a crisp canvas. A static waveform from peaks you pass (or decode from a file with one helper), a scrolling one for a recording in progress, and a scrubber you drag or move with the keyboard, with the played part in the accent colour. Bars snap to device pixels, follow the theme and repaint only when something changes.",
  section: "Components",
  category: "Data display",
  usedFor: ["Audio player", "Voice message", "Recording in progress", "Podcast or call playback", "Upload preview"],
  examples: [
    { title: "Waveform", controls: ["Bars", "Thin Regular Wide", "Align", "Center Bottom"], registry: ["waveform"] },
    { title: "Scrolling", controls: ["Speed", "Slow Normal Fast", "Paused"], registry: ["waveform"] },
    { title: "Voice messages", controls: [], registry: ["waveform"] },
  ],
  registry: ["waveform"],
  props: [
    {
      title: "Waveform",
      rows: [
        { name: "data", type: "number[]", description: "Peaks, 0 to 1. Stretched or squeezed to the bars that fit; squeezing keeps the loudest value of each bucket. An empty list draws a flat track (loading)." },
        { name: "progress", type: "number (0–1)", description: "Bars left of it take progressColor, the rest color. Leave it out for one colour." },
        { name: "color / progressColor", type: "string", default: "currentColor / accent", description: "Any CSS colour or token. The default bar colour is the text colour, so a text-* class sets it." },
        { name: "height", type: "number | string", default: "64", description: "Height in px or any CSS length. The width is the container's." },
        { name: "barWidth / barGap / barRadius", type: "number", default: "3 / 2 / half the width", description: "Bar geometry in px. Bars are centred in the width, so the spare pixels are shared by both ends." },
        { name: "minBarHeight", type: "number", default: "2", description: "Shortest bar, so silence reads as a row of dots." },
        { name: "align", type: "\"center\" | \"bottom\"", default: "\"center\"", description: "Grow from the middle (a voice) or from the bottom (a meter)." },
        { name: "fade", type: "boolean | number", default: "false", description: "Fade both ends to transparent: true for 24px, or a width." },
        { name: "label", type: "string", description: "Names the drawing (role=\"img\"). Without it the waveform is decorative and hidden from assistive tech." },
      ],
    },
    {
      title: "ScrollingWaveform",
      rows: [
        { name: "data", type: "number[]", description: "Levels to scroll through, looped. Without it, made-up speech that is the same for a seed." },
        { name: "speed", type: "number", default: "32", description: "Pixels per second, right to left." },
        { name: "paused", type: "boolean", default: "false", description: "Hold the current frame. It also holds offscreen, in a hidden tab and under reduced motion." },
        { name: "seed", type: "number", default: "1", description: "Seed of the made-up speech." },
      ],
    },
    {
      title: "WaveformScrubber",
      rows: [
        { name: "value / duration", type: "number (seconds)", description: "Where the player is and how long the audio is. A duration of 0 makes the scrubber inert." },
        { name: "onValueChange", type: "(seconds) => void", description: "Called while dragging and on each key move. Seek your player here." },
        { name: "onSeekStart / onSeekEnd", type: "() => void / (seconds) => void", description: "A drag began or ended (pause your time updates in between if they fight the thumb)." },
        { name: "step", type: "number", default: "5", description: "Seconds per arrow key. Page Up and Page Down move a tenth, Home and End go to the ends." },
        { name: "label / formatValue", type: "string / (s, d) => string", default: "\"Seek\" / spoken time", description: "The slider's name and aria-valuetext (\"1 minute 5 seconds of 3 minutes 20 seconds\")." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims it and takes it out of the tab order." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "peaksFromAudioBuffer", type: "(buffer, count) => number[]", description: "Peaks of a decoded file (all channels), scaled so the loudest is 1. Decode the file with an OfflineAudioContext first." },
        { name: "peaksFromSamples", type: "(channels, count, mode?) => number[]", description: "The same for raw Float32Array samples (the first example draws a melody it makes in the browser this way). mode \"rms\" (default) keeps the shape of loud, mastered audio; \"peak\" takes the loudest sample." },
        { name: "seededPeaks", type: "(count, seed) => number[]", description: "Placeholder speech that is identical on the server and in the browser." },
        { name: "resample / formatTime / spokenTime", type: "functions", description: "Squeeze or stretch levels, \"1:05\" and \"1 minute 5 seconds\"." },
      ],
    },
  ],
  handles: [
    "Draws bars on a canvas sized to the device pixel ratio (and any CSS zoom), every edge on a device pixel, so they stay sharp on any screen.",
    "Reads its colours from your theme tokens and repaints when the theme changes.",
    "Repaints only when the data, the size, the progress or the theme changes; the scrolling waveform runs one rAF loop and only on screen.",
    "Seeks by drag (pointer capture, touch included) or keyboard on a real slider with spoken value text.",
  ],
  states: [
    { state: "First render", moves: "Nothing; the bars appear once the size is known", timing: "none" },
    { state: "Progress changes", moves: "The played part grows with the position; the playhead moves with it", timing: "every update" },
    { state: "Hover the scrubber", moves: "The thumb scales in and a faint line follows the mouse", timing: "120ms, ease out" },
    { state: "Scrolling", moves: "Bars drift right to left at a steady speed", timing: "continuous" },
    { state: "Offscreen or hidden tab", moves: "The scrolling waveform holds its frame", timing: "none" },
    { state: "Reduced motion", moves: "The scrolling waveform shows one still, complete frame; the thumb appears without scaling", timing: "0ms" },
  ],
  worksWith: [
    { slug: "now-playing", title: "Now Playing", note: "A player with a progress bar; swap it for a WaveformScrubber." },
    { slug: "live-waveform", title: "Live Waveform", note: "Bars that follow a microphone or any live source." },
    { slug: "transcript-viewer", title: "Transcript Viewer", note: "A transcript that follows the audio, with this scrubber under it." },
  ],
  notes: [
    {
      title: "Getting peaks",
      paragraphs: [
        "Store peaks with the audio when you can (a few hundred numbers per file) and pass them as data. To work them out in the browser, fetch the file, decode it with an OfflineAudioContext and call peaksFromAudioBuffer(buffer, 240).",
        "While they load, pass an empty list: the waveform draws a flat track, so the layout does not jump when the bars arrive.",
      ],
    },
  ],
  whenToUse: [
    "A recorded clip, a voice message or a podcast where the shape of the audio helps people find their place.",
    "A recording in progress that should look alive, without a microphone reading (ScrollingWaveform).",
  ],
  whenNotToUse: [
    "Bars that follow a live microphone or an agent's voice: use [Live Waveform](/docs/live-waveform).",
    "A music player with cover, title and controls: use [Now Playing](/docs/now-playing).",
  ],
};

export default meta;
