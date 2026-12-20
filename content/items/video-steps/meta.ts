import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "video-steps",
  title: "Video Steps",
  description:
    "A looping clip beside the steps it shows: the list follows playback, opening the current step's note and filling a thin progress line, and a click jumps the clip there. Sync a muted video, or draw the clip in HTML and CSS on the component's own clock. Plays only on screen; never by itself under reduced motion.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "A product walkthrough on a landing page, where a short screen recording needs captions a visitor can jump between",
    "Onboarding and help pages that pair a how-to clip with the written steps",
    "Feature pages built with no video file at all: an animated HTML mock of the product, timed to the steps",
  ],
  examples: [
    { title: "Video steps", controls: [], registry: ["video-steps"] },
    { title: "With a video file", controls: [], registry: ["video-steps"] },
  ],
  registry: ["video-steps"],
  props: [
    {
      rows: [
        { name: "steps", type: "{ title: ReactNode; description?: ReactNode; start: number }[]", description: "The steps and the second each one starts. Order does not matter; they are sorted by start." },
        { name: "src / poster", type: "string", description: "A muted, looping video to follow. Keep it short and silent." },
        { name: "scene", type: "(index: number) => ReactNode", description: "Draw the clip yourself instead of a video. The stage carries --su-step-progress and --su-clip-progress (0 to 1) for CSS motion inside it." },
        { name: "duration", type: "number", default: "12", description: "Length of a scene clip in seconds; a video uses its own length." },
        { name: "clipLabel", type: "string", description: "A description of the clip for screen readers (the clip itself is hidden from them)." },
        { name: "layout", type: "\"side\" | \"stack\"", default: "\"side\"", description: "Clip beside the list (stacked below 768px) or always above it." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Start when a quarter of it is on screen. Never under reduced motion." },
        { name: "clipClassName", type: "string", default: "aspect-video", description: "Classes for the clip frame." },
        { name: "labels", type: "{ play?; pause?; steps? }", description: "Names of the play button and the step list." },
        { name: "onStepChange", type: "(index: number) => void", description: "Called when playback or a click moves to another step." },
      ],
    },
  ],
  handles: [
    "One clock for both kinds of clip: it reads the video's time, or advances its own with a capped step so a tab that comes back does not jump",
    "Plays only while a quarter of it is visible and the tab is visible; Pause is remembered until the visitor presses Play",
    "Clicking a step seeks there and keeps playing if it was; a paused clip shows the step's first moment",
    "The current step is marked with aria-current and its note opens; the progress line runs from the inline start, so it fills the right way in RTL",
    "Step buttons never unmount or disable, so focus stays where the visitor put it while the list follows the clip",
  ],
  states: [
    { state: "Playing", moves: "Current step marked, note open, line fills", timing: "with the clip" },
    { state: "Step change", moves: "Note folds open, number tile fills", timing: "300ms" },
    { state: "Paused / offscreen / hidden tab", moves: "Clip and line hold", timing: "instant" },
    { state: "Reduced motion", moves: "Paused until Play; notes open without a fold", timing: "none" },
  ],
  worksWith: [
    { slug: "how-it-works", title: "How It Works", note: "Numbered steps with a picture per step and no clip." },
    { slug: "video-player", title: "Video Player", note: "A full player when the video has sound and length." },
    { slug: "device-frame", title: "Device Frame", note: "Put the clip on a laptop or phone screen." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The clip is decorative and hidden from assistive tech; describe it with clipLabel. Every step is a button in an ordered list, the current one carries aria-current=\"step\", and the steps themselves carry the information, so nothing is lost without the clip. Automatic step changes are not announced. Play/Pause is a labelled button, and reduced motion never starts playback by itself.",
      ],
    },
  ],
  whenToUse: ["A short silent clip that shows a few steps, where people should be able to see where they are and jump around."],
  whenNotToUse: [
    "Steps with still pictures: use [How It Works](/docs/how-it-works).",
    "A video with sound, chapters and a scrubber: use [Video Player](/docs/video-player).",
  ],
};

export default meta;
