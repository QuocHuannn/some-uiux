import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "resolve-summary",
  title: "Resolve with Summary",
  description: "Resolving a long thread leaves a short summary behind: what was decided, who owns what and what is still open, written by an agent, so nobody reads every comment to find the answer.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Closing long threads",
    "Decision records",
    "Handover notes",
    "Review wrap-ups"
  ],
  examples: [
    {
      title: "Resolve with Summary",
      controls: [],
      registry: [
        "resolve-summary"
      ],
    },
    {
      title: "The summary on its own",
      controls: [],
      registry: [
        "resolve-summary"
      ],
    }
  ],
  registry: [
    "resolve-summary"
  ],
  props: [
    {
      rows: [
        {
          name: "summarize",
          type: "(comments, signal) => Promise<SummaryLine[]>",
          description: "Writes the summary on Resolve. Lines are { label, text }, text in the Comment body format."
        },
        {
          name: "onResolve",
          type: "(resolved, summary?) => void",
          description: "Called on Resolve, again with the summary once it is written, and on Reopen."
        },
        {
          name: "summaryAuthor",
          type: "CommentAuthor",
          description: "Who writes it, shown with its mark."
        },
        {
          name: "summary",
          type: "SummaryLine[]",
          description: "A summary you already have, for a thread resolved earlier."
        },
        {
          name: "minComments",
          type: "number",
          default: "6",
          description: "Shorter threads resolve without a summary."
        }
      ]
    }
  ],
  handles: [
    "Resolves at once and asks your summarize call for a few labelled lines: what was decided, who owns what, what is open.",
    "Keeps the summary on the resolved line, with the comments one click away.",
    "Aborts the call on Reopen, shows Retry when it fails, and skips the summary for short threads."
  ],
  states: [
    {
      state: "First render",
      moves: "The thread sits open; nothing plays",
      timing: "none"
    },
    {
      state: "Resolve",
      moves: "The thread folds to one line and the summary unfolds under it",
      timing: "180ms ease out"
    },
    {
      state: "Writing the summary",
      moves: "Skeleton lines shimmer",
      timing: "shared shimmer"
    },
    {
      state: "Reduced motion",
      moves: "No fold, no shimmer",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "comment",
      title: "Comment",
      note: "The thread it resolves."
    },
    {
      slug: "agent-comment-thread",
      title: "Agent Comment Thread",
      note: "The agent that wrote the answers can write the summary."
    }
  ],
  notes: [],
  whenToUse: [
    "Closing a long thread so the decision, the owner and what is left are readable in one glance.",
    "Review and planning threads that get reopened later by people who missed them."
  ],
  whenNotToUse: [
    "Short threads: resolve them as they are: use [Comment](/docs/comment)."
  ]
};

export default meta;
