import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "patch-bay",
  title: "Patch Bay",
  description:
    "Route sources to destinations with patch cables, many to many. Press a jack to pick up a cable and a jack in the other row to plug it in, or drag from one to the other; patching a pair again pulls the cable. Cables drop in and hang between the rows, a rule can refuse a patch with a reason, and a list of routes says it all in words.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Audio and video routing: which inputs feed the stream, the recording and each monitor",
    "Event routing: which events reach which handlers, channels or webhooks",
    "Any small many-to-many mapping where seeing every connection at once beats a table of checkboxes",
  ],
  examples: [{ title: "Patch Bay", controls: [], registry: ["patch-bay"] }],
  registry: ["patch-bay"],
  props: [
    {
      rows: [
        { name: "sources / destinations", type: "{ value: string; label: string }[]", description: "The jacks of the top and bottom rows. Up to six per row fits a phone; long names break at dots, slashes and underscores and clamp to two lines." },
        { name: "sourcesLabel / destinationsLabel", type: "string", default: "\"Sources\" / \"Destinations\"", description: "Names of the rows, printed on the panel and used as the rows' accessible names." },
        { name: "value / defaultValue", type: "[from: string, to: string][]", default: "[]", description: "The cables, as source and destination value pairs, controlled or uncontrolled." },
        { name: "onValueChange", type: "(value: PatchRoute[]) => void", description: "Called with the new list of cables after each patch or unpatch." },
        { name: "canPatch", type: "(from: string, to: string) => boolean | string", description: "Refuse a patch by returning false or a sentence explaining why; the sentence is shown under the panel and announced." },
        { name: "label", type: "string", description: "Accessible name of the whole bay." },
        { name: "routes", type: "boolean", default: "true", description: "Show the list of routes under the panel, each with an Unpatch button." },
        { name: "disabled / className / style", type: "boolean / string / CSSProperties", description: "Locks every jack and button; the root's class and style." },
      ],
    },
  ],
  handles: [
    "Press, then press: the first jack lifts a cable that follows the mouse, the second plugs it in; press the same jack again or Escape to put it back",
    "Drag from a jack to a jack in the other row to patch in one go; dropping on nothing leaves the cable in hand",
    "Each row is one Tab stop: Arrow Left and Right move along it, Arrow Up and Down jump to the nearest jack in the other row, Delete or Backspace pulls every cable on a jack",
    "Every jack is a button named by its label and described by what it is patched to; pick-ups, patches, refusals and unpatches are read out politely",
    "Unpatch buttons hand focus to the next route's button, or to the list when the last cable goes, so focus never falls off the page",
  ],
  states: [
    { state: "Cable in hand", moves: "Jack lit with a warm ring; the cable hangs from it and follows the pointer", timing: "live" },
    { state: "Patch", moves: "Cable drops from tight to hanging with a small bounce", timing: "spring, about 600ms" },
    { state: "Refused", moves: "Cable goes back; the reason appears under the panel", timing: "instant" },
    { state: "Unpatch", moves: "Cable and its list row disappear", timing: "instant" },
    { state: "Reduced motion", moves: "Cables appear hanging, no bounce", timing: "instant" },
  ],
  worksWith: [
    { slug: "node-graph-editor", title: "Node Graph Editor", note: "Pipelines with typed ports and many steps, beyond two rows." },
    { slug: "dip-switch", title: "DIP Switch", note: "Another piece of hardware for settings that are really a pattern." },
    { slug: "checkbox", title: "Checkbox", note: "A grid of checkboxes when there are too many jacks for a panel." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The panel is drawn for sighted users, but every connection also exists as words: each jack's description lists what it is patched to, and the route list under the panel has one line and one Unpatch button per cable. Turn the list off only if your page shows the same information elsewhere.",
        "The panel and cable colours are physical (an anodised rack panel, coloured leads) and stay the same in light and dark. Cable colour follows the source, and the list repeats each colour beside its route, but nothing depends on telling colours apart.",
      ],
    },
  ],
  whenToUse: ["A few sources and a few destinations, where any source can feed any destination and people want to see the whole picture."],
  whenNotToUse: [
    "More than about six jacks a row, or more than two kinds of thing: use [Node Graph Editor](/docs/node-graph-editor).",
    "Each source goes to exactly one destination: a select per source is simpler.",
  ],
};

export default meta;
