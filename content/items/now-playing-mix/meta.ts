import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "now-playing-mix",
  title: "Now Playing Mix",
  description: "Now Playing with a live waveform from the real audio, an up-next queue and smooth transitions between tracks.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "A player with a live waveform that follows the real audio",
    "A queue under the player: tap any row to play it",
    "DJ-style track changes: the end of one song overlaps the start of the next"
  ],
  examples: [
    {
      title: "Now Playing Mix",
      controls: [],
      registry: [
        "now-playing-mix"
      ],
    },
    {
      title: "Mid-transition",
      controls: [],
      registry: [
        "now-playing-mix"
      ],
    },
    {
      title: "Listen",
      controls: [],
      registry: [
        "now-playing-mix"
      ],
    }
  ],
  registry: [
    "now-playing-mix"
  ],
  props: [
    {
      rows: [
        {
          name: "audio",
          type: "HTMLAudioElement | null",
          description: "The element whose level drives the bars (useAudioPlayer().audio)."
        },
        {
          name: "queue / currentId / onSelect",
          type: "QueueItem[] / string / (item) => void",
          description: "The up-next list inside the card."
        },
        {
          name: "smooth / onSmoothChange",
          type: "boolean / (v) => void",
          description: "The Smooth transitions switch. No handler, no switch."
        },
        {
          name: "mix / nextTrack",
          type: "Crossfade / track",
          description: "What useCrossfade reports and the track being mixed in."
        },
        {
          name: "useCrossfade({ current, next, duration, curve, bpm, beatOffset, enabled, onDone })",
          type: "Crossfade",
          default: "6s, equal-power",
          description: "Two audio elements through two gain nodes. Starts `duration` seconds before the end, or the bar before that when `bpm` is given."
        },
        {
          name: "useAudioLevels(audio, active, bars)",
          type: "number[] | undefined",
          default: "5 bars",
          description: "The level of an audio element, one array per frame."
        }
      ]
    }
  ],
  handles: [
    "Reads the audio's level with an AnalyserNode and feeds it to the bars, one value per frame. Reduced motion keeps the calm static bars.",
    "Lists an up-next queue inside the open card. Rows are buttons, the playing row is marked.",
    "Smooth transitions: with the toggle on, the next track starts under the current one `duration` seconds before its end (6 by default), and the gains cross on an equal-power curve so the loudness stays even. The card shows both covers, a \"Mixing into\" line and the curve, and the scrubber marks the mix zone.",
    "With a `bpm` the start snaps back to the bar before it, so the tracks change on a downbeat."
  ],
  states: [
    {
      state: "Mix zone",
      moves: "The end of the scrubber is marked",
      timing: "none"
    },
    {
      state: "Mixing",
      moves: "Old cover fades out, new cover fades in, the curve shows where you are",
      timing: "follows the audio"
    },
    {
      state: "Reduced motion",
      moves: "Static bars; the transition itself still happens, it is audio",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "now-playing",
      title: "Now Playing",
      note: "The player it extends."
    },
    {
      slug: "live-activity",
      title: "Live Activity",
      note: "The capsule underneath."
    }
  ],
  notes: [],
  whenToUse: [
    "A player with bars that follow the real audio and an up-next queue.",
    "Track changes that overlap, so a playlist flows instead of stopping between songs."
  ],
  whenNotToUse: [
    "A basic player with static bars: use [Now Playing](/docs/now-playing).",
    "Tempo detection or beat matching: give the bpm you know."
  ]
};

export default meta;
