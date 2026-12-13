import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "video-player",
  title: "Video Player",
  description:
    "A native video element with controls of its own: play, a scrubber that shows what has buffered, time, volume, captions, speed, picture-in-picture and full screen. Every control is a real button or range input, and the usual shortcuts work while focus is inside the player.",
  section: "Components",
  category: "Media",
  usedFor: ["Generated video in a reply", "Product walkthroughs", "Call and meeting recordings", "Release notes with a clip", "Onboarding videos"],
  examples: [
    { title: "Video Player", controls: [], registry: ["video-player"] },
    { title: "In a reply", controls: ["Source", "Ready Missing file"], registry: ["video-player"] },
  ],
  registry: ["video-player"],
  props: [
    {
      rows: [
        { name: "src", type: "string | { src, type? }[]", default: "required", description: "One URL, or several encodings in order of preference (WebM first, MP4 after): the first source the browser supports plays. Changing it starts over and keeps the speed, mute and volume." },
        { name: "label", type: "string", default: "required", description: "Names the player and every control: \"Play Night market, take 2\"." },
        { name: "poster", type: "string", description: "Image shown before the first play." },
        { name: "tracks", type: "{ src, srcLang, label, kind?, default? }[]", description: "WebVTT captions or subtitles. The captions button shows when there is one; a default track starts on." },
        { name: "rates", type: "number[]", default: "[1, 1.25, 1.5, 2]", description: "Speeds the speed button cycles through. One entry hides it." },
        { name: "aspectRatio", type: "string", default: "\"16 / 9\"", description: "Frame shape, so the page does not jump when metadata loads." },
        { name: "autoPlay / muted / loop", type: "boolean", description: "Passed to the video. Browsers only autoplay muted video." },
        { name: "seekStep", type: "number", default: "5", description: "Seconds the arrow keys move; J and L move twice that." },
        { name: "onEnded / onError", type: "() => void", description: "Playback reached the end / the file could not be loaded." },
        { name: "Keyboard", type: "-", description: "Space or K play and pause, Left and Right seek, J and L jump back and forward, M mutes, C toggles captions, F goes full screen." },
      ],
    },
  ],
  handles: [
    "Draws the buffered part of the file on the scrubber, so people can see how far they can jump without waiting.",
    "Uses native range inputs for seek and volume: arrow keys, Home and End, and a spoken value like \"1 minute 5 seconds of 8 seconds\".",
    "Turns caption tracks on and off itself, since custom controls remove the browser's caption menu, and follows a default track that arrives late.",
    "Shows picture-in-picture and full screen only where the browser supports them, checked after mount so the server render matches.",
    "Shows a spinner while buffering and a quiet panel when the file cannot be loaded, and announces both.",
    "Offers a replay button at the end, and a large play target over the frame before the first play.",
  ],
  states: [
    { state: "Before play", moves: "Large play button over the first frame", timing: "instant" },
    { state: "Buffering", moves: "Spinner in the frame", timing: "spins; a still ring with reduced motion" },
    { state: "Ended", moves: "Replay icon in the frame and on the bar", timing: "instant" },
    { state: "Error", moves: "Video unavailable panel; play and seek disabled", timing: "announced" },
    { state: "Scrubber hover / focus", moves: "Track thickens, thumb appears", timing: "120ms, ease out" },
  ],
  worksWith: [
    { slug: "lightbox", title: "Lightbox", note: "Stills from the same generation run." },
    { slug: "upload-queue", title: "Upload Queue", note: "Show the clip once its upload finishes." },
  ],
  notes: [],
  whenToUse: ["Playing one video inside a page or a reply, with controls that match the rest of the interface."],
  whenNotToUse: ["A short looping background with no sound: a plain muted autoplay video.", "Audio only: use [Now Playing](/docs/now-playing)."],
};

export default meta;
