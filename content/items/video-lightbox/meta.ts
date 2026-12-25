import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "video-lightbox",
  title: "Video Lightbox",
  description: "A video cover that grows into a player and shrinks back into its place on the page. The film is fetched when somebody presses the cover and not before, starts with its sound, and stops the moment it closes. Captions, speed, full screen and the usual keys come with the player.",
  section: "Components",
  category: "Media",
  usedFor: [
    "A film inside an article or a listing that deserves more than its column",
    "Short lessons side by side, each opened when needed",
    "Product and house tours that should cost nothing until they are watched"
  ],
  examples: [
    {
      title: "Video Lightbox",
      controls: [],
      registry: [
        "video-lightbox"
      ]
    },
    {
      title: "Before the first class",
      controls: [],
      registry: [
        "video-lightbox"
      ]
    },
    {
      title: "A film that is missing",
      controls: [
        "File",
        "There Missing"
      ],
      registry: [
        "video-lightbox"
      ]
    }
  ],
  registry: [
    "video-lightbox"
  ],
  props: [
    {
      rows: [
        {
          name: "src",
          type: "string | { src, type? }[]",
          default: "required",
          description: "The film, or several encodings in order of preference. Not requested before the cover is pressed."
        },
        {
          name: "poster",
          type: "string",
          default: "required",
          description: "The cover, also shown while the film loads."
        },
        {
          name: "title",
          type: "string",
          default: "required",
          description: "On the cover and under the player. Names both the button and the dialog."
        },
        {
          name: "length",
          type: "string",
          description: "As people read it, \"1:24\"."
        },
        {
          name: "description",
          type: "ReactNode",
          description: "A line under the title in the player."
        },
        {
          name: "tracks",
          type: "VideoTrack[]",
          description: "Caption files (WebVTT): { src, srcLang, label, default? }. The captions button shows when there is one."
        },
        {
          name: "ratio",
          type: "number",
          default: "16 / 9",
          description: "Width over height of the film. The dialog is as big as fits the screen in that shape."
        },
        {
          name: "muted / loop",
          type: "boolean / boolean",
          default: "false / false",
          description: "Start without sound; play again at the end."
        },
        {
          name: "onOpenChange / onEnded / onError",
          type: "(open) => void / () => void / () => void",
          description: "onEnded fires when it has been watched to the end, onError when no encoding could be played."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the cover."
        }
      ]
    }
  ],
  handles: [
    "Requests nothing but the cover until it is pressed, also with a dozen on one page.",
    "Grows out of the cover and goes back into it with the browser's view transitions, and with a transform where those are missing.",
    "Fits the film, its controls and the title on the screen in any shape, a phone on its side included.",
    "Takes the player away as it closes, so no sound runs on behind the page."
  ],
  states: [
    {
      state: "Cover pressed",
      moves: "The cover grows to its place in the dialog and the film starts",
      timing: "320ms"
    },
    {
      state: "Hover on the cover",
      moves: "The picture comes 2% closer",
      timing: "slow (280ms)"
    },
    {
      state: "Close",
      moves: "The film stops and the cover shrinks back; focus returns to it",
      timing: "240ms"
    },
    {
      state: "File missing",
      moves: "The player says so where the film would be; the title stays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The dialog opens and closes at once. The film still plays: it was asked for",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "video-player",
      title: "Video Player",
      note: "The player on its own, in the page."
    },
    {
      slug: "video-ambient",
      title: "Video Ambient",
      note: "Light from the film around a player."
    },
    {
      slug: "lightbox",
      title: "Lightbox",
      note: "The same for photos."
    }
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Enter or Space on the cover opens it with focus on the player: Space or K plays and pauses, the arrows seek, M mutes, C switches captions, F fills the screen. Tab goes through the controls to Close, and Escape closes from anywhere. On touch, a pull down closes it as well."
      ]
    }
  ],
  whenToUse: [
    "A film that is an extra to the page and wants the whole screen for a minute."
  ],
  whenNotToUse: [
    "The film is what the page is for: put [Video Player](/docs/video-player) in it.",
    "A silent loop as decoration: use a plain video element with a poster."
  ]
};

export default meta;
