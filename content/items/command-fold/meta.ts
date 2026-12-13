import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "command-fold",
  title: "Command Fold",
  description: "A long shell one-liner laid out so a person can read it before it runs: one command per line, broken after &&, ||, |, ; and &, with loops, ifs and groups indented. Breaks go only where the shell already allows a newline, so the folded command runs exactly like the original. Switch back to the line as written and copy either.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Make an agent's shell command reviewable before you approve it", "Show the command a tool call ran", "Explain a long pipeline in docs or a runbook"],
  examples: [
    { title: "Command Fold", controls: [], registry: ["command-fold", "button"] },
    { title: "Loops, ifs, heredocs", controls: [], registry: ["command-fold"] },
  ],
  registry: ["command-fold"],
  props: [
    {
      rows: [
        { name: "command", type: "string", description: "The shell command as the agent wrote it." },
        { name: "layout / defaultLayout", type: "\"folded\" | \"written\"", default: "\"folded\"", description: "Which layout shows. The switch only appears when folding changes something." },
        { name: "onLayoutChange", type: "(layout) => void", description: "Called when the reader switches layout." },
        { name: "title", type: "ReactNode", default: "\"Command\"", description: "Header text." },
        { name: "description", type: "ReactNode", description: "One line under the header, e.g. why the agent wants to run it." },
        { name: "collapseAfter", type: "number", description: "Fold anything longer than this many lines behind \"Show N more lines\"." },
        { name: "maxHeight", type: "number | string", description: "Cap the code at this height and scroll inside it." },
        { name: "actions", type: "ReactNode", description: "Controls in the footer, e.g. Approve and Deny." },
      ],
    },
    {
      title: "fold(command)",
      rows: [{ name: "fold", type: "(command: string) => string", description: "The layout on its own, no React: the same command, one command per line. Exported from the item for logs, CLIs or your own view." }],
    },
  ],
  handles: [
    "Breaks after &&, ||, |, ; and &, and indents what is inside do, then, else, { } and ( ), and the lines that continue a chain.",
    "Never splits inside quotes, $( ), backticks, [[ ]], heredoc bodies or case patterns, and keeps comments and existing backslash line breaks where they are.",
    "Leaves a command that is already one short line alone, with no switch.",
    "Shows the line count and colours the shell syntax with the kit's Code Block, with copy and a wrap toggle.",
  ],
  states: [{ state: "Switch layout", moves: "The code swaps in place", timing: "instant" }],
  worksWith: [
    { slug: "approval-prompt", title: "Approval Prompt", note: "Fold the command inside a request to run it." },
    { slug: "agent-terminal", title: "Agent Terminal", note: "The output once it runs." },
    { slug: "code-block", title: "Code Block", note: "Draws the command." },
  ],
  notes: [
    {
      title: "Why the folded command is safe to run",
      paragraphs: [
        "fold only adds a newline where the shell would accept one anyway (after an operator or a keyword like then and do) and indentation, which the shell ignores. Its original test suite checks every layout with bash's own parser; the same 115 cases pass against this port.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: ["The block is a section named by its title. The layout switch is a radio group with arrow keys. The code region scrolls and takes focus, so long lines are reachable by keyboard, and its name says which layout is shown."],
    },
  ],
  whenToUse: ["A shell command an agent wants to run or ran, longer than a line, that a person should actually read.", "Any place you show a pasted pipeline someone has to understand."],
  whenNotToUse: ["Commands with their output: use [Agent Terminal](/docs/agent-terminal).", "Code in another language: use [Code Block](/docs/code-block)."],
};

export default meta;
