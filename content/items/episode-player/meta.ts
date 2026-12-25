import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "episode-player",
  title: "Episode Player",
  description:
    "Plays one podcast episode from a real audio file: a waveform split into chapters that you drag, a chapter list, a transcript that follows along and jumps when you press a line, bookmarks, speed, skip and resume. Nothing loads until Play, a failed file keeps your place, and a hook lets the rest of the page drive it.",
  section: "Blocks",
  category: "Media",
  usedFor: ["A podcast episode page with chapters and a transcript", "Audio guides, lessons and guided exercises", "Long recordings that people come back to"],
  examples: [
    { title: "Episode Player", controls: [], registry: ["episode-player"] },
    { title: "One minute to breathe", controls: [], registry: ["episode-player"] },
    { title: "Pick up where you left off", controls: ["Connection", "Saved place"], registry: ["episode-player"] },
  ],
  registry: ["episode-player"],
  props: [
    {
      title: "EpisodePlayer",
      rows: [
        { name: "src", type: "string | () => string | Promise<string>", description: "The sound. A function runs on the first Play, so it can fetch a signed link; if it rejects, the player says so and Play tries again. A new URL starts a new episode; with a function, change the `key`." },
        { name: "player", type: "Episode", description: "The result of your own useEpisode(). Pass it instead of src when timestamps in the show notes, a sticky bar or anything else should play and jump too." },
        { name: "title / show / meta / cover", type: "string / string / ReactNode / ReactNode", description: "What is playing. The cover is any square image or drawing." },
        { name: "duration", type: "number", description: "Seconds. Shown until the file has loaded; give it, or chapters have no place on the waveform before the first Play." },
        { name: "peaks", type: "number[]", default: "a flat track", description: "Loudness from 0 to 1. Make them once on your server, or with peaksFromAudioBuffer from Waveform." },
        { name: "chapters", type: "{ title, start }[]", description: "Start in seconds. A chapter runs until the next one." },
        { name: "transcript", type: "{ start, text, speaker? }[]", description: "One entry per sentence or so. The speaker is named when it changes." },
        { name: "bookmarks / defaultBookmarks / onBookmarksChange", type: "number[] / number[] / (seconds) => void", description: "Saved moments in seconds, controlled or not." },
        { name: "bookmarkable", type: "boolean", default: "true", description: "Offer bookmarks at all." },
        { name: "defaultTime / onTimeChange", type: "number / (seconds) => void", default: "0 / -", description: "Where to start, and the position about once a second while playing and after every jump. Save one and pass it back as the other." },
        { name: "skip / speeds", type: "[number, number] / number[]", default: "[15, 30] / [0.75, 1, 1.25, 1.5, 2]", description: "Seconds back and forward; an empty speeds list hides the menu." },
        { name: "defaultPanel / panelHeight / headingLevel", type: "\"chapters\" | \"transcript\" | \"bookmarks\" / number / 2 | 3 | 4", default: "the first there is / 264 / 3", description: "The open list, how tall the lists are, and the level of the title." },
        { name: "onPlayingChange / onEnded", type: "(playing) => void / () => void", description: "Fired for the buttons here, media keys and pauses the browser makes." },
      ],
    },
    {
      title: "useEpisode({ src, duration, defaultTime, onTimeChange, onPlayingChange, onEnded })",
      rows: [
        { name: "time / duration / status / rate", type: "number / number / \"idle\" | \"loading\" | \"playing\" | \"paused\" | \"ended\" | \"error\" / number", description: "Where it is now." },
        { name: "playing", type: "boolean", description: "The listener asked for sound: true while it loads as well." },
        { name: "play / pause / toggle / seek / setRate", type: "functions", description: "seek(seconds) moves without starting or stopping. Before the file has loaded it sets where Play will start." },
      ],
    },
  ],
  handles: [
    "Nothing is downloaded until Play. A jump before that is kept as the starting point.",
    "Dragging moves the playhead and shows the time and chapter; the sound jumps once, when you let go.",
    "Pressing a chapter, a line or a bookmark plays from there.",
    "The transcript and the chapter list follow the sound, also after you press a row. They stop when you scroll away, and offer the way back.",
    "A bookmark within three seconds of now is taken away by the same button that made it.",
    "Starting one episode pauses the other one on the page.",
    "Media keys, headphones and the lock screen can play, pause and skip.",
    "Elapsed and remaining time always add up to the length.",
  ],
  states: [
    { state: "Before the first Play", moves: "Length, chapters and transcript are there; no sound is fetched", timing: "none" },
    { state: "Loading", moves: "A ring turns round the button, which now pauses", timing: "until sound starts" },
    { state: "Playing", moves: "The waveform fills, the chapter and the line move on", timing: "with the sound" },
    { state: "Failed", moves: "A line under the controls. The place is kept and Play tries again", timing: "until Play" },
    { state: "Ended", moves: "The button reads Play again and starts from the top", timing: "none" },
    { state: "Reduced motion", moves: "Lists jump instead of scrolling, the ring stands still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "waveform", title: "Waveform", note: "The bars, and helpers that turn a decoded file into peaks." },
    { slug: "media-player", title: "Media Player", note: "Several short tracks that play one after another." },
    { slug: "transcript-viewer", title: "Transcript Viewer", note: "Word by word, when you have word timings." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "On the waveform, Left and Right move five seconds, Page Up and Page Down go to the next and previous chapter, Home and End go to the ends and Space plays or pauses.",
        "Each list is one Tab stop. Up, Down, Home and End move between rows, Enter plays from the row. While you move through the rows with the keyboard the list holds still, and offers the way back once the current row is out of sight.",
      ],
    },
    {
      title: "Screen readers",
      paragraphs: ["The transcript is plain text in order and is not read out as it moves, because it would talk over the episode. Jumps and bookmarks are announced politely."],
    },
  ],
  whenToUse: ["One recording with parts people want to find again.", "Speech that should also be readable."],
  whenNotToUse: ["A list of tracks: use [Media Player](/docs/media-player).", "A capsule that follows the listener round the app: use [Now Playing](/docs/now-playing).", "Reading an answer aloud: use [Speech Player](/docs/speech-player)."],
};

export default meta;
