import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "owner-rules",
  title: "Owner Rules",
  description: "Every imported contact gets an owner: from the file, one person, a round robin or by a field, with a fallback. Owner values that match nobody, match two people or name someone who left are listed with their rows, never given to you by accident.",
  section: "Blocks",
  category: "CRM",
  usedFor: [],
  examples: [
    {
      title: "Owner Rules",
      controls: [
        "Fallback"
      ],
      registry: [
        "owner-rules"
      ],
    }
  ],
  registry: [
    "owner-rules"
  ],
  props: [
    {
      rows: [
        {
          name: "members",
          type: "Member[]",
          description: "id, name, email and active. Inactive members are never given rows."
        },
        {
          name: "plan / onPlanChange",
          type: "OwnerPlan",
          description: "rules, fallback, aliases and reassignExisting."
        },
        {
          name: "result",
          type: "AssignResult",
          description: "From assignOwners(rows, plan, members), so the split matches the import."
        },
        {
          name: "hasOwnerColumn",
          type: "boolean",
          default: "true",
          description: "Offers From the file."
        },
        {
          name: "byField",
          type: "{ key, label, values }[]",
          default: "[]",
          description: "Fields and their values with counts, for By a field."
        },
        {
          name: "updating",
          type: "number",
          default: "0",
          description: "Matched rows that update a contact; offers the reassign switch."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Owners for imported leads: from a column, one person, round robin or by a field.",
    "Cleaning owner names that match nobody or two people."
  ],
  whenNotToUse: [
    "The members of a workspace: use [Settings](/docs/settings-layout).",
    "The whole import: use [Import Wizard](/docs/template-import-wizard)."
  ]
};

export default meta;
