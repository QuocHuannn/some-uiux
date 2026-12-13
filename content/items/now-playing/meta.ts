import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "now-playing",
  title: "Now Playing",
  description: "A music player on the Live Activity capsule: a pill with cover, title, level bars and play, that opens into a scrubber and controls. Your app owns playback.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "A music or podcast player in the corner of an app",
    "A mini player in a header that opens into full controls",
    "Any audio the app owns: the capsule shows state, your code plays it"
  ],
  examples: [
    {
      title: "Now Playing",
      controls: [
        "Page",
        "Light Dark",
        "Open"
      ],
      registry: [
        "now-playing"
      ],
    },
    {
      title: "Compact pill",
      controls: [],
      registry: [
        "now-playing"
      ],
    },
    {
      title: "Tiles",
      controls: [],
      registry: [
        "now-playing"
      ],
    },
    {
      title: "Remote control",
      controls: [],
      registry: [
        "now-playing"
      ],
    },
    {
      title: "Empty, pending and read-only",
      controls: [],
      registry: [
        "now-playing"
      ],
    }
  ],
  registry: [
    "now-playing"
  ],
  props: [
    {
      rows: [
        {
          name: "track",
          type: "{ title, artist, album?, duration?, cover?, hue? } | null",
          description: "What is playing; null is the empty state. `cover` is an http or data: URL or a node; without it a gradient is drawn."
        },
        {
          name: "source",
          type: "string",
          description: "Where it plays (\"Music\", a device), small above the title in the tiles."
        },
        {
          name: "position / positionUpdatedAt",
          type: "number / number (ms)",
          description: "Seconds played, and when it was read. With the second, the time runs locally between pushes and a stale push never moves it back."
        },
        {
          name: "duration",
          type: "number",
          default: "track.duration",
          description: "Seconds in the track."
        },
        {
          name: "playing / pending",
          type: "boolean",
          description: "Pending disables the controls and marks the player busy."
        },
        {
          name: "onPlayPause / onNext / onPrev",
          type: "() => void",
          description: "Next and previous are disabled without a handler."
        },
        {
          name: "onSeek",
          type: "(seconds) => void",
          description: "Optional. Without it the scrubber is a read-only progress bar."
        },
        {
          name: "volume / onVolume / muted / onMute",
          type: "number (0 to 100) / (v) => void / boolean / () => void",
          description: "Volume and mute. Each is optional."
        },
        {
          name: "size",
          type: "\"capsule\" | \"auto\" | \"large\" | \"medium\" | \"compact\"",
          default: "\"capsule\"",
          description: "Capsule is the Live Activity pill. The others are tiles that fill their container; auto picks by width (340 and 460 px)."
        },
        {
          name: "labels",
          type: "Partial<NowPlayingLabels>",
          default: "English",
          description: "Every visible and spoken string, including how the scrubber and volume are read."
        },
        {
          name: "levels",
          type: "number[] (0 to 1)",
          default: "static",
          description: "Heights of the level bars. Omit for a calm static skyline."
        },
        {
          name: "markFrom",
          type: "number",
          description: "Marks the end of the scrubber from this second."
        },
        {
          name: "expanded / defaultExpanded / onExpandedChange",
          type: "boolean",
          default: "false",
          description: "Open the card."
        },
        {
          name: "compact / tone / accent",
          type: "boolean / \"auto\" | \"inverse\" | \"surface\" / color",
          description: "Same as Live Activity."
        },
        {
          name: "useAudioPlayer(src)",
          type: "{ position, duration, playing, volume, audio, toggle, seek, setVolume }",
          description: "Optional: wires an audio element to the props above."
        }
      ]
    }
  ],
  handles: [
    "Shows cover art, title and artist, level bars and a play or pause button in one pill. Press the pill and it opens into a card with the scrubber, elapsed and remaining time, previous, next and volume.",
    "Works as a remote display: when the state is pushed from outside every second or two, give `positionUpdatedAt` and the time keeps running locally between pushes. A push a little behind the screen is ignored, so it never jumps back.",
    "Comes as a tile too: compact, medium or large, filling its container. `size=\"auto\"` picks one from the container's width; an explicit size needs no container queries, for older phones.",
    "Has an empty \"nothing playing\" state and a `pending` state that disables the controls while a command is in flight. Every string is a prop, so it can be translated. Without `onSeek` the scrubber is a read-only progress bar.",
    "Stays headless: you pass the position and the handlers. The optional useAudioPlayer hook wires one audio element to the same props.",
    "Draws a gradient cover from the title and artist when there is no art, so a track without a picture still has a stable face."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
