import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "branch-conflicts",
  title: "Branch Conflicts",
  description: "Parallel agents on branches, one row per file and one column per agent: who is writing what, which edits collide, and a short pick between their approaches. Merge turns on once nobody is writing and every conflict is settled.",
  section: "Blocks",
  category: "Review",
  usedFor: [],
  examples: [
    {
      title: "Branch Conflicts",
      controls: [],
      registry: [
        "branch-conflicts"
      ],
    }
  ],
  registry: [
    "branch-conflicts"
  ],
  props: [
    {
      rows: [
        {
          name: "agents",
          type: "ConflictAgent[]",
          description: "{ id, name, model?, branch }. One column each; the model picks the logo, colours follow Branch Graph's lanes."
        },
        {
          name: "touches",
          type: "FileTouch[]",
          description: "{ file, agent, state: writing | changed | kept, lines? }. Update them as the agents work."
        },
        {
          name: "files",
          type: "string[]",
          default: "first touch order",
          description: "Row order."
        },
        {
          name: "approaches",
          type: "Record<\"file#agent\", string>",
          description: "One sentence per agent and file, offered when their edits collide."
        },
        {
          name: "conflicts",
          type: "Conflict[]",
          default: "detected",
          description: "Your own conflicts (controlled). Without them, finished edits whose line ranges overlap become conflicts."
        },
        {
          name: "onChoose / onMerge / merged",
          type: "(conflictId, agentId) => void / () => void / boolean",
          description: "Picking an approach settles a conflict: the winner shows Kept, the other Not used. Merge turns on when nobody is writing and nothing is open."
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
        "- The matrix is a table: files are row headers and agents are column headers, and every cell is named, e.g. “Coder: Conflict, L30-58”.",
        "- Each conflict is a radio group of approaches; the header status is announced as it changes.",
        "- With reduced motion the writing pulse is still."
      ]
    }
  ],
  whenToUse: [
    "Several agents changing one codebase on their own branches, before their work is merged.",
    "Letting a person pick between two agents' approaches where their edits collide."
  ],
  whenNotToUse: [
    "The commit history of one branch: use [Branch Graph](/docs/branch-graph).",
    "Reviewing one file's change line by line: use [Inline Diff](/docs/diff)."
  ]
};

export default meta;
