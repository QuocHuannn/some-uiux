import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "zoom-into-ui",
  title: "Zoom Into UI",
  description:
    "Scrolling pushes a camera deeper into a product screen in steps: the whole screen, then a chart, then one corner of it, then the one thing worth seeing. The camera pauses at every step before going on, a shade darkens what it is not looking at, and a heading with numbered step buttons says what you are looking at. Bring the sample console or your own screen with its parts tagged.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["A feature page that goes from the overview down to one capability", "A launch page about finding the needle in the haystack", "Showing where a detail hides inside a busy screen"],
  examples: [
    { title: "Zoom Into UI", controls: [], registry: ["zoom-into-ui"] },
    { title: "Your own screen", controls: ["onLevelChange"], registry: ["zoom-into-ui"] },
  ],
  registry: ["zoom-into-ui"],
  props: [
    {
      rows: [
        {
          name: "levels",
          type: "ZoomLevel[]",
          default: "SAMPLE_LEVELS",
          description: 'The steps, in order: { id, target, title, body }. target "screen" shows everything; any other value names a data-zone. Between three and five steps works best.',
        },
        {
          name: "screen",
          type: "ReactNode",
          default: "the sample console",
          description:
            "What the camera looks at, laid out at screenSize and scaled to the stage. It is treated as an image (aria-hidden and inert). Tag each part the camera should visit with data-zone.",
        },
        {
          name: "screenSize",
          type: "[width, height]",
          default: "[960, 600]",
          description: "Layout size of screen in px. Tagged parts smaller than roughly 200 × 120 hit the 3.4× zoom limit before they fill the stage.",
        },
        { name: "label", type: "string", default: '"Product tour"', description: 'What screen readers call the section; the scroll box appends ", scroll to move the camera".' },
        { name: "onLevelChange", type: "(index) => void", description: "Fires when the nearest step changes, e.g. for analytics or to sync something else on the page." },
        { name: "SAMPLE_LEVELS", type: "ZoomLevel[]", description: "Five steps through the sample solar fleet console." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of levels or screen is given. Pass one, and what is missing is left out. Levels alone read as a list; a screen alone stands still." },
      ],
    },
  ],
  handles: [
    "Scrolling happens in a box of its own, so the section behaves the same on a page, in a docs card or inside a dialog",
    "A spring smooths the scroll position: a wheel notch or a flick eases in, and reversing mid-way keeps momentum",
    "The zoom factor is interpolated on a log scale and the centre travels with 1 / zoom, so the next part swells where it is instead of sweeping across",
    "Roughly half of every step's scroll keeps the camera still",
    "One shade with a cut-out follows the camera to darken everything else; on the full-screen step it is gone",
    "Tagged parts are measured on layout and again on every resize, so a new screen size refits straight away",
    "Under 576px the step buttons move above the text and share the width",
  ],
  states: [
    { state: "Paused on a step", moves: "Camera holds on the tagged part; its heading and text are shown", timing: "about half of the step's scroll" },
    { state: "Between steps", moves: "Zoom and centre blend; the cut-out reshapes towards the next part", timing: "follows the scroll through a spring" },
    { state: "Step changes", moves: "Heading and text slide in from the direction you scrolled; the step button fills", timing: "280ms" },
    { state: "Step button", moves: "The box scrolls smoothly to that step", timing: "browser smooth scroll" },
    { state: "Reduced motion", moves: "The camera snaps from step to step and the text only fades", timing: "180ms fade" },
  ],
  worksWith: [
    { slug: "scroll-over-hero", title: "Scroll-over Hero", note: "The first screen, before the tour." },
    { slug: "phone-scroll-story", title: "Phone Scroll Story", note: "Steps through a phone app instead of one big screen." },
    { slug: "device-frame", title: "Device Frame", note: "The same screen, framed and still, elsewhere on the page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The scroll box takes focus and has a name; once focused, Space, Page Up, Page Down and the arrow keys move it and so move the camera. The screen inside is decoration (aria-hidden and inert); the headings and text tell the story.",
        'Step buttons sit in a named group, take their names from the step headings, and the active one has aria-current="step". Each new step is read once from a polite region; the opening step is not read on load.',
      ],
    },
    {
      title: "Motion",
      paragraphs: [
        "Each frame writes two transforms directly to the DOM, one for the camera and one for the shade; React only re-renders when the nearest step changes. Frames run only while the spring is moving after a scroll.",
      ],
    },
  ],
  whenToUse: ["A feature section that goes from the whole product down to one detail.", "A launch page whose point is digging into the data."],
  whenNotToUse: ["Onboarding inside a real app: use an in-product tour with live controls.", "Anything visitors must read closely or click: the screen here is only a picture."],
};

export default meta;
