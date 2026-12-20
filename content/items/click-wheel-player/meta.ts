import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "click-wheel-player",
  title: "Click Wheel Player",
  description:
    "A pocket music player driven by a scroll wheel. Circle the ring and the highlight walks the menu with a soft tick per row, faster the longer you spin; press the centre to choose, the top to go back, the sides to skip (hold to rewind or fast-forward) and the bottom to play. On Now playing the wheel sets the volume or scrubs the song. Songs, artists, playlists, shuffle, repeat; real audio or a silent clock; full keyboard path and announcements.",
  section: "Components",
  category: "Media",
  usedFor: [
    "A playful music or podcast corner on a personal site, a portfolio or a launch page",
    "An in-store or studio playlist controller where browsing should feel like an object",
    "Demonstrating a list with a physical, rotary input: menus, settings, a radio of stations",
  ],
  examples: [
    { title: "Click Wheel Player", controls: ["Body", "Sage · Chalk · Graphite · Coral"], registry: ["click-wheel-player"] },
    { title: "Shop playlist", controls: [], registry: ["click-wheel-player"] },
  ],
  registry: ["click-wheel-player"],
  props: [
    {
      rows: [
        { name: "tracks", type: "WheelTrack[]", description: "{ id, title, artist, album?, duration, src? }. Songs and Artists list them by name. A track with src plays through one audio element; without it a silent clock runs for duration seconds." },
        { name: "playlists", type: "{ id: string; name: string; trackIds: string[] }[]", description: "Shown under Playlists in this order; unknown ids are skipped. The Playlists row is hidden when there are none." },
        { name: "title", type: "string", default: '"Music"', description: "Title of the top menu, in the screen's status bar." },
        { name: "tint", type: '"sage" | "chalk" | "graphite" | "coral"', default: '"sage"', description: "Body, ring and highlight colours." },
        { name: "defaultSettings", type: "{ shuffle?: boolean; repeat?: \"off\" | \"one\" | \"all\"; clicks?: boolean }", default: "{ shuffle: false, repeat: \"off\", clicks: true }", description: "Starting values of the Settings menu. Clicks are the soft ticks of the wheel, made with Web Audio after the first press." },
        { name: "defaultVolume", type: "number", default: "60", description: "Starting volume, 0 to 100." },
        { name: "onTrackChange", type: "(track: WheelTrack | null) => void", description: "Called when another track starts, from a menu, a skip, shuffle or the end of the last one." },
        { name: "label", type: "string", default: '"Music player"', description: "Accessible name of the player." },
        { name: "className / style", type: "string / CSSProperties", description: "The root's class and style. The player fills its width up to 420px and scales everything with it." },
      ],
    },
  ],
  handles: [
    "Rotation is read from the angle around the wheel's centre, ignores the dead zone in the middle, and needs 8° of travel to reverse so a wobble at the turn does not tick back",
    "One row per 15°, climbing to 2, 3, 5 and 8 rows per step on a steady fast spin, so long lists are quick and slow turns are exact",
    "The ring takes every press: a press that turns scrolls, one that does not is a tap on the button under it, and a hold on a side seeks in growing steps",
    "Pointer capture keeps a turn going outside the ring; losing capture ends the turn without a tap, and a mouse let go outside the window cannot keep scrolling on hover",
    "Keyboard: the wheel is one Tab stop (arrows turn and choose, Escape or Backspace go back, Space plays, Page keys skip), and every ring button is a real button where a held Enter or Space seeks",
    "Rows, volume, scrub position and playback changes are announced politely, debounced while spinning, and only for your own actions",
    "The clock redraws only while playing, on screen and in a visible tab; the silent clock keeps true time across a hidden tab",
  ],
  states: [
    { state: "Turn", moves: "Highlight steps through rows with a tick each", timing: "one row per 15°" },
    { state: "Open or back", moves: "Screen slides in from the side it came from", timing: "200ms" },
    { state: "Volume", moves: "Progress bar becomes a volume bar", timing: "1.6 s after the last step" },
    { state: "Scrub", moves: "A diamond rides the bar; the wheel moves 2 s per step", timing: "4 s idle, or Back" },
    { state: "Reduced motion", moves: "Screens change without sliding; the centre does not press in", timing: "instant" },
  ],
  worksWith: [
    { slug: "media-player", title: "Media Player", note: "A conventional audio card with a scrubber and an Up next list." },
    { slug: "now-playing", title: "Now Playing", note: "A headless player tile for audio your app already controls." },
    { slug: "knob", title: "Knob", note: "A single rotary value, for a volume or a dial." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The player is a named group. The wheel is focusable and described by its keys; the screen is a picture of the state, so everything on it is also spoken through a polite live region when you move: the row and its position, menu names, the playing track, the volume and the scrub time. The ring buttons are named (Back, Previous track, Next track, Play or Pause) and the centre is named for what it does on each screen.",
      ],
    },
    {
      title: "Audio",
      paragraphs: [
        "Give tracks a src to play real files (served with CORS if they come from another origin). Without src, a silent clock runs for each track's duration, which is enough for a demo or for driving something else through onTrackChange. Browsers start sound only after a press, so the first tick and the first track begin on the first interaction.",
      ],
    },
  ],
  whenToUse: ["A small library browsed for fun, where the wheel is part of the charm."],
  whenNotToUse: [
    "The main audio player of a product, or long queues managed with search: use [Media Player](/docs/media-player).",
    "Picking one value on a dial: use [Knob](/docs/knob).",
  ],
};

export default meta;
