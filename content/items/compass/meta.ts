import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "compass",
  title: "Compass",
  description:
    "A liquid-damped compass as a bearing input and readout. Drag the dial and the knurled bezel turns at once while the card swings after it through the liquid, passes the mark and settles, always the short way round. The hub's lit display reads the bearing; arrow keys, Page keys and the letters N, E, S and W set it from the keyboard.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Directions people set by facing: which way a roof, a window, a camera or a sensor points",
    "Headings and courses in route planners, drone and boat tools",
    "Readouts of a direction that something else reports: wind, a vehicle's heading, a device's own compass",
  ],
  examples: [
    { title: "Compass", controls: ["Liquid", "Thin Standard Thick", "Point to", "East South West"], registry: ["compass", "segmented-control"] },
    { title: "Wind readout", controls: [], registry: ["compass"] },
  ],
  registry: ["compass"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "number", default: "0", description: "The bearing in degrees, controlled or uncontrolled. Any number is wrapped into 0 to 359 and rounded to whole degrees." },
        { name: "onValueChange", type: "(value: number) => void", description: "Called as the bearing changes, including every degree of a drag." },
        { name: "onValueCommit", type: "(value: number) => void", description: "Called once a drag ends or a key sets the bearing: the moment to save it." },
        { name: "label", type: "string", default: "\"Bearing\"", description: "Accessible name of the slider." },
        { name: "readOnly", type: "boolean", default: "false", description: "A readout: no dragging or keys, the card still swings to each new value. It stays focusable so screen readers can read it." },
        { name: "damping", type: "number", default: "0.6", description: "How thick the liquid is, as a damping ratio: 0.1 rings for seconds, 1 arrives without passing the mark." },
        { name: "display", type: "boolean", default: "true", description: "Shows the lit display with the bearing and its wind on the hub." },
        { name: "disabled / className / style", type: "boolean / string / CSSProperties", description: "Takes it out of the Tab order and ignores input; the root's class and style. The dial is square and fills its width up to 280px; set a max width in className to make it smaller." },
      ],
    },
  ],
  handles: [
    "One role=\"slider\" from 0 to 359 with value text such as \"205 degrees, south-southwest\"; Arrow keys step 1 degree (10 with Shift), Page Up and Down 10, Home and N point north, E, S and W jump to their points",
    "Drag anywhere on the dial as if the card were under your finger; whole turns add up, and the card always swings the short way, so 359 to 1 goes through north",
    "The card is a damped spring at about one swing a second, sub-stepped and clamped so a tab coming back from the background advances one sane frame",
    "The frame loop runs only while the card moves and stops off screen and in hidden tabs; a re-render never snaps the card to its target mid-swing",
    "Helpers for your own code: windOf(deg) for the sixteen winds, wrap180 and wrap360 for angles, stepCard for the same swing elsewhere",
  ],
  states: [
    { state: "Turn", moves: "Bezel knurl turns with the hand, card follows through the liquid, overshoots and settles", timing: "about 1 Hz, damping 0.6" },
    { state: "Key step", moves: "Display changes at once, card swings to the new bearing", timing: "1–2 s to settle" },
    { state: "Readout update", moves: "Card swings to the reported value; no input", timing: "same spring" },
    { state: "Off screen or hidden tab", moves: "Frame loop stops; resumes from where the card was", timing: "none" },
    { state: "Reduced motion", moves: "Card points at once", timing: "instant" },
  ],
  worksWith: [
    { slug: "knob", title: "Knob", note: "A bounded value turned the same way, from a minimum to a maximum." },
    { slug: "time-dial", title: "Time Dial", note: "A circular input for times of day." },
    { slug: "offices-map", title: "Offices Map", note: "Put a bearing in context on a map." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The whole dial is one slider with a visible focus outline around it. Its value text names the wind as well as the degrees, and its description lists the keys. The drawing and the lit display are hidden from assistive technology because the slider already says everything they show.",
        "In read-only mode the dial keeps its Tab stop and announces itself as read-only, so a screen reader can find the current direction. Values a feed pushes in are not announced on their own; put a polite live region next to it if people must hear every change.",
      ],
    },
    {
      title: "Using a device's own compass",
      paragraphs: [
        "Browsers expose the device heading through DeviceOrientationEvent, behind a permission prompt on some platforms. Ask from a button click, read the heading, and pass it as value with readOnly; the damping smooths the sensor's jitter for free.",
      ],
    },
  ],
  whenToUse: ["Someone sets or reads a direction on the compass rose, and seeing north, south, east and west helps them get it right."],
  whenNotToUse: [
    "A number that is not a direction: use [Knob](/docs/knob) or [Slider](/docs/slider).",
    "A precise bearing typed from a document: use [Number Field](/docs/number-field) beside the compass.",
  ],
};

export default meta;
