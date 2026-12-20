import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "infra-plan-readback",
  title: "Infra Plan Readback",
  description:
    "Reads a Terraform or OpenTofu JSON plan back before apply: one sentence for the consequence, create, update, replace and destroy counts, then every destroy and replacement with data stores first, the attribute that forces each replacement, destroy-before-create gaps and force_destroy or skip_final_snapshot notes. Apply stays locked until each data-holding loss is ticked and, in production, the workspace is typed.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Infrastructure consoles and CI review pages that show a plan before someone presses Apply",
    "Coding agents that propose an infrastructure change and need a person's informed yes",
    "Pull request bots that summarise what a plan destroys",
  ],
  examples: [
    { title: "Infra Plan Readback", controls: ["Workspace", "staging-ap prod-ap", "Plan", "Storage change Routine Odd action", "Apply", "Succeeds Fails"], registry: ["infra-plan-readback"] },
    { title: "Paste a plan", controls: ["Paste", "Plan JSON Plan text State Cut off"], registry: ["infra-plan-readback", "textarea"] },
  ],
  registry: ["infra-plan-readback"],
  props: [
    {
      title: "InfraPlanReadback",
      rows: [
        { name: "plan", type: "unknown", default: "required", description: "`terraform show -json <planfile>` output, as text (a BOM or CRLF is fine) or parsed." },
        { name: "workspace", type: "string", description: "The workspace or environment name; it heads the card and is what gets typed in production." },
        { name: "production", type: "boolean", description: "Force production handling on or off. By default the workspace name or var.environment decides (prod, prd, production, live; not pre-prod or nonprod)." },
        { name: "statefulTypes / isStateful", type: "string[] / (type) => boolean", description: "Add resource types that hold data, or replace the built-in list with your own test." },
        { name: "onApply / onCancel", type: "() => unknown / () => void", description: "Apply runs only once every tick is in; a promise shows Applying… and ignores repeat presses. Cancel shows when given." },
        { name: "maxRows", type: "number", default: "6", description: "Rows per list before Show more." },
        { name: "announce", type: "boolean", default: "true", description: "Speak status changes through a polite live region. Turn off when many cards share a page." },
        { name: "messages", type: "Partial<InfraPlanMessages>", description: "Every visible and spoken string; `actions` may be partial." },
      ],
    },
    {
      title: "Pure helpers",
      rows: [
        { name: "readPlan(input, options)", type: "PlanReadback", description: "Counts, the sorted changes, applyable, var.environment. Never throws: bad input returns `ok: false` with a reason." },
        { name: "actionOf / isLoss / isProductionName / typeFromAddress", type: "functions", description: "Map an actions array to one action, pick the rows that need a yes, read a production name, get the type from an address with keys." },
      ],
    },
  ],
  handles: [
    "Says the consequence first in one sentence, with chips for how many hold data and how many are destroyed before their replacement exists.",
    "Lists destroys and replacements before anything else, data stores first, each with the attribute that forces it (before → after; sensitive values hidden, including anything marked under the path) and why Terraform plans it.",
    "Each data-holding loss needs its own tick; a plan with only other losses needs one tick for all of them. In production the workspace name must be typed too.",
    "Actions it does not recognise are listed, amber and locked until ticked, never read as no change. `forget` (dropped from state, left running) is its own line.",
    "Reads hostile input without throwing or reassuring: not JSON, the human-readable plan, a state file, a cut-off paste, format 2.x, a non-list resource_changes and prototype keys each get an error, never a green line.",
    "Apply stays focusable while locked; pressing it says why and moves focus to the first open tick or the workspace field.",
    "A new plan clears every tick and the typed name, with a notice, because the yes was for a different plan.",
    "A var.environment that disagrees with the workspace about production is called out.",
  ],
  states: [
    { state: "Working", moves: "Apply shows a spinner and a sweeping band", timing: "until the promise settles" },
    { state: "Checkboxes", moves: "The kit check draws in", timing: "120ms" },
    { state: "Reduced motion", moves: "No sweep, no draw", timing: "0ms" },
  ],
  worksWith: [
    { slug: "git-readback", title: "Git Readback", note: "The same readback for git commands that delete work." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "Put the readback in an agent's request to apply." },
    { slug: "release-readiness", title: "Release Readiness", note: "The checks and sign-offs around a rollout." },
  ],
  notes: [
    {
      title: "Where the data comes from",
      paragraphs: [
        "Nothing here runs Terraform. Save the plan (`terraform plan -out plan.tfplan`), then pass `terraform show -json plan.tfplan` from your backend or CI. The lock lives in this card only: protect real state with deletion protection, prevent_destroy and policy checks in CI too.",
        "Data stores are recognised by resource type (a built-in list for the big clouds plus your own). A plan made against stale state or another workspace cannot be detected from the JSON.",
      ],
    },
  ],
  whenToUse: ["Whenever a person approves an infrastructure plan, especially one an agent or a pipeline produced."],
  whenNotToUse: ["Git commands that delete work: use [Git Readback](/docs/git-readback).", "A staged rollout with checks and sign-offs: use [Release Readiness](/docs/release-readiness)."],
};

export default meta;
