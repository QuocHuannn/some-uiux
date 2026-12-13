import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-project-work-items",
  title: "Project Work Items",
  description: "A project page for a team of people and agents: the work items on a Gantt timeline grouped by phase, with details in a row under the item, plus Table, List and Calendar views. When an item runs late the Planner proposes new dates for it and what waits on it; the old bars stay as ghosts and nothing moves until you approve.",
  section: "Templates",
  category: "Dashboards",
  usedFor: [
    "Project pages for people and agents",
    "Launch plans",
    "Team work views",
    "Agent-proposed reschedules",
    "Client project tracking"
  ],
  examples: [
    {
      title: "Project Work Items",
      controls: [],
      registry: [
        "template-project-work-items"
      ],
    }
  ],
  registry: [
    "template-project-work-items"
  ],
  props: [
    {
      rows: [
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the sidebar sticks. fill: the app fills its parent and the main column scrolls."
        },
        {
          name: "defaultScreen",
          type: "\"timeline\" | \"proposal\" | \"table\" | \"list\" | \"calendar\"",
          default: "\"timeline\"",
          description: "What it opens on. proposal is the timeline with the Planner's plan open. A phone opens on the list."
        },
        {
          name: "embedded / labelPrefix",
          type: "boolean / string",
          default: "false / -",
          description: "For an app shown inside another page: no second main landmark, and unique navigation labels."
        },
        {
          name: "Data",
          type: "project-work-items-data.tsx",
          description: "ITEMS, GROUPS, PEOPLE, AGENTS, RANGE, TODAY and PLAN for a made-up launch in January and February 2027. Replace it with yours."
        }
      ]
    }
  ],
  handles: [
    "Puts one project's work items in four views on the App Shell: a Gantt timeline grouped by phase, a sortable table, a list with a small track per item, and a month calendar.",
    "Opens an item's details in a row under its bar, with its subtasks on the list side, so the rest of the plan stays in view.",
    "Lets the Planner agent propose new dates for a late item: the chain is computed with knockOn, the old bars stay as ghosts, and nothing moves until Approve.",
    "Counts what is late in the header and drops the badge when an approved plan fixes it.",
    "Lists the agents on the project in the sidebar with what each is doing.",
    "Opens on the list on a phone, with a sticky id column on the timeline and a bottom sheet for an item and the plan."
  ],
  states: [
    {
      state: "First render",
      moves: "The timeline with Wireframes open",
      timing: "none"
    },
    {
      state: "Review the plan",
      moves: "The proposal row opens under LRK-083",
      timing: "none"
    },
    {
      state: "Approve",
      moves: "Three bars move by 3 days; the late badge goes",
      timing: "none"
    },
    {
      state: "Open an item on a phone",
      moves: "A bottom sheet rises",
      timing: "the Sheet's own"
    }
  ],
  worksWith: [
    {
      slug: "gantt-timeline",
      title: "Gantt Timeline",
      note: "The timeline view."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "Approve or Reject the plan."
    },
    {
      slug: "data-table",
      title: "Data Table",
      note: "The table view."
    },
    {
      slug: "app-shell",
      title: "App Shell",
      note: "The frame around the page."
    },
    {
      slug: "template-agent-team-brief",
      title: "Agent Team Brief",
      note: "A morning page for the agents themselves."
    }
  ],
  notes: [],
  whenToUse: [
    "A project page where people and agents share the work: a timeline, a table, a list and a calendar of the same items.",
    "A starting point for an agent that proposes date changes a person approves."
  ],
  whenNotToUse: [
    "Only the timeline: install that block on its own: use [Gantt Timeline](/docs/gantt-timeline).",
    "A morning page for the agents themselves: use [Agent Team Brief](/docs/template-agent-team-brief)."
  ]
};

export default meta;
