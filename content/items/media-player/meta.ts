import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "media-player",
  title: "Media Player",
  description:
    "A card that plays a short list of audio tracks itself, on one native audio element: a cover drawn in the track's colour (or your image), the title and byline, a scrubber with elapsed and remaining time, back five seconds, previous, play, next and repeat this track, volume with mute, a speed button, and an Up next list whose rail glides to the track that is playing. Sources can be URLs or loaders that run on first play.",
  section: "Blocks",
  category: "Media",
  usedFor: ["A lesson series, a sample pack or practice tracks", "A podcast season or an album on a product page", "Any short playlist where the page owns playback"],
  examples: [
    { title: "Media Player", controls: [], registry: ["media-player"] },
    { title: "Your tracks", controls: ["Callbacks"], registry: ["media-player"] },
  ],
  registry: ["media-player"],
  props: [
    {
      rows: [
        { name: "tracks", type: "MediaTrack[]", default: "four practice tracks made in the browser", description: "{ id, title, byline?, src, duration?, cover?, hue? }. src is a URL or a loader that returns one (sync or async), called on the first play of that track; a rejected loader shows an error line. duration (seconds) fills the list before the file loads. Without cover a pattern is drawn in hue." },
        { name: "collection", type: "string", default: "\"Practice pack, week 3\"", description: "The list's name, above the title with the track's position." },
        { name: "defaultTrackId", type: "string", default: "the first track", description: "The track shown first. Nothing plays until the listener presses Play." },
        { name: "defaultVolume", type: "number", default: "0.8", description: "Starting volume from 0 to 1." },
        { name: "speeds", type: "number[]", default: "[0.75, 1, 1.25]", description: "What the speed button cycles through. Pitch is kept by the browser." },
        { name: "autoAdvance", type: "boolean", default: "true", description: "Plays the next track when one ends. Repeat this track wins over it." },
        { name: "onTrackChange / onPlayingChange", type: "(track) => void / (playing) => void", description: "Fired after the change commits, so you can save progress or count plays." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of tracks or collection is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Play shows a spinner while the source loads or buffers, then a pause glyph that pops in; a source that answers late for a track the listener already left is ignored",
    "Previous restarts the track when more than three seconds in, otherwise goes back one; Next wraps to the first track",
    "A seek made before the first play is kept as the start position",
    "In Up next, an accent bar springs to the row that is playing and three bars beside it move only while playing, on screen and in a visible tab",
    "Speed and repeat show their state with a tint; volume 0 or mute shows a crossed speaker",
    "Long titles wrap in the header and truncate in the list; under 384px of card width the cover and padding shrink",
  ],
  states: [
    { state: "Ready", moves: "Cover, title and track number; scrubber at the start", timing: "none" },
    { state: "Loading", moves: "Spinner in the play button, aria-busy", timing: "until the browser can play" },
    { state: "Playing", moves: "Pause glyph pops in; bars move; times count", timing: "160ms pop, 900ms bar cycle" },
    { state: "Track change", moves: "Cover crossfades, the title settles in, the rail glides", timing: "280ms fade, glide spring" },
    { state: "Error", moves: "A red line under the controls names the track; the rest of the list still plays", timing: "instant" },
    { state: "Reduced motion", moves: "No bars, pop, crossfade or glide; every control and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "now-playing", title: "Now Playing", note: "A capsule for the same playback once the listener leaves the page." },
    { slug: "video-player", title: "Video Player", note: "The same controls for video." },
    { slug: "voice-button", title: "Voice Button", note: "Record a take to add to the list." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by the track title. The scrubber and the volume are built on the browser's own sliders: arrows, Page Up and Page Down, Home and End all work, and they read out values such as \"0:09 played, 0:23 left\" and \"80%\" or \"Muted\".",
        "Every control is a button with a specific name: Play or Pause (the card is already named by the track), Play or Pause with the title on each Up next row, Back 5 seconds, Previous track, Next track, Mute or Unmute, and Repeat this track as a pressed toggle. The speed button says the current speed and the next one.",
        "Up next is one tab stop: Arrow Up and Arrow Down move between rows, Home and End jump to the ends, and Enter or Space plays the row (or pauses the current one). The current row has aria-current. Track changes the listener makes and load errors are announced politely.",
      ],
    },
    {
      title: "Real audio",
      paragraphs: [
        "Pass URLs in src, or a loader that fetches a signed URL when the track is first played. The audio element uses preload=\"none\", so nothing downloads until Play.",
      ],
    },
  ],
  whenToUse: ["A page that plays a handful of tracks in order and needs full controls.", "Practice material, lessons or episodes where seeking back and repeating matter."],
  whenNotToUse: [
    "A small player that follows the listener around the app: use [Now Playing](/docs/now-playing).",
    "Video: use [Video Player](/docs/video-player).",
    "Recording audio: use [Voice Button](/docs/voice-button).",
  ],
};

export default meta;
