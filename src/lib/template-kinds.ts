/**
 * The templates by the kind of site a visitor is building: what /templates lists, and the pages /templates/<id>.
 *
 * The sidebar files templates by app area (content/groups.ts); a visitor arrives with "a restaurant site" or "an online
 * store". Each template sits in exactly one kind: where `slugs` names it, else by its category (CATEGORY_KIND), so a
 * new template shows up without a change here. A slug that is not in the build yet is skipped, and so is an empty kind.
 */
export type KindSide = "site" | "app";

export interface TemplateKind {
  /** The address, /templates/<id>. It must not be a page's slug: /templates/<slug> forwards to that page. */
  id: string;
  /** In the list of kinds and the header's menu. */
  label: string;
  /** The kind's own page title. */
  title: string;
  blurb: string;
  /** A site people visit, or an app people sign in to. */
  side: KindSide;
  /** Other words for it, true of every template in it, for the search. */
  words: string[];
  /** Its templates, strongest first. */
  slugs: string[];
}

export const SIDES: { id: KindSide; label: string }[] = [
  { id: "site", label: "Websites" },
  { id: "app", label: "Apps" },
];

const t = (...names: string[]) => names.map((n) => `template-${n}`);

export const TEMPLATE_KINDS: TemplateKind[] = [
  {
    id: "local-business",
    label: "Local business",
    title: "Local business templates",
    blurb: "A place people visit or book: what it offers, when it is open and how to reserve.",
    side: "site",
    words: ["small business", "booking", "reservation"],
    slugs: t("restaurant", "clinic-booking", "fitness-studio", "home-repairs", "walking-tours", "guesthouse", "sea-bath", "tool-library", "notary-office", "parcel-tracking", "floorplan-landing"),
  },
  {
    id: "online-stores",
    label: "Online stores",
    title: "Online store templates",
    blurb: "The shop your customers see, and the back office that runs it.",
    side: "site",
    words: ["shop", "ecommerce", "e-commerce", "retail", "products"],
    slugs: t("storefront", "product-catalog", "point-of-sale", "commerce-app", "ecommerce-admin"),
  },
  {
    id: "portfolios",
    label: "Portfolios and magazines",
    title: "Portfolio and magazine templates",
    blurb: "Work and writing first: pictures, stories and the person or team behind them.",
    side: "site",
    words: ["personal site", "editorial"],
    slugs: t("portfolio", "personal-site", "magazine", "recipes", "podcast"),
  },
  {
    id: "events-and-listings",
    label: "Events and listings",
    title: "Event and listing templates",
    blurb: "A date to come to or one thing to choose from many: weddings, shows, talks, jobs, homes.",
    side: "site",
    words: ["directory", "marketplace"],
    slugs: t("conference", "wedding", "museum", "band", "job-board", "property-listings"),
  },
  {
    id: "community",
    label: "Community and causes",
    title: "Community and charity templates",
    blurb: "People who care about the same thing: give, lend a hand, ask and answer.",
    side: "site",
    words: ["nonprofit", "group", "volunteers", "members"],
    slugs: t("charity", "forum"),
  },
  {
    id: "courses",
    label: "Courses and learning",
    title: "Course and learning templates",
    blurb: "Sell a course, then teach it.",
    side: "site",
    words: ["education", "school", "training", "lessons"],
    slugs: t("course-detail", "learning-app"),
  },
  {
    id: "product-sites",
    label: "Apps and SaaS",
    title: "App and SaaS landing pages",
    blurb: "One page that introduces a product and gets people to try it.",
    side: "site",
    words: ["landing page", "startup", "marketing site", "launch"],
    slugs: t("saas-crm-landing", "kitchen-landing", "pocket-landing", "desktop-app-landing", "meadow-landing", "botanical-landing", "catalogue-landing", "signalpost-landing", "notch-app-landing"),
  },
  {
    id: "ai-products",
    label: "AI products",
    title: "AI product landing pages",
    blurb: "Landing pages where the visitor sees the agent or the model at work before signing up.",
    side: "site",
    words: ["landing page", "startup", "launch", "agent"],
    slugs: t(
      "aurora-landing",
      "studio-landing",
      "analytics-landing",
      "browser-agent-landing",
      "meeting-notes-landing",
      "frontdesk-landing",
      "casebook-landing",
      "timetable-landing",
      "platform-landing",
      "ninefive-landing",
      "agent-badge-landing",
    ),
  },
  {
    id: "docs-and-help",
    label: "Docs and help",
    title: "Docs and help center templates",
    blurb: "Where people read how a product works, and where a team keeps the answers current.",
    side: "site",
    words: ["documentation", "help center", "knowledge base", "support articles"],
    slugs: t("docs-site", "help-articles"),
  },
  {
    id: "dashboards",
    label: "Dashboards",
    title: "Dashboard templates",
    blurb: "The first screen after sign-in: the numbers that matter and what needs a look today.",
    side: "app",
    words: ["analytics", "metrics", "reports", "kpi"],
    slugs: t("app-dashboard", "site-analytics", "revenue-dashboard", "growth-activation", "workspace-overview"),
  },
  {
    id: "money",
    label: "Money and invoices",
    title: "Finance and invoicing templates",
    blurb: "Budgets, spending, invoices and trades, with totals that follow every edit.",
    side: "app",
    words: ["finance", "accounting", "budget"],
    slugs: t("household-budget", "finance-overview", "invoice-editor", "trading-desk", "expense-app", "invoices", "spend-overview"),
  },
  {
    id: "customers-and-support",
    label: "Customers and support",
    title: "CRM and support templates",
    blurb: "Contacts, deals, tickets and mail, each with the person's history beside it.",
    side: "app",
    words: ["crm", "sales", "helpdesk", "customer service"],
    slugs: t("crm", "support-inbox", "mail", "customers", "support-ops", "import-wizard"),
  },
  {
    id: "projects-and-teams",
    label: "Projects and teams",
    title: "Project and team templates",
    blurb: "Plans, calendars, files and people for a team that works together every day.",
    side: "app",
    words: ["project management", "tasks", "collaboration"],
    slugs: t("projects-app", "calendar-app", "project-work-items", "team-directory", "file-manager", "coding-workspace"),
  },
  {
    id: "admin-panels",
    label: "Admin panels",
    title: "Admin panel templates",
    blurb: "The back office of a product: members, billing and what is broken right now.",
    side: "app",
    words: ["admin", "back office", "internal tool", "settings"],
    slugs: t("users-admin", "billing", "incident-console"),
  },
  {
    id: "ai-apps",
    label: "AI apps",
    title: "AI app templates",
    blurb: "Chat, agents and their runs as whole screens, from the first prompt to the approval.",
    side: "app",
    words: ["agent", "chatbot", "assistant", "llm"],
    slugs: [...t("ai-workspace", "agent-home"), "screen-chat", "dashboard-agent-ops", ...t("llm-playground", "agent-team-brief", "agent-ops")],
  },
  {
    id: "content-tools",
    label: "Content tools",
    title: "Content tool templates",
    blurb: "Write, design and publish: an editor with its list of posts, and a canvas for one page.",
    side: "app",
    words: ["cms", "editor", "publishing"],
    slugs: t("ai-cms", "canvas-editor"),
  },
];

/** The kind of a template no `slugs` list names yet, by its category in the sidebar. */
export const CATEGORY_KIND: Record<string, string> = {
  "Landing pages": "product-sites",
  Dashboards: "dashboards",
  "Admin apps": "admin-panels",
  "AI apps": "ai-apps",
  "Agent ops": "ai-apps",
  "Chat apps": "ai-apps",
  "Mail apps": "customers-and-support",
  "CRM apps": "customers-and-support",
  "Commerce apps": "online-stores",
  "Project apps": "projects-and-teams",
  "CMS apps": "content-tools",
  "Docs sites": "docs-and-help",
};
export const FALLBACK_KIND = "product-sites";
