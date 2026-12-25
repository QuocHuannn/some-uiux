import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "branch-graph",
  title: "Branch Graph",
  description: "A git commit graph for coding agents. Branches are coloured lanes and merges join them, and every commit shows who made it: a person, or an agent with its model's logo. Preview how a pull request lands as a merge, a rebase or a squash, restore an agent's checkpoints, and watch its commits arrive live.",
  section: "Blocks",
  category: "Review",
  usedFor: [],
  examples: [
    { title: "Branch Graph", controls: [], registry: ["branch-graph"] },
    { title: "Agent work with checkpoints", controls: [], registry: ["branch-graph"] },
    { title: "Live commits from a run", controls: [], registry: ["branch-graph"] }
  ],
  registry: [
    "branch-graph"
  ],
  props: [
    {
      rows: [
        {
          name: "commits",
          type: "Commit[]",
          description: "{ id, message, branch, parents?, author: { name, kind?, model?, avatar? }, at, sha?, files?, additions?, deletions?, ci?, checkpoint?, agentId?, spanId? }, in any order. About 5 to 20 reads best."
        },
        {
          name: "base / head",
          type: "string",
          default: "\"main\" / first other branch",
          description: "The branch the PR goes into, and the PR's branch."
        },
        {
          name: "title / number",
          type: "ReactNode",
          description: "Header, e.g. the PR title and #217. A string title is also the squash commit's message."
        },
        {
          name: "strategy / defaultStrategy / onStrategyChange",
          type: "\"open\" | \"merge\" | \"rebase\" | \"squash\"",
          default: "\"open\"",
          description: "Which result to show. Open is the history as it is; the others show the base after the PR lands."
        },
        {
          name: "strategies",
          type: "boolean",
          default: "true",
          description: "Show the Open / Merge / Rebase / Squash control."
        },
        {
          name: "mergedBy",
          type: "CommitAuthor",
          default: "{ name: \"You\" }",
          description: "Author of the merge commit, and of the squash commit when the branch had several authors."
        },
        {
          name: "autoplay / speed / paused",
          type: "boolean / number / boolean",
          default: "false / 1 / false",
          description: "Cycle the strategies while nobody interacts; stops on the first click, key or focus, and pauses offscreen. Speed scales the timing."
        },
        {
          name: "onSelect",
          type: "(commit, agentId?) => void",
          description: "Click or Enter on a commit. agentId links an agent's commit to its run."
        },
        {
          name: "onRestore / restoreLabel",
          type: "(commit) => void / string",
          default: "- / \"Restore\"",
          description: "Shows Restore on checkpoint commits."
        },
        {
          name: "now",
          type: "() => number",
          default: "Date.now",
          description: "Clock for relative times. The default is read after mount; server HTML shows the day until then."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- Commits are a list of buttons with one tab stop. Arrow keys, Home and End move between them, and Enter selects.",
        "- Each commit's name carries the message, author (agent and model, or person), time, branch, hash, size and checks.",
        "- A text summary describes the history. The line under the graph says what the chosen strategy does, and it is announced when it changes.",
        "- The strategy control is a SegmentedControl (a radio group). Restore is a separate button after a checkpoint.",
        "- With reduced motion, strategies switch instantly and autoplay is off."
      ]
    }
  ],
  whenToUse: [
    "Showing the git history behind an agent's work: who committed what, agent or person, on which branch.",
    "Previewing how a pull request lands as a merge, a rebase or a squash before you pick one.",
    "Letting people roll an agent back to a checkpoint commit."
  ],
  whenNotToUse: [
    "Which agent called which, live: use [Agent Graph](/docs/agent-graph).",
    "Reviewing the code change itself: use [Inline Diff](/docs/diff)."
  ]
};

export default meta;
