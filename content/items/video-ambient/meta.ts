import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "video-ambient",
  title: "Video Ambient",
  description:
    "Light from a playing video, spilling onto the page around it. Wrap any player and a soft glow in the colours of the current picture follows it from shot to shot. The colours come from the video itself, read a few times a second and only while it plays in view. Works with the kit's player, a plain video element or your own.",
  section: "Components",
  category: "Media",
  usedFor: ["A film, trailer or showreel at the top of a page", "A course or talk player in a dark room theme", "A muted loop that should feel lit rather than boxed in"],
  examples: [{ title: "Video Ambient", controls: ["Light", "On Off"], registry: ["video-ambient", "video-player"] }],
  registry: ["video-ambient"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "Anything that holds a <video>. The first one found is used, also when the player swaps it for a new source." },
        { name: "on", type: "boolean", default: "true", description: "Turns the light off without touching the player." },
        { name: "intensity", type: "number", default: "0.8", description: "How bright the light is, 0 to 1." },
        { name: "spread", type: "number", default: "56", description: "Room kept around the player for the light, in px, and never more than 9% of the width. Pull the block out with a negative margin to line the player up with the text." },
        { name: "sampleRate", type: "number", default: "10", description: "How often the colours are read while the video plays, per second, 1 to 30." },
        { name: "className", type: "string", description: "Classes for the box around the light and the player." },
      ],
    },
  ],
  handles: [
    "Lays each reading over the last one bit by bit, so a hard cut in the video eases through the light.",
    "Fades out inside its own room on all four sides: no cut edge, no sideways scroll on a phone.",
    "Stops with the video, off screen and in a hidden tab, and reads the picture again after a pause or a jump.",
    "Starts from the poster while the video has not loaded, or from its first frame when there is no poster.",
    "Reads nothing back from the canvas, so a video from another site works without CORS headers.",
  ],
  states: [
    { state: "First picture", moves: "The light fades in", timing: "500ms" },
    { state: "Playing", moves: "Colours follow the picture, eased over about half a second", timing: "10 readings a second" },
    { state: "Paused or sought", moves: "The light takes the colours of the frame on show", timing: "instant" },
    { state: "Reduced motion", moves: "One still glow, from the first frame, the pause or the jump", timing: "0ms" },
  ],
  worksWith: [
    { slug: "video-player", title: "Video Player", note: "The player in the example." },
    { slug: "glow-effect", title: "Glow Effect", note: "A glow in your own colours, for a button or a card." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: ["The light is decoration: hidden from screen readers, out of the way of the pointer and left out of print. It never starts a video. Text next to the player should keep its contrast on the plain page background; keep it outside the light's room."],
    },
  ],
  whenToUse: ["One video that is the point of the page."],
  whenNotToUse: ["Several videos on one screen: each reads its own frames, and the lights fight.", "Colour-critical footage, where a tinted surround misleads the eye."],
};

export default meta;
