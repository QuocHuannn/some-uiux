import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-workflow",
  title: "AI Workflow",
  description:
    "A short automation in one card: a trigger, an AI step, actions and a branch on a single rail. Test run walks the rail step by step, filling the line ahead of each one, and opens what every step produced right under it: the fields that came in, the AI's label with how sure it is and why, the row it wrote, the message it sent. A failure stops on that step with the reason and Retry. Steps come from a searchable menu and leave with one click.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["Show what an automation does, step by step", "Test a flow in place before turning it on", "Build a short flow from a menu of steps", "Explain where an AI step sits between apps"],
  examples: [
    { title: "AI Workflow", controls: ["Test run", "The prep sheet step fails"], registry: ["ai-workflow", "switch"] },
    { title: "Start from a trigger", controls: ["Still loading", "Clear the workflow"], registry: ["ai-workflow", "switch", "button"] },
  ],
  registry: ["ai-workflow"],
  props: [
    {
      rows: [
        { name: "title / description", type: "string", description: "The workflow's name and one line on when it runs, in the header." },
        {
          name: "steps / defaultSteps / onStepsChange",
          type: "AiWorkflowStep[]",
          default: "[]",
          description:
            "{ id, title, app, kind: \"trigger\" | \"ai\" | \"action\" | \"branch\", detail?, activity?, paths?, sample? }. At most one branch, at the end, with paths { id, label, steps }. An empty list offers the catalog's triggers to start from. onStepsChange runs after every add or remove.",
        },
        { name: "app", type: '"form" | "mail" | "ai" | "sheet" | "chat" | "phone" | "calendar" | "webhook" | "doc" | "branch" | { name, icon }', description: "The glyph and the name screen readers hear. Neutral line glyphs only; pass your own icon for anything else." },
        { name: "catalog", type: "AiWorkflowTemplate[]", default: "AI_WORKFLOW_CATALOG", description: "What the add menu offers (steps without an id). Triggers show only when the flow is empty, a branch only when there is none. [] hides the menu." },
        {
          name: "runStep",
          type: "(step, { signal, results, attempt }) => Promise<AiWorkflowResult | void>",
          description: "Your executor for a single step: resolve with its result, or reject and the step shows the error's message. A branch resolves with { type: \"route\", pathId } to choose its path. When it is missing, Test run plays each step's sample (result, ms, error) and the announcements say it is simulated.",
        },
        {
          name: "AiWorkflowResult",
          type: "fields | label | route | message | record | text",
          description: "What shows under a step once it ran: a field list, a label with a tone, confidence and reason, the path a branch took, a sent message, a created record, or free text. Reasons, messages and text fade in a few words at a time.",
        },
        { name: "onRunEnd", type: "({ status, ms, results, failedStepId? }) => void", description: "After a test passes, fails or is stopped. ms sums the finished steps." },
        { name: "loading", type: "boolean", default: "false", description: "Placeholder rows in place of the steps; nothing can run or be added until it is false." },
        { name: "editable", type: "boolean", default: "true", description: "The add menu and a remove button per step. Triggers are never removable." },
        { name: "autoRun", type: "boolean", default: "false", description: "Simulation only: one test run the first time the card is in view, unless it was touched before. Pressing, typing or focusing inside the card during that run jumps it to its end. Not announced." },
      ],
    },
  ],
  handles: [
    "Fills the connector to each step before it starts, then shows Running while its activity line shimmers, and the time with a check when it is done",
    "Opens each step's result under its title as it finishes, and lets the branch's tabs follow the path the run took",
    "Stops on a failed step with the reason in words, an alert glyph and Retry, which runs again from that step and keeps the earlier results",
    "Turns Test run into Stop while it runs, and reports the end through onRunEnd",
    "Adds steps from a searchable menu (arrow keys, Enter, or 1 to 9), into the shown path when the last step is a branch",
    "Removes a step in place and hands focus to the next step's remove button, or to Add step",
    "Starts an empty flow from a list of triggers, and shows placeholders while it loads",
  ],
  states: [
    { state: "Next step", moves: "The connector fills down to it", timing: "260ms, ease in-out" },
    { state: "Step running", moves: "The status swaps to a spinner and Running; the activity line shimmers", timing: "160ms swap" },
    { state: "Result", moves: "Opens under the title; reasons and messages fade in a few words at a time", timing: "70ms per 6 words, up to 0.9s" },
    { state: "Add or remove a step", moves: "The row grows in or folds away", timing: "180ms" },
    { state: "Switch path", moves: "The old path's steps fold away and the new ones grow in", timing: "180ms" },
    { state: "Reduced motion", moves: "No connector travel, word fades or row folds; the run, its times and every state stay", timing: "instant" },
  ],
  worksWith: [
    { slug: "workflow-builder", title: "Workflow Builder", note: "A free canvas with ports and an inspector, for flows that need more than one line." },
    { slug: "automations", title: "Automations", note: "The list of flows this card opens from." },
    { slug: "tool-call-card", title: "Tool Call Card", note: "When the steps are an agent's own tool calls rather than a fixed recipe." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its title and busy while a test runs. Steps are an ordered list; each title carries its app, its path and its state for screen readers (\"Add to the prep sheet, Spreadsheet, Done in 520ms\"), and every state pairs a glyph with words.",
        "A polite live region says when a test starts, as each step finishes, a failure with its reason, and the end, including that a run without runStep is simulated. The automatic first run stays silent.",
        "Add step opens a searchable list: typing filters it while focus stays in the field, which tells screen readers the active option (aria-activedescendant); Escape closes it and puts focus back on Add step. The switch under a branch works as radios with the arrow keys, Home and End. Retry passes focus to Stop before it leaves; a removed step passes it to the next remove button.",
      ],
    },
  ],
  whenToUse: ["Showing or testing a short trigger → AI → action flow inside settings, onboarding or a marketing page.", "Letting people add a step or two to a flow without a canvas."],
  whenNotToUse: ["Flows with loops, joins or several branches: use [Workflow Builder](/docs/workflow-builder).", "An agent's live run with its tool calls: use [Agent Run](/docs/agent-run)."],
};

export default meta;
