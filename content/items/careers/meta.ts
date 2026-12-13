import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "careers",
  title: "Careers",
  description:
    "A careers page. Open roles grouped by team with location, type and salary, filtered by team, location and type (the count is announced; an empty result offers a reset, no roles at all offers an open application). Values, benefits and the hiring steps around it. A job page with the facts, the description in sections and an apply form that validates, sends and confirms.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Careers page", "Open roles section", "Job description page", "Hiring process overview"],
  examples: [
    { title: "Careers", controls: ["Roles", "8 open None"], registry: ["careers"] },
    { title: "Job page", controls: ["Apply", "Succeeds Fails"], registry: ["careers"] },
  ],
  registry: ["careers"],
  props: [
    {
      title: "Careers",
      rows: [
        { name: "roles", type: "{ id, title, team, location, type, salary?, href? }[]", description: "Grouped by team, teams sorted. With href the whole row is one link." },
        { name: "filters", type: "boolean", default: "true with more than 4 roles", description: "Team, location and type selects built from the roles." },
        { name: "values / valuesTitle", type: "{ title, description }[] / ReactNode", default: "\"How we work\"", description: "Cards above the roles." },
        { name: "benefits / benefitsTitle", type: "string[] / ReactNode", default: "\"Benefits\"", description: "A checked list beside the values." },
        { name: "process / processTitle", type: "{ title, duration?, description? }[] / ReactNode", default: "\"How hiring works\"", description: "Numbered steps under the roles." },
        { name: "emptyAction", type: "MarketingAction", description: "Shown when there are no roles at all." },
      ],
    },
    {
      title: "JobPost",
      rows: [
        { name: "role", type: "JobRole", description: "Title and the facts line (team, location, type, salary)." },
        { name: "intro / sections", type: "ReactNode / { title, body }[]", description: "The description." },
        { name: "onApply", type: "({ name, email, link, note }) => Promise<void>", description: "Shows the apply form. Resolve for the thanks; reject with an Error to show its message." },
        { name: "applyNote / back", type: "ReactNode / MarketingAction", description: "A line under the button, and a back link above the title." },
      ],
    },
  ],
  handles: [
    "Builds the filter options from the roles and announces \"3 of 8 roles\" as they change.",
    "Validates name, email and an optional https link before sending, and moves focus to the first field with an error.",
    "Keeps what was typed when sending fails, and shows the message above the button.",
    "Sticks the apply form beside the description on wide containers and puts it under it on a phone.",
  ],
  states: [
    { state: "Filters match nothing", moves: "A dashed panel with Clear filters", timing: "instant" },
    { state: "No roles", moves: "A dashed panel with the open application link", timing: "instant" },
    { state: "Apply, sending / sent / failed", moves: "Spinner on the button / thanks replaces the form / message under the fields", timing: "announced" },
  ],
  worksWith: [
    { slug: "team-grid", title: "Team Grid", note: "Who you'd work with." },
    { slug: "stats-band", title: "Stats Band", note: "Team size, offices, funding." },
    { slug: "faq-section", title: "FAQ Section", note: "Visa, remote and interview questions." },
  ],
  notes: [],
  whenToUse: ["A company page that lists roles from your applicant tracker.", "A single role page you link from job boards."],
  whenNotToUse: ["Hundreds of roles with search and saved filters: use a data table.", "An internal referral form: use a plain form."],
};

export default meta;
