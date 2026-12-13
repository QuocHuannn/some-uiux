import type { Integration } from "@/components/ui/some-uiux/integrations-section/integrations-section";

/** Generic connector names on purpose: no third-party brands, so every mark is a neutral monogram. */
export const CONNECTORS: Integration[] = [
  { name: "Chat workspace", category: "Messaging", description: "Post run summaries to a channel and approve steps from a thread.", href: "#integrations/chat" },
  { name: "Team mail", category: "Messaging", description: "Draft replies in your voice and file threads by topic.", href: "#integrations/mail" },
  { name: "Issue tracker", category: "Engineering", description: "Open an issue from a failed run, with the trace attached.", href: "#integrations/issues" },
  { name: "Code host", category: "Engineering", description: "Review pull requests and leave comments on the diff.", href: "#integrations/code" },
  { name: "Data warehouse", category: "Data", description: "Ask questions of your tables in plain language. Results stay in your account.", href: "#integrations/warehouse" },
  { name: "Spreadsheets", category: "Data", description: "Read and update shared sheets on a schedule.", href: "#integrations/sheets" },
  { name: "Docs wiki", monogram: "Wk", category: "Knowledge", description: "Answer from your handbook, with a citation for every claim.", href: "#integrations/wiki" },
  { name: "Cloud drive", category: "Knowledge", description: "Index PDFs and slide decks from shared folders.", badge: "Beta", href: "#integrations/drive" },
  { name: "Customer records", category: "Data", description: "Enrich accounts and log every call back to the record.", badge: "Soon" },
];
