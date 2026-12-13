import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-crm",
  title: "CRM",
  description: "A small CRM on the App Shell: a contacts table, a deal pipeline and a record page. The record puts the header, the activity timeline and an agent that proposes company details side by side, and nothing is written until you accept it. Every write and every AI call is a function you replace with your own request.",
  section: "Templates",
  category: "CRM apps",
  usedFor: [
    "Small sales CRM",
    "Account and contact records",
    "Deal pipeline",
    "Agent-assisted data entry",
    "Back office for a sales team"
  ],
  examples: [
    {
      title: "CRM",
      controls: [],
      registry: [
        "template-crm"
      ],
    }
  ],
  registry: [
    "template-crm"
  ],
  props: [
    {
      rows: [
        {
          name: "contacts",
          type: "CrmContact[]",
          default: "a fictional set",
          description: "The rows of the table. Each carries the company details the enrichment panel compares against."
        },
        {
          name: "deals / stages",
          type: "Deal[] / PipelineStage[]",
          default: "a fictional pipeline",
          description: "The board of the Deals page."
        },
        {
          name: "members",
          type: "CrmMember[]",
          default: "a fictional team",
          description: "The people on the Settings page."
        },
        {
          name: "avatarFor",
          type: "(name) => string | undefined",
          description: "A picture for a person. Without it the avatars show initials."
        },
        {
          name: "onExplainScore",
          type: "(contact, signal) => Promise<ScoreExplanation>",
          default: "a stand-in",
          description: "Asks a model why a lead scores what it does."
        },
        {
          name: "onDraftEmail / onSendEmail",
          type: "(contact, request, signal) => Promise<DraftResult> / (contact, email) => Promise<void>",
          default: "stand-ins",
          description: "Writes the reply and sends it once the person approves."
        },
        {
          name: "onEnrich",
          type: "(contact, signal) => Promise<EnrichmentField[]>",
          default: "a stand-in",
          description: "Asks the agent about the company of a record. Pass the signal to your request."
        },
        {
          name: "onApply",
          type: "(contact, changes) => void | Promise",
          description: "Writes the accepted enrichment changes."
        },
        {
          name: "onAddNote",
          type: "(contact, text) => void | Promise",
          description: "Saves a note typed in the timeline."
        },
        {
          name: "recordAside",
          type: "(contact) => ReactNode",
          description: "More cards in the side column of a record, under the enrichment panel."
        },
        {
          name: "importAdapter",
          type: "ImportAdapter",
          default: "in memory",
          description: "What the Import button on Contacts writes through. It opens the Import Wizard; on Done the new contacts are highlighted at the top."
        },
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls."
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "For a page shown inside another page: no second main or aside landmark."
        },
        {
          name: "labelPrefix",
          type: "string",
          description: "Prefixes the shell's landmark names so several previews on one page stay unique."
        }
      ]
    }
  ],
  handles: [
    "Lays out a CRM on the App Shell: a sidebar with Contacts and Deals, a contacts table with search and sort, a pipeline board and a record page.",
    "Opens a record from a table row: the header with the stage, owner, tags and quick actions, the activity timeline with a note field, and a side column.",
    "Lets an agent propose company details with a source and a confidence for each and writes only what you accept, scores the lead with the reasons behind it, and drafts a reply you approve before it is sent.",
    "Moves deals between stages by drag or by keyboard, with the stage totals and the weighted value kept up to date, and keeps a Settings page with the workspace, its members and the stages.",
    "Leaves a slot under the enrichment panel for your own cards.",
    "Fetches nothing: every write and every AI call is a function you replace with your own request."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing moves; the table paints as it is",
      timing: "none"
    },
    {
      state: "Open a record",
      moves: "The record replaces the table at once",
      timing: "none"
    },
    {
      state: "Agent runs",
      moves: "The loader shows the search, then the proposals appear",
      timing: "120ms, ease out"
    },
    {
      state: "Move a deal",
      moves: "The card glides to its slot and the totals count to their new values",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "app-shell",
      title: "App Shell",
      note: "The frame around every page: sidebar, topbar and breadcrumb."
    },
    {
      slug: "data-table",
      title: "Data Table",
      note: "The contacts list."
    },
    {
      slug: "record-header",
      title: "Record Header",
      note: "The top of a record."
    },
    {
      slug: "record-timeline",
      title: "Record Timeline",
      note: "The activity of a record."
    },
    {
      slug: "deal-pipeline",
      title: "Deal Pipeline",
      note: "The Deals page."
    },
    {
      slug: "enrichment-panel",
      title: "Enrichment Panel",
      note: "The agent's proposals on a record."
    },
    {
      slug: "lead-score",
      title: "Lead Score",
      note: "The score and its reasons, top of the side column."
    },
    {
      slug: "ai-email-draft",
      title: "AI Email Draft",
      note: "The reply an agent drafts, above the timeline."
    }
  ],
  notes: [],
  whenToUse: [
    "A small CRM: a contacts table, a deal pipeline and a record page with its timeline and an agent that proposes company details.",
    "A starting point for a sales tool where every write and every AI call is your own endpoint."
  ],
  whenNotToUse: [
    "A signed-in home screen with agents: use [App Dashboard](/docs/template-app-dashboard).",
    "Just the pipeline board: use [Deal Pipeline](/docs/deal-pipeline)."
  ]
};

export default meta;
