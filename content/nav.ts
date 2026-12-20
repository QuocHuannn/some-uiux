/** Sidebar structure: sections and their categories (group slugs), in display order. Hand-maintained. */
export interface NavSectionDef {
  id: string;
  label: string;
  /** Group slug of the section's own page (/docs/group/<slug>), when it has one. */
  group?: string;
  /** Category group slugs, in order. Pages come from each group's item list. */
  categories: string[];
}

export const NAV_STRUCTURE: NavSectionDef[] = [
  { id: "docs", label: "Docs", group: "docs", categories: ["getting-started", "foundations", "integrations"] },
  {
    id: "components",
    label: "Components",
    group: "components",
    categories: ["actions", "forms", "overlays", "navigation", "data-display", "media", "feedback", "effects", "text-animation"],
  },
  {
    id: "blocks",
    label: "Blocks",
    group: "blocks",
    categories: [
      "agents",
      "runs-traces",
      "review",
      "operations",
      "gateway-models",
      "evals-data",
      "analytics-maps",
      "chat",
      "trust-safety",
      "safeguards",
      "engagement",
      "answer-cards",
      "coding-agents",
      "voice",
      "crm",
      "workspace",
      "account-settings",
      "billing",
      "layout",
      "marketing",
      "content",
      "education",
      "illustrations",
      "backgrounds",
    ],
  },
  {
    id: "templates",
    label: "Templates",
    categories: ["landing-pages", "dashboards", "admin-apps", "ai-apps", "mail-apps", "commerce-apps", "project-apps", "crm-apps", "cms-apps", "docs-sites", "agent-ops", "chat-apps"],
  },
  { id: "flows", label: "Flows", group: "flows", categories: ["agent-flows", "money-flows", "scheduling-flows", "account-flows", "growth-flows"] },
];
