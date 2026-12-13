import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pull-request-bar",
  title: "Pull Request Bar",
  description: "A one-line bar for the branch a coding agent works on: its pull request and state (open, draft, merged, closed), whether it can merge (conflicts, behind base, review required, checks failing, ready), +/- counts, CI checks in a popover, Create PR before there is one, refresh, and an error line.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show the pull request an agent opened above its thread", "Check CI without leaving the chat", "Open a pull request for the agent's branch"],
  examples: [
    { title: "Pull Request Bar", controls: [], registry: ["pull-request-bar"] },
    { title: "Every state", controls: [], registry: ["pull-request-bar"] },
  ],
  registry: ["pull-request-bar"],
  props: [
    {
      rows: [
        { name: "data", type: "PullRequestBarData | null", description: "{ repository, branch, base?, branchUrl?, createUrl?, published?, pullRequest? }. Nothing renders without data or an error." },
        { name: "data.pullRequest", type: "PullRequest | null", description: "{ number, title, url, state: \"open\" | \"closed\" | \"merged\", draft?, mergeable?, mergeState?, additions?, deletions?, checks?, checksUnavailable? }." },
        { name: "mergeState", type: "\"clean\" | \"blocked\" | \"behind\" | \"unstable\" | \"dirty\" | \"unknown\"", description: "What the git host says about merging; with mergeable it becomes one word: Ready to merge, Conflicts, Review required, Behind base, Checks failing." },
        { name: "checks", type: "PullRequestCheck[]", description: "{ name, state: \"pending\" | \"success\" | \"failure\" | \"skipped\", url?, detail? }, summed up on the trigger and listed in the popover." },
        { name: "loading", type: "boolean", description: "A refresh is running: the icon spins and the bar is aria-busy." },
        { name: "error / onDismissError", type: "string / () => void", description: "A failed refresh, shown as a line above the bar with a dismiss button." },
        { name: "onRefresh", type: "() => void", description: "Shows the refresh button." },
        { name: "onNavigate", type: "(url, action) => void", description: "Hosts that open links themselves (an editor, a desktop app) take every link here; action is \"open\", \"create\", \"check\" or \"branch\". Without it links open in a new tab." },
        { name: "actions", type: "ReactNode", description: "Your own controls at the end, e.g. Merge." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "mergeStatus(pr)", type: "{ label, tone }", description: "The one-word state, in the order a reviewer cares about: merged, closed, draft, conflicts, review, behind, failing, ready." },
        { name: "summarizeChecks(pr)", type: "ChecksSummary", description: "Any failure fails, then any pending is pending; all skipped is skipped." },
      ],
    },
  ],
  handles: [
    "Picks one icon and one word for the pull request, coloured by tone and never by colour alone.",
    "Shows the repository, the branch and the base it merges into, truncating the branch before anything else on a narrow screen.",
    "Offers Create PR (or says Not pushed yet) before there is a pull request.",
    "Sums the checks up on a button that opens a popover listing each check with its state, detail and link.",
    "Spins the refresh icon while loading and shows a failed refresh as a dismissible error line, keeping the last status below it.",
    "Only follows http(s), mailto and same-site links from data; anything else renders as text.",
  ],
  states: [
    { state: "Refresh", moves: "The icon spins", timing: "while loading; still with reduced motion" },
    { state: "Checks popover", moves: "Fades in under the trigger", timing: "fast" },
  ],
  worksWith: [
    { slug: "commit-card", title: "Commit Card", note: "The commits on the branch." },
    { slug: "test-results", title: "Test Results", note: "A failed check opened in full." },
    { slug: "branch-graph", title: "Branch Graph", note: "How the branch lands on its base." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The bar is a section named Pull request. The number link is named with the pull request's title. The +/- counts are read as \"214 additions, 37 deletions\". The checks button says the summary and how many fail, and opens a dialog popover that closes on Escape and returns focus. The refresh and dismiss buttons are labelled; an error is an alert. Touch targets grow to 36px on coarse pointers.",
      ],
    },
  ],
  whenToUse: ["Above a coding agent's thread or composer, to keep its branch and pull request in view while you talk to it."],
  whenNotToUse: ["Reviewing the changes themselves: use [Reviewable Diff](/docs/reviewable-diff) or [Inline Diff](/docs/diff).", "A list of many pull requests: use a table."],
};

export default meta;
