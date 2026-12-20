import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "media-between-text",
  title: "Media Between Text",
  description:
    "A line of text whose words part to let a small image or a muted video open up between them: on hover and focus, when the line comes into view, or on your cue. The line is laid out open from the start, so the text around it never moves; only the words slide and the picture unclips.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["A hero headline with a glimpse of the product or the place", "A link that shows what is behind it on hover", "An editorial title with a short looping clip"],
  examples: [
    { title: "Media Between Text", controls: ["Trigger", "Hover In view Button", "Media", "Image Video", "Open"], registry: ["media-between-text"] },
    { title: "Video in a headline", controls: [], registry: ["media-between-text"] },
  ],
  registry: ["media-between-text"],
  props: [
    {
      rows: [
        { name: "before / after", type: "string", description: "The words on each side of the media. Keep each side short so the line opens on one row." },
        { name: "src", type: "string", description: "Image or video URL." },
        { name: "type", type: '"image" | "video"', default: "from the extension", description: "Video for .mp4, .webm, .mov and .m4v, otherwise image. Videos are muted, loop and play inline." },
        { name: "poster", type: "string", description: "A still for the video, shown before it loads and under reduced motion." },
        { name: "alt", type: "string", default: '""', description: "Describes the media for screen readers. Empty (the default) treats it as decoration, so they hear only the words." },
        { name: "as", type: '"h1" | "h2" | "h3" | "h4" | "p" | "span" | "div"', default: '"p"', description: "The element to render. Use span inside a link or button." },
        { name: "trigger", type: '"hover" | "view" | "manual"', default: '"hover"', description: "Hover opens while the pointer is over the line or focus is on it or on the link around it; on screens without hover it opens in view instead. View opens once when the line is mostly visible. Manual follows open." },
        { name: "open", type: "boolean", description: "The open state for trigger=\"manual\"." },
        { name: "duration", type: "number", default: "600", description: "Ms the words take to part." },
        { name: "mediaClassName", type: "string", default: '"h-[0.8em] w-[1.6em]"', description: "Size and radius of the media box. Sizes in em follow the type." },
        { name: "className / style", type: "-", description: "On the root, where the type is set." },
      ],
    },
  ],
  handles: [
    "Lays the line out open from the first frame and closes it with transforms, so opening never shifts the text or the page around it",
    "Measures how far each side slides from the open layout, again on resize and when the fonts load",
    "Leaves a side in place when it has wrapped onto another line",
    "Plays a video only while it is open, on screen and in a visible tab",
  ],
  states: [
    { state: "Closed", moves: "The words sit a space apart; the media is clipped to nothing between them", timing: "none" },
    { state: "Open", moves: "The words slide apart while the media unclips from its centre and settles from a slight zoom", timing: "duration (600 ms)" },
    { state: "Reduced motion", moves: "Open from the start; a video shows its first frame or poster and does not play", timing: "none" },
  ],
  worksWith: [
    { slug: "animated-underline", title: "Animated Underline", note: "A quieter hover for the other links on the page." },
    { slug: "word-rotate", title: "Word Rotate", note: "A headline that changes a word instead of showing a picture." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers hear the words once as plain text. Give alt only when the media adds something the words do not say.",
        "Hover also opens on keyboard focus of the line or the link around it. Touch screens have no hover, so a hover line opens when it comes into view.",
        "The video is muted and has no controls; keep it short and quiet. It stops offscreen, in hidden tabs and when the line closes, and never plays under reduced motion.",
      ],
    },
  ],
  whenToUse: ["A short headline or link where a picture adds flavour."],
  whenNotToUse: ["Media people need to see or control: show it at full size with controls.", "Long sentences that wrap: the sides only slide when they share the media's line."],
};

export default meta;
