import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "record-player",
  title: "Record Player",
  description: "Plays a sound file as one side of a record. Lift the arm and put the needle down where you want to listen, or press a groove; a plain slider and a list of tracks do the same. The gaps between the tracks are where they are in the file, and the arm creeps in as it plays. Nothing loads before the first play.",
  section: "Components",
  category: "Media",
  usedFor: [
    "A band's page, with one side to hear before buying",
    "A long recording with a few parts: rain, a set, a mixtape",
    "Sound in a museum or a shop that should look like an object"
  ],
  examples: [
    {
      title: "Record Player",
      controls: [],
      registry: [
        "record-player"
      ]
    },
    {
      title: "Rain to fall asleep to",
      controls: [
        "Connection",
        "Fine Offline"
      ],
      registry: [
        "record-player"
      ]
    }
  ],
  registry: [
    "record-player"
  ],
  props: [
    {
      title: "RecordPlayer",
      rows: [
        {
          name: "src",
          type: "string | () => string | Promise<string>",
          description: "The sound of one side. A function runs on the first play, so it can fetch a signed link; if it rejects, the player says so and Play tries again."
        },
        {
          name: "player",
          type: "RecordSound",
          description: "The result of your own useRecord(). Pass it instead of src when the rest of the page should play, pause or read the time too."
        },
        {
          name: "title / artist",
          type: "string / ReactNode",
          default: "required / -",
          description: "What is on. The title names the player and its controls."
        },
        {
          name: "duration",
          type: "number",
          default: "required",
          description: "Seconds. The tracks have their place on the record before it has loaded; the file's own length takes over then."
        },
        {
          name: "tracks",
          type: "{ title, start }[]",
          description: "In order, start in seconds. Each gets a gap on the record and a row in the list."
        },
        {
          name: "cover",
          type: "string",
          default: "a printed label",
          description: "Picture for the round label."
        },
        {
          name: "rpm",
          type: "number",
          default: "33",
          description: "Turns a minute."
        },
        {
          name: "headingLevel",
          type: "2 | 3 | 4",
          default: "3",
          description: "Level of the title."
        },
        {
          name: "onPlayingChange / onEnded",
          type: "(playing) => void / () => void",
          description: "Fired for the needle, the buttons and pauses the browser makes."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the root."
        }
      ]
    },
    {
      title: "useRecord({ src, duration, defaultTime, onTimeChange, onPlayingChange, onEnded })",
      rows: [
        {
          name: "time / duration / status / playing",
          type: "number / number / string / boolean",
          description: "Where it is now. status is idle, loading, playing, paused, ended or error."
        },
        {
          name: "play / pause / toggle / seek",
          type: "functions",
          description: "seek(seconds) moves without starting or stopping."
        }
      ]
    }
  ],
  handles: [
    "Draws grooves and gaps true to time, so where the needle lands is what you hear.",
    "Falls silent while the arm is in the air and plays from where it comes down. Beside the record, it goes back to its rest.",
    "Says under the controls where the needle would land, with the track, while it is held.",
    "Starts and stops the record like a motor, and stops turning off screen while the sound goes on.",
    "Pauses any other player of this kind on the page."
  ],
  states: [
    {
      state: "Before the first play",
      moves: "The arm rests beside the record; the length and the tracks are there",
      timing: "none"
    },
    {
      state: "Play",
      moves: "The arm swings over and comes down, the record gets up to speed",
      timing: "about 700ms"
    },
    {
      state: "Loading",
      moves: "A ring turns round the button, which now pauses",
      timing: "until sound starts"
    },
    {
      state: "Another place",
      moves: "The arm lifts, travels and comes down there",
      timing: "about 700ms"
    },
    {
      state: "Failed",
      moves: "A line under the controls. The place is kept and Play tries again",
      timing: "until Play"
    },
    {
      state: "Ended",
      moves: "The arm goes back to its rest; Play starts over",
      timing: "about 700ms"
    },
    {
      state: "Reduced motion",
      moves: "The record stands still and the arm is where it belongs at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "episode-player",
      title: "Episode Player",
      note: "Speech with chapters and a transcript."
    },
    {
      slug: "media-player",
      title: "Media Player",
      note: "A list of separate files."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The deck is a picture for screen readers: the button, the slider and the track list do everything it does. The slider moves by a second with the arrows and by 15 with Page Up and Page Down, and says the time and the track."
      ]
    },
    {
      title: "Installing",
      paragraphs: [
        "The sound comes from the hook of [Episode Player](/docs/episode-player), which is installed with it."
      ]
    }
  ],
  whenToUse: [
    "Music or sound that people listen to for its own sake, one side at a time."
  ],
  whenNotToUse: [
    "A podcast or a lecture: use [Episode Player](/docs/episode-player).",
    "A bar that follows the visitor from page to page: use [Now Playing](/docs/now-playing)."
  ]
};

export default meta;
