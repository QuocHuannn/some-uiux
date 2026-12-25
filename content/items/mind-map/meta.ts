import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mind-map",
  title: "Mind Map",
  description:
    "Ideas as a tree that lays itself out. Enter adds one beside, Tab one under, typing renames and Delete removes with undo. Fold a branch, drag it to another parent, pan and zoom. Main branches go to both sides or one. On a phone it is an indented list, and any map goes in and out as indented text.",
  section: "Components",
  category: "Data display",
  usedFor: ["Brainstorms, lesson plans and meeting notes", "Breaking a project down before it becomes a task list", "Turning an outline somebody pasted into something you can rearrange"],
  examples: [
    { title: "Mind Map", controls: [], registry: ["mind-map"] },
    { title: "Kept by the page", controls: ["Put back Save"], registry: ["mind-map"] },
    { title: "Three hundred ideas", controls: [], registry: ["mind-map"] },
  ],
  registry: ["mind-map"],
  props: [
    {
      title: "MindMap",
      rows: [
        { name: "label", type: "string", default: "required", description: "Names the map for screen readers." },
        { name: "defaultValue", type: "MindNode", default: "one empty idea", description: "{ id, text, children?, folded?, side? }: the middle idea with everything under it. It may arrive later, as long as nobody has edited yet." },
        { name: "value / onChange", type: "MindNode / (map) => void", description: "Keep the map yourself. onChange gets the whole new tree after every edit, folding included. Branches that did not change are the same objects." },
        { name: "sides", type: '"both" | "right"', default: '"both"', description: "Main branches on both sides of the middle, or all on the right." },
        { name: "view", type: '"auto" | "map" | "list"', default: '"auto"', description: "Auto draws the map from 640px and the list below." },
        { name: "readOnly", type: "boolean", default: "false", description: "Look, fold and zoom only." },
        { name: "height", type: "number", default: "560", description: "In px." },
        { name: "onSelect", type: "(node) => void", description: "The idea somebody moved to." },
        { name: "placeholders / className", type: "{ root?, idea? } / string", default: '"Main idea", "New idea"', description: "The words in an idea without text." },
      ],
    },
    {
      title: "Helpers in mind-map-utils.ts",
      rows: [
        { name: "toOutline / fromOutline", type: "(node) => string / (text, id) => MindNode[]", description: "Indented text out and in. Reading takes tabs or spaces, any step, with or without bullets or numbers." },
        { name: "indexMind / insertNodes / updateNode / removeNode / moveNode", type: "functions", description: "The edits themselves, for changes your page makes." },
      ],
    },
  ],
  handles: [
    "Tab adds an idea only while somebody is working in the map. Coming in with Tab and leaving with Tab works like anywhere else, and Escape ends the work.",
    "An idea left empty is not kept, and it leaves nothing in the undo history.",
    "Undo keeps the branches you have opened since, and moves to what it brought back.",
    "Dropping on an idea puts it under; by its upper or lower edge it goes beside. Near the edge of the map the map comes along, and Escape lets go.",
    "An idea can’t be dropped into its own branch.",
    "Pasted text becomes ideas under the picked one, however it is indented. Cut and paste moves a branch with its ids.",
    "Adding to one side never sends a branch to the other side.",
    "Long ideas wrap at 240px and the map makes room while you type. Input methods (Telex, Pinyin, Kana) type into the first letter too.",
    "A map from the page that this component did not make clears the undo history.",
  ],
  states: [
    { state: "Added, unfolded", moves: "Comes out of its parent while the others make room", timing: "410ms, at once with reduced motion" },
    { state: "Dragging", moves: "A small copy under the pointer; a ring or a line where it will go", timing: "follows the pointer" },
    { state: "Removed", moves: "A line with Undo at the foot of the map", timing: "8s; Undo in the bar stays" },
    { state: "Empty", moves: "One idea and a hint", timing: "none" },
  ],
  worksWith: [
    { slug: "org-chart", title: "Org Chart", note: "People and who they report to." },
    { slug: "tree-view", title: "Tree View", note: "The same data in a side panel." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Arrows move the way the map is drawn: outwards to the next level, inwards to the parent, up and down along the column. Alt with an arrow moves the idea itself. Space folds. Ctrl or Command with X, C, V and Z cut, copy, paste and undo. On a page that reads from right to left the list turns its arrows around.",
        "In the list, up and down go line by line, and Enter after a line starts the next one.",
      ],
    },
    { title: "Touch", paragraphs: ["A finger pans the map and two zoom it. Tap an idea to pick it, then drag it to move it."] },
  ],
  whenToUse: ["Ideas that belong under one another and still change place.", "Notes that somebody wants to see whole."],
  whenNotToUse: [
    "Links between any two boxes, or loops: use [Node Graph Editor](/docs/node-graph-editor).",
    "People and teams: use [Org Chart](/docs/org-chart).",
    "Steps an agent took, with their state: use [Agent Tree](/docs/agent-tree).",
  ],
};

export default meta;
