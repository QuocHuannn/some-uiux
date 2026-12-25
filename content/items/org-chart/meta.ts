import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "org-chart",
  title: "Org Chart",
  description:
    "Who reports to whom, as a chart you drag and zoom or, on a phone, an indented list. Fold and unfold branches, find a person by name, job or team, and open a profile with contact details, local time and the way up to the manager and down to the reports. Open posts have a card of their own and are not counted as people.",
  section: "Blocks",
  category: "Data display",
  usedFor: ["The staff page of a school, clinic or company", "Finding out who to ask, and what time it is there", "Clubs, crews and volunteers"],
  examples: [
    { title: "Org Chart", controls: [], registry: ["org-chart"] },
    { title: "Crew across time zones", controls: [], registry: ["org-chart"] },
    { title: "Who to ask, as a list", controls: [], registry: ["org-chart"] },
  ],
  registry: ["org-chart"],
  props: [
    {
      title: "OrgChart",
      rows: [
        { name: "root", type: "OrgPerson", default: "required", description: "{ id, name, title, team?, avatar?, email?, phone?, location?, timeZone?, vacant?, reports? }. Ids are unique in the whole tree. Keep the object stable between renders." },
        { name: "label", type: "string", default: "required", description: "Names the tree for screen readers." },
        { name: "defaultDepth", type: "number", default: "2", description: "Levels open at first. 1 shows the top person and their reports." },
        { name: "selected / defaultSelected / onSelect", type: "string | null / string | null / (person | null) => void", description: "Whose profile is open. Whoever the page picks, at the start or later, is unfolded and brought into view." },
        { name: "view", type: "\"auto\" | \"chart\" | \"list\"", default: "\"auto\"", description: "Auto draws the list when the component is narrower than 640px." },
        { name: "height", type: "number", default: "560", description: "Pixels. The chart moves and the list scrolls inside it." },
        { name: "teamColors", type: "Record<string, string>", default: "the chart colours", description: "A CSS colour per team." },
        { name: "locale / renderExtra / className", type: "string / (person) => ReactNode / string", default: "\"en-US\" / - / -", description: "How the local time reads; your own lines or buttons at the end of the profile." },
      ],
    },
    {
      title: "Helpers in org-chart-utils.ts",
      rows: [{ name: "indexOrg / headcount / managersOf / layoutOrg", type: "functions", description: "Everyone by id with their depth and the people below them, totals, the chain of managers, and card positions." }],
    },
  ],
  handles: [
    "Teams of three or more with nobody under them stand in a column, so a big team makes the chart taller, not wider.",
    "The card you fold or unfold stays where it is on screen while the rest moves.",
    "Finding somebody unfolds every manager above them and brings them to the middle.",
    "Folding a branch closes the profile of anyone inside it, and focus goes to the manager.",
    "The page still scrolls past the chart: a plain wheel is left alone, Ctrl or Command with the wheel zooms, and two fingers pinch.",
    "A large chart gets a small overview to jump around in.",
  ],
  states: [
    { state: "Unfold", moves: "Reports come out of their manager and the lines stretch", timing: "410ms" },
    { state: "Fold", moves: "They go back in", timing: "280ms" },
    { state: "Open post", moves: "A dashed card without a face", timing: "none" },
    { state: "Narrow", moves: "The same tree as an indented list, the profile at the bottom", timing: "none" },
    { state: "Reduced motion", moves: "Everything is in its new place at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "team-grid", title: "Team Grid", note: "Faces on an about page, without the hierarchy." },
    { slug: "tree-view", title: "Tree View", note: "Any other tree, such as folders." },
    { slug: "avatar", title: "Avatar", note: "The faces, with initials when there is no photo." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The tree is one Tab stop. Up and Down go to the person before and after, Right unfolds or goes to the first report, Left folds or goes to the manager, Home and End go to the ends. Enter or Space opens the profile and Escape closes it.",
        "On the chart, + and - zoom and 0 shows everyone. The view follows the focus.",
      ],
    },
    { title: "Before you publish", paragraphs: ["Phone numbers and places are personal data. Send the browser only what this reader may see: hiding a field here does not keep it private."] },
  ],
  whenToUse: ["Up to a few hundred people with one manager each.", "Readers who need a person, not a table of them."],
  whenNotToUse: ["Reporting lines that cross: draw a [Flow Graph](/docs/flow-graph).", "A running tree of agents with cost and status: use [Agent Tree](/docs/agent-tree)."],
};

export default meta;
