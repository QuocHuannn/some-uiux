import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "suggestion-comment",
  title: "Suggestion Comment",
  description: "An agent proposes a change as a comment: why, a word diff of the text it would change, and Apply or Dismiss. Nothing changes until you apply, and the card folds to one line with Undo.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Agent edits to copy",
    "Review before it changes",
    "Suggested rewrites",
    "Docs and specs"
  ],
  examples: [
    {
      title: "Suggestion Comment",
      controls: [],
      registry: [
        "suggestion-comment"
      ],
    }
  ],
  registry: [
    "suggestion-comment"
  ],
  props: [
    {
      rows: [
        {
          name: "author",
          type: "CommentAuthor",
          description: "Who suggests it, usually an agent with its mark."
        },
        {
          name: "note",
          type: "ReactNode",
          description: "Why, in a sentence."
        },
        {
          name: "before, after",
          type: "string",
          description: "The text now and after the change, shown as a word diff."
        },
        {
          name: "target",
          type: "string",
          description: "What it changes: \"Onboarding copy\"."
        },
        {
          name: "status",
          type: "\"open\" | \"applying\" | \"applied\" | \"dismissed\"",
          default: "\"open\"",
          description: "Applied and dismissed fold to one line."
        },
        {
          name: "onApply, onDismiss, onUndo",
          type: "() => void",
          description: "Undo shows on the folded line."
        }
      ]
    }
  ],
  handles: [
    "Shows why, then the change as a word diff of the text, so the person reads one sentence instead of two versions.",
    "Changes nothing until Apply; Dismiss and Apply fold the card to one line with Undo.",
    "Keeps Apply busy while your call runs and lets the person back out with Undo after."
  ],
  states: [
    {
      state: "First render",
      moves: "The card sits open; nothing plays",
      timing: "none"
    },
    {
      state: "Apply or Dismiss",
      moves: "The diff folds away and the result line unfolds",
      timing: "180ms ease out"
    },
    {
      state: "Applying",
      moves: "Apply shows its spinner",
      timing: "button loading"
    },
    {
      state: "Reduced motion",
      moves: "The lines swap at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "diff",
      title: "Diff",
      note: "The word diff inside it, and a full review of many changes."
    },
    {
      slug: "agent-comment-thread",
      title: "Agent Comment Thread",
      note: "Put a suggestion in a thread's footer."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "For actions to approve, not text to change."
    }
  ],
  notes: [],
  whenToUse: [
    "An agent proposing an edit to copy, a spec or a doc that a person applies or dismisses.",
    "Any change that must be read before it lands, shown as a small word diff with a reason."
  ],
  whenNotToUse: [
    "Reviewing many changes across a document: use [Inline Diff](/docs/diff).",
    "Approving an action rather than a text change: use [Approval Prompt](/docs/approval-prompt)."
  ]
};

export default meta;
