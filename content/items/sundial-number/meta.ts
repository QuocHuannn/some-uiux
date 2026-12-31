import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sundial-number",
  title: "Sundial Number",
  description:
    "A number with a dial under it, and its shadow spells another number: the forecast. Drag the shadow round the dial to read the forecast stop by stop. The marks on the dial are as long as the values they stand for, a doubtful value has a blurred shadow, and an empty one turns the card dark. The number can be a percentage, an amount of money or a length, in any language.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["A tank, a store or a data plan that runs down, and the day it is empty", "An account over the coming week", "A level that falls and rises again: a tide, a river, the snow on a slope"],
  examples: [
    { title: "Sundial Number", controls: ["Water the lawn"], registry: ["sundial-number"] },
    { title: "Long amounts, any language", controls: ["Language", "Deutsch Tiếng Việt العربية"], registry: ["sundial-number"] },
    { title: "Side by side, in other light", controls: [], registry: ["sundial-number"] },
  ],
  registry: ["sundial-number"],
  props: [
    {
      rows: [
        { name: "label", type: "string", default: "required", description: "What the number is, such as Battery. It also names the card and the slider." },
        {
          name: "points",
          type: "{ label, value, spread? }[]",
          default: "required",
          description: "The first point is now: the number that stands. The rest are the forecast, one stop of the dial each, up to 48. `label` is the moment as people read it (\"3 PM\"). `spread` is how far off the value may be: it shows as ± and softens the shadow. An empty list shows a dash and the empty label; data that comes later is taken as if it had been there from the start.",
        },
        { name: "index / defaultIndex", type: "number", default: "about two thirds of the way", description: "The stop the shadow points at, controlled or not; 0 is now. A controlled stop that you refuse does not change: the shadow only leans towards it while it is held." },
        { name: "onIndexChange", type: "(index) => void", description: "Every new stop, during a drag too. A cancelled drag sends the stop it started from." },
        { name: "format", type: "Intl.NumberFormatOptions", description: "Any number format: currency, percent, unit, decimals. Long numbers get smaller to fit." },
        { name: "locale", type: "string", default: '"en-US"', description: "The locale the numbers are written in. It is never read from the device, so the server and the browser write the same text." },
        { name: "domain", type: "[number, number]", default: "0 to the highest value", description: "The values of the shortest and the longest mark." },
        { name: "emptyAt", type: "number", description: "At this value or below nothing is left, and the light goes out. Left out, it never does." },
        { name: "color", type: "string", default: "the theme's accent", description: "The light on the floor: a theme token, a CSS variable or any CSS colour. The shadow takes a dark shade of it, in light and dark mode." },
        { name: "emptyLabel", type: "string", default: '"No forecast yet"', description: "Shown while there are no points ahead." },
        { name: "children", type: "ReactNode", description: "Under the dial: something that changes the forecast, such as a switch." },
        { name: "className / style", type: "-", description: "On the card." },
      ],
    },
  ],
  handles: [
    "Passes every stop on the way to a new one, so the numbers melt into each other as the shadow turns.",
    "Sizes the number to fit, from one digit to a long amount with a currency.",
    "Melts the old shadow into the new one when the forecast changes.",
    "Keeps the focus on the card while there is nothing ahead, and gives it back to the dial with the next forecast.",
    "Lets a finger scroll the page up and down over the dial; a sideways pull turns the shadow.",
    "Shows the same skewed shadow in SVG before the first frame, without WebGL2 and after a lost GPU context.",
    "Runs its dial from right to left on right-to-left pages.",
  ],
  states: [
    { state: "At rest", moves: "Nothing, and nothing is drawn", timing: "none" },
    { state: "Dragging", moves: "The shadow follows the pointer around the dial and settles on a stop when let go", timing: "spring, about 300ms" },
    { state: "Arrow keys", moves: "One stop, Page Up and Page Down three, Home and End all the way", timing: "spring, about 400ms" },
    { state: "Nothing left", moves: "The shadow grows until the light is gone, and comes back with the next stop", timing: "about 700ms" },
    { state: "Reduced motion", moves: "The shadow is at its new place at once", timing: "none" },
  ],
  worksWith: [
    { slug: "usage-forecast", title: "Usage Forecast", note: "The same question as a chart, with a budget line to drag." },
    { slug: "switch", title: "Switch", note: "Goes under the dial to change the forecast." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The dial is a slider. It says the moment, the value and how far off it may be, such as \"Mon: 340 L ± 24 L\". The number for now is its description.",
        "The chosen forecast is also plain text in the top corner, and every value is in a list for screen readers. Escape puts a held shadow back where it was.",
      ],
    },
  ],
  whenToUse: ["One number matters, and the next question is what it will be later.", "There are about 4 to 24 moments worth stopping at."],
  whenNotToUse: ["People compare several series or need exact values side by side: use [Usage Forecast](/docs/usage-forecast) or a table.", "There is no forecast: use a plain number."],
};

export default meta;
