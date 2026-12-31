import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "fogged-pane",
  title: "Fogged Pane",
  description: "A cold window over a picture or a card. Move over it to wipe it with a fingertip; drops gather under the stroke and run down, and after a while it mists over again. Something can already be drawn in the mist, and it comes back with it. A plain button wipes the whole pane.",
  section: "Components",
  category: "Effects",
  usedFor: ["The photo at the top of a winter page, a hotel, a café", "A season's greeting or a gallery picture to play with", "Weather and travel, where cold outside is the point"],
  examples: [
    { title: "Fogged Pane", controls: [], registry: ["fogged-pane"] },
    { title: "Wiped by dragging", controls: [], registry: ["fogged-pane"] },
    { title: "Settings", controls: ["Mists over", "Finger"], registry: ["fogged-pane", "segmented-control"] },
  ],
  registry: ["fogged-pane"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "What is behind the glass. It gives the pane its size and stays readable for assistive tech, so give pictures their alt text." },
        { name: "label", type: "string", description: "Names the group: \"The harbour, seen from the breakfast room\"." },
        { name: "doodle", type: "{ path, width, height } | null", default: "none", description: "Something drawn in the mist: SVG path data and the size of its coordinates. It is fitted into the middle, runs a little at its lowest places, and is back each time the pane mists over." },
        { name: "cleared / defaultCleared", type: "boolean", default: "false", description: "The whole pane is clear: controlled, or at first." },
        { name: "onClearedChange", type: "(cleared: boolean) => void", description: "The button was pressed. Wiping by hand does not call it." },
        { name: "clearLabel / fogLabel", type: "string", default: '"Wipe it clear" / "Let it mist over"', description: "The button under the pane." },
        { name: "footer", type: "ReactNode", description: "Beside the button: a caption." },
        { name: "refog", type: "number", default: "8", description: "Seconds until a wipe has misted over; the last two of them it closes, or less when it is quick. 0 keeps it until the pane is cleared and misted over again." },
        { name: "brush", type: "number", default: "20", description: "Radius of the fingertip, px." },
        { name: "wipe", type: '"hover" | "press"', default: '"hover"', description: "Whether a mouse wipes by moving over it, or only with the button down. A finger always wipes sideways, one at a time; up and down scrolls the page." },
        { name: "density", type: "number", default: "0.55", description: "How much of a picture the mist takes away, 0 to 1. Everything that is not a picture is covered almost whole." },
        { name: "color", type: "string", default: "a grey of the theme", description: "Colour of the mist: any CSS colour." },
        { name: "drops", type: "boolean", default: "true", description: "Drops that gather under a stroke and run down." },
        { name: "panelClassName / className", type: "string", description: "On the glass (its size and corners), and on the whole." },
      ],
    },
  ],
  handles: [
    "The pictures under the glass show through the mist blurred, from the same image: nothing is loaded twice. CSS backgrounds are only covered",
    "Water pushed aside gathers at the lower edge of a stroke. A drop holds, slips, catches again, leaves a clear trail and gets smaller until it stops",
    "The mist comes back from the edges of a wipe inwards",
    "A wipe costs the same whether it is one line or the whole pane, and nothing runs once the mist is back, off screen or in a hidden tab",
    "It follows the theme, and is laid out again when a picture under it changes or fails, or the pane gets another size, which also takes the wipes away. Links under the glass still work",
  ],
  states: [
    { state: "First seen", moves: "The pane mists over", timing: "1.1 s" },
    { state: "Wiped", moves: "Clear along the pointer, drops run down", timing: "1:1" },
    { state: "Misting over", moves: "The wipe closes from its edges", timing: "`refog`, 8 s" },
    { state: "Wiped clear", moves: "Three broad strokes from the top", timing: "720 ms" },
    { state: "Mist let back", moves: "It returns in patches", timing: "About 2 s" },
    { state: "Reduced motion", moves: "The mist is simply there; wipes stay and nothing runs", timing: "-" },
  ],
  worksWith: [
    { slug: "scratch-reveal", title: "Scratch Reveal", note: "For something that is really hidden until it is rubbed free." },
    { slug: "veil-reveal", title: "Veil Reveal", note: "A cloth over a surprise." },
    { slug: "depth-photo", title: "Depth Photo", note: "Another way to bring a photo to life." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The mist is decoration. What is under it stays in the page, can be reached and is read out as usual, so never use it to keep something back, and never put words there that people need.",
        "The button wipes the pane without a pointer, and says what it will do next. It keeps the focus.",
      ],
    },
  ],
  whenToUse: ["One picture on a page that sets a mood and can be played with."],
  whenNotToUse: ["Over text, prices or anything one has to read.", "To hide an answer or a code: use [Scratch Reveal](/docs/scratch-reveal).", "Over every picture in a gallery."],
};

export default meta;
