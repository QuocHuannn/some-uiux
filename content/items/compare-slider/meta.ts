import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "compare-slider",
  title: "Compare Slider",
  description: "Two layers in one frame with a divider between them. Drag the divider, or focus its knob and use the arrow keys, to show more of one side. Horizontal or vertical, with a label on each side.",
  section: "Components",
  category: "Data display",
  usedFor: ["Before and after a photo edit", "An old design next to a redesign", "Two renders of the same scene", "Original and processed output, such as an upscale or a background removal"],
  examples: [
    { title: "Compare Slider", controls: ["Interaction", "Drag anywhere Handle only Follow mouse", "Labels", "On Off", "State", "Enabled Disabled"], registry: ["compare-slider"] },
    { title: "Vertical", controls: [], registry: ["compare-slider"] },
    { title: "Controlled, any content", controls: [], registry: ["compare-slider"] },
    { title: "Snap to steps, controls inside", controls: [], registry: ["compare-slider"] },
  ],
  registry: ["compare-slider"],
  props: [
    {
      rows: [
        { name: "before / after", type: "ReactNode", description: "The two layers. Before sits left of the divider (above it when vertical), after on the other side. Both fill the frame: give an image size-full and object-cover." },
        { name: "beforeLabel / afterLabel", type: "ReactNode", description: "A tag in the corner of each side. Strings also name the sides in what a screen reader hears." },
        { name: "value / defaultValue / onValueChange", type: "number / number / (value) => void", default: "50", description: "The divider's place, 0 to 100 from the left or the top. Leave out value for an uncontrolled slider." },
        { name: "onValueCommit", type: "(value) => void", description: "Once per gesture: when the pointer is released, or after each key press." },
        { name: "orientation", type: "\"horizontal\" | \"vertical\"", default: "\"horizontal\"", description: "Vertical puts before on top and after below, with a horizontal line." },
        { name: "interaction", type: "\"drag\" | \"handle\" | \"hover\"", default: "\"drag\"", description: "drag: press anywhere and drag. handle: only the line and the knob start a drag. hover: the divider follows the mouse; touch still drags." },
        { name: "step / largeStep", type: "number", default: "1 / 10", description: "How far the arrow keys move the divider, and PageUp, PageDown or Shift with an arrow. Key presses land on multiples of step, wherever a drag left the divider." },
        { name: "snap", type: "boolean", default: "false", description: "Dragging and clicking round to step too, so the divider only stops on its multiples (0, 25, 50… with step 25). 100 stays reachable when step does not divide it." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the frame and takes no input." },
        { name: "aria-label", type: "string", default: "\"Divider\"", description: "Name of the knob for screen readers." },
        { name: "getValueText", type: "(value) => string", default: "\"Before 40%, After 60%\"", description: "What a screen reader hears as the divider moves." },
        { name: "className / style", type: "string / CSSProperties", default: "aspect-[3/2] w-full", description: "The frame. Its size comes from here, so the frame keeps its shape while images load." },
      ],
    },
  ],
  handles: [
    "Gives the knob role slider with aria-valuenow, aria-valuetext and aria-orientation, so screen readers announce how much of each side shows.",
    "Moves with the arrow keys, PageUp and PageDown, Shift with an arrow, Home and End.",
    "Keeps the knob inside the frame at both ends, so it and its focus ring are never cut off, while the line goes all the way.",
    "Lets a finger scroll the page across the divider: a horizontal slider only takes sideways swipes, and waits for the first sideways move before jumping to the finger.",
    "Keeps tracking a drag that leaves the frame, and leaves the divider where it was when the browser takes the touch for scrolling.",
    "Stops text selection and the browser's own image drag while you drag.",
    "Leaves presses on links, buttons and fields inside a layer to them, so they focus and click as usual instead of moving the divider.",
  ],
  states: [
    { state: "Dragging", moves: "The knob grows to 110%", timing: "fast (120ms)" },
    { state: "Divider moves", moves: "Follows the pointer or the key with no delay", timing: "instant" },
    { state: "Disabled", moves: "Frame at 60% opacity, no cursor, knob out of the Tab order", timing: "instant" },
    { state: "Reduced motion", moves: "The knob does not grow", timing: "0ms" },
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "A labelled control next to the frame when the position itself is a setting." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch which pair of images the frame compares." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Tab reaches the knob. Left and Right move the divider one step; on a vertical slider Up and Down move it toward the side the arrow points at. PageUp, PageDown and Shift with an arrow move ten steps. Home and End jump to the ends: on a horizontal slider Home shows only the after side and End only the before side; on a vertical one the announced value counts from the bottom, so Up raises it, Home puts the line at the bottom and End at the top.",
      ],
    },
    {
      title: "Touch",
      paragraphs: [
        "A horizontal slider leaves vertical swipes to the page, so the page still scrolls over it. A vertical slider with drag or hover takes vertical swipes for itself; on a long page use interaction=\"handle\", so only the line and the knob start a drag.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Give each image an alt that says which version it is. The divider's value text names both sides from the labels, \"Before 40%, After 60%\"; pass getValueText for other wording.",
      ],
    },
  ],
  whenToUse: ["Two versions of the same picture or layout, aligned pixel for pixel, where the difference is the point.", "A before and after that people want to scrub through rather than flip."],
  whenNotToUse: [
    "Two different images side by side: put them in a grid, or use [Carousel](/docs/carousel) to step through them.",
    "Comparing text or code: use a diff view instead.",
  ],
};

export default meta;
