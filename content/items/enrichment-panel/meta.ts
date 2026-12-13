import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "enrichment-panel",
  title: "Enrichment Panel",
  description: "The review step after an agent looked a record up. Each field shows the value now against the proposal, where it came from and how sure the agent is. You accept or reject, and only what you accepted is written.",
  section: "Blocks",
  category: "CRM",
  usedFor: [
    "Company enrichment",
    "Contact lookup",
    "Lead qualification",
    "Data cleanup",
    "Agent proposals"
  ],
  examples: [
    {
      title: "Enrichment Panel",
      controls: [
        "Fail the next run"
      ],
      registry: [
        "enrichment-panel"
      ],
    },
    {
      title: "With proposals you already have",
      controls: [],
      registry: [
        "enrichment-panel"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "enrichment-panel"
      ],
    }
  ],
  registry: [
    "enrichment-panel"
  ],
  props: [
    {
      rows: [
        {
          name: "fields",
          type: "EnrichmentField[]",
          description: "What the agent proposed: key, label, current?, proposed, source? { label, href? }, confidence (0 to 1), note?. Empty values and repeated keys are dropped and confidence is clamped. A new array replaces the proposals unless a run is in flight."
        },
        {
          name: "onEnrich",
          type: "(signal: AbortSignal) => Promise<EnrichmentField[]>",
          description: "Asks the agent. The signal fires on Cancel, on a new run and when the panel unmounts. Without it there is no Find details button."
        },
        {
          name: "onApply",
          type: "(changes: { key, value, from? }[]) => void | Promise",
          description: "Called once per Apply with the accepted changes that differ from the current value. If it throws, the decisions stay and Apply can be pressed again."
        },
        {
          name: "onUndo",
          type: "() => void",
          description: "Called when Undo opens the rows again. Reverting the write is yours."
        },
        {
          name: "onDecide",
          type: "(key, decision | undefined) => void",
          description: "Every accept, reject or cleared decision."
        },
        {
          name: "subject / title",
          type: "string",
          default: "- / Enrich this record",
          description: "The record the panel is about, and its heading."
        },
        {
          name: "minConfidence",
          type: "number",
          default: "0.5",
          description: "Below this a field is low confidence and shows its caution line. Never accepted for you."
        }
      ]
    }
  ],
  handles: [
    "Shows what an agent proposes for each field next to what the record holds now, marked word by word: removed words struck on a red tint, added words on a green one.",
    "Gives every proposal its source (a link when it has one) and a confidence as a meter and a word: high from 80%, medium from 50%, low below, with a caution line under a low one.",
    "Lets you accept or reject per field, or all pending fields at once. Pressing the same button again clears the decision, and a field that already matches has no buttons.",
    "Writes nothing until you press Apply, and then hands only the accepted changes to your callback. Undo opens the rows again.",
    "Runs the agent for you when you give it a callback: a loader with the elapsed time, Cancel, Retry on an error, and a late answer after a cancel is dropped.",
    "Says each decision, the run state and the result to a screen reader through one polite live region."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The proposals paint as they are",
      timing: "none"
    },
    {
      state: "Running",
      moves: "The loader shows Searching, then Reading sources, with the time spent. The rows dim while an earlier set is replaced",
      timing: "agent loader, 120ms colour"
    },
    {
      state: "Accept or reject",
      moves: "The pressed button takes a green or red tint",
      timing: "120ms, ease out"
    },
    {
      state: "Hover on a button",
      moves: "Standard button states",
      timing: "120ms, ease out"
    },
    {
      state: "Applied",
      moves: "The accepted rows show Applied and the buttons lock until Undo",
      timing: "none"
    },
    {
      state: "Error",
      moves: "A red line with Retry, over the proposals you already had",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Nothing moves in this block",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "record-header",
      title: "Record Header",
      note: "The record these fields belong to."
    },
    {
      slug: "agent-loader",
      title: "Agent Loader",
      note: "The run state in the header."
    },
    {
      slug: "diff",
      title: "Inline Diff",
      note: "For a long text field, a line diff instead of a word diff."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "When Apply must wait for someone else to agree."
    }
  ],
  notes: [],
  whenToUse: [
    "Reviewing what an agent found about a company or contact before it is written to the record.",
    "Cleaning up a CRM record field by field, with the source and a confidence for each value."
  ],
  whenNotToUse: [
    "One suggested edit in a long text: use [Inline Diff](/docs/diff).",
    "A single yes or no on an action: use [Approval Prompt](/docs/approval-prompt)."
  ]
};

export default meta;
