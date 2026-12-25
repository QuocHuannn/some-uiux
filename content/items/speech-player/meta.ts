import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "speech-player",
  title: "Speech Player",
  description: "Listen to an AI reply. Listen in the reply's action row becomes a small player in the same slot: play, a bar you can drag with the times, speed, a voice menu and close. A thin bar slides under the word being spoken and the words already read fade back, so the eye can follow. Speech comes from your TTS call with word timings; without one the player keeps time silently, and nothing plays until someone presses Listen.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Read-aloud for chat answers", "Hands-free briefings and summaries", "Accessibility for long replies", "Trying TTS voices on real copy"],
  examples: [
    { title: "Speech Player", controls: ["Next voice request", "Succeeds Fails"], registry: ["speech-player", "segmented-control"] },
    { title: "In a chat column", controls: [], registry: ["speech-player"] },
  ],
  registry: ["speech-player"],
  props: [
    {
      rows: [
        { name: "text", type: "string", default: "a sample reply", description: "What is read. Blank lines start paragraphs; the marker moves one space-separated word at a time. Strip markdown first." },
        { name: "synthesize", type: "({ text, voice, signal }) => Promise<{ src?, timings?, duration? }>", description: "Your TTS call. src is an audio URL; timings are { start, end } in ms per word, from your provider's alignment. Missing timings are estimated from the text and fitted to the audio length. Throw an Error with a short message to show it beside Try again. The signal aborts on a voice change, close and unmount. Without synthesize the player simulates timing and plays no sound." },
        { name: "voices / voice / defaultVoice / onVoiceChange", type: "SpeechVoice[] / string / string / (v) => void", default: "Iris, Otto, June", description: "{ id, name, description? } in the voice menu. Switching while reading fetches the new voice and resumes at the start of the word being spoken." },
        { name: "speed / defaultSpeed / onSpeedChange", type: "1 | 1.25 | 1.5 | 2", default: "1", description: "The speed button cycles through the four steps." },
        { name: "onPlay / onPause / onEnd / onSeek", type: "(e: SpeechEvent) => void", description: "Playback events with time and duration (ms, 1× timeline), wordIndex, voice and speed. onSeek fires once per released drag, key press or word click." },
        { name: "simulated", type: "boolean", default: "true without synthesize", description: "Your own text has a Listen button only with synthesize or with simulated set. The audio is a stand-in: the voice menu and the announcements say that no sound plays." },
        { name: "author", type: "{ name, mark? } | null", default: "for the sample, { name: \"Lumen Swift 2\" }", description: "The line above the reply. null hides it, and so does leaving it out beside your own text." },
        { name: "actions", type: "ReactNode | null", default: "Copy", description: "Buttons after Listen in the row. null shows Listen alone." },
        { name: "variant", type: "\"card\" | \"plain\"", default: "\"card\"", description: "plain drops the surface and padding for a chat column." },
        { name: "Helpers", type: "functions", description: "estimateTimings(text), fitTimings(timings, ms) and simulateSpeech(request, { delay?, fail? }) are exported." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of text or voices is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Nothing plays on load: the player opens when Listen is pressed and starts there, which is also the click that browsers require before they allow audio. If the browser still holds the audio back, the player waits paused.",
    "While a voice loads, its name shimmers beside the button; if loading fails the reply stays, the reason shows and the button becomes Try again.",
    "While sound plays, a frame loop moves the bar by setting its transform; React only hears about a new word or a new whole second, and the loop stops on pause.",
    "The marker under the spoken word slides along a line in 120ms divided by the speed and jumps to the next line without sweeping across; read words turn muted. Clicking a word jumps there.",
    "Each voice is fetched once per text: listening again or returning to an earlier voice needs no new request. Changing the text clears what was fetched.",
    "On a card under 420px wide the remaining length is hidden to give the bar more room.",
  ],
  states: [
    { state: "Row", moves: "Listen and the row's actions", timing: "none" },
    { state: "Opening / closing", moves: "The row and the player swap in place with a short fade and rise; the card keeps its height", timing: "160ms" },
    { state: "Loading a voice", moves: "Spinner in play, shimmering label", timing: "1.6s shimmer loop" },
    { state: "Playing", moves: "Bar fills, marker slides, read words mute", timing: "per frame; 150ms ÷ speed slide" },
    { state: "Paused / finished / failed", moves: "Play, Replay or Try again swaps its icon in place", timing: "160ms" },
    { state: "Reduced motion", moves: "Marker jumps, no shimmer or fades; every state and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "transcript-viewer", title: "Transcript Viewer", note: "For a recording with speakers and a waveform, rather than one reply read aloud." },
    { slug: "message-actions", title: "Message Actions", note: "The full action bar under a message; pass your own actions here to match it." },
    { slug: "menu", title: "Menu", note: "Installed with it: the voice menu uses radio rows." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The reply is a labelled section; the player is a group named after the voice. The round button is named for what it will do next (Play, Pause, Replay, Try again), and reads Loading voice, marked aria-disabled, while a request runs. Listen is described by the reply's text.",
        "The bar is a slider: Left and Right move 5 seconds, Page Up and Page Down 15, Home and End jump to the ends, and Space or K plays and pauses; its value text reads like 0:07 of 0:24 and changes once a second. The voice menu is a menu of radio rows with the current voice checked.",
        "A polite status line says when a voice is being prepared, reading starts (and that the simulation makes no sound), pauses, speed and voice changes, the end, and failures. Escape anywhere in the reply closes the player, and focus goes back to Listen; opening puts it on play.",
      ],
    },
  ],
  whenToUse: ["An assistant reply or summary people may want to hear, with the spoken word easy to follow on screen."],
  whenNotToUse: [
    "Reviewing a recorded call with speakers: use [Transcript Viewer](/docs/transcript-viewer).",
    "Turning speech into text: use [Dictation Button](/docs/dictation-button).",
  ],
};

export default meta;
