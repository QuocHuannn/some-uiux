import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "lenticular-print",
  title: "Lenticular Print",
  description:
    "Two or more photos behind one sheet of narrow ribs, like the postcards that change as you tilt them. Drag across the print and each rib turns from one photo to the next, the change sweeping from side to side while the card leans and a glare crosses it. The names under the print turn it to a photo in one press, and the arrow keys turn it by degrees.",
  section: "Components",
  category: "Media",
  usedFor: ["An invitation or exhibition page with a day and a night picture", "A place, a room or a product in two seasons, two lights or two finishes", "A small surprise on an about page, a zine or a record sleeve"],
  examples: [
    { title: "Lenticular Print", controls: ["Interaction", "Drag Follow mouse", "Ribs", "16 36 64"], registry: ["lenticular-print"] },
    { title: "One scene, two lights", controls: [], registry: ["lenticular-print"] },
  ],
  registry: ["lenticular-print"],
  props: [
    {
      rows: [
        { name: "frames", type: "{ src, alt, label }[]", default: "required", description: "Two or more photos in turning order. label is a short name such as \"By day\". Pictures of the same scene from the same spot work best." },
        { name: "label", type: "string", default: "required", description: "Names the print for screen readers." },
        { name: "value / defaultValue / onValueChange", type: "number / number / (value) => void", default: "- / 0 / -", description: "How far the print is turned, 0 (first photo) to 100 (last)." },
        { name: "lenses", type: "number", default: "36", description: "Ribs across the print, 8 to 80. Fewer and wider ribs look like a toy, more look like a fine print." },
        { name: "interaction", type: '"drag" | "hover"', default: '"drag"', description: "drag: press or drag. hover: the print turns with the mouse; touch still drags." },
        { name: "labels", type: "boolean", default: "true", description: "The names under the print, each a button that turns to its photo." },
        { name: "printClassName", type: "string", default: '"aspect-[3/2] rounded-xl"', description: "Shape and corners of the print." },
        { name: "className", type: "string", description: "Classes for the root." },
      ],
    },
  ],
  handles: [
    "Changes photo rib by rib with a soft edge inside each, and later on one side than on the other, the way a real print turns.",
    "Follows the pointer on a spring that keeps its speed, so a press glides there and a drag has a little weight.",
    "Reads the outer edge of the print as fully turned, so a finger does not have to reach the last pixel.",
    "Leaves up and down swipes to the page: a finger turns the print only once it moves sideways, or taps.",
    "Writes one mask per photo and one transform to the DOM; nothing renders while the print turns.",
  ],
  states: [
    { state: "Turning", moves: "Ribs change photo, the card leans up to 7° and the glare crosses", timing: "spring, about 410ms" },
    { state: "Name pressed", moves: "The print turns all the way to that photo", timing: "spring, about 410ms" },
    { state: "Reduced motion", moves: "Ribs jump to the new turn; no lean", timing: "0ms" },
  ],
  worksWith: [
    { slug: "compare-slider", title: "Compare Slider", note: "For judging two versions side by side at a clean edge." },
    { slug: "holo-card", title: "Holo Card", note: "Another card that answers to being tilted." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The print is a slider: arrow keys turn it by 5, Shift with an arrow or Page Up and Page Down by 20, Home and End to the first and last photo. Its value is read as names, \"By day 40%, By night 60%\". Every photo keeps its own alt text, and the names under the print are plain buttons.",
      ],
    },
  ],
  whenToUse: ["Two pictures where the change itself is the pleasure."],
  whenNotToUse: ["Checking a retouch or a redesign in detail: use [Compare Slider](/docs/compare-slider).", "Unrelated pictures people should look at one by one: use [Carousel](/docs/carousel)."],
};

export default meta;
