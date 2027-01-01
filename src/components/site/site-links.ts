import { KITS_LIVE } from "@/content/kits.generated";
import { START_HREF } from "@/lib/kit-paths";
import { ISSUES_URL, REPO_URL, SUPPORT_EMAIL } from "@/lib/site";

/** Where "All templates" leads, from the header menu and the footer: the templates by kind of site. */
export const ALL_TEMPLATES_HREF = "/templates";

export interface FooterColumn {
  title: string;
  links: { label: string; href: string; external?: boolean }[];
}

/** The footer's columns: the library, the docs and the project. */
export const siteFooterColumns = (): FooterColumn[] => [
  {
    title: "Library",
    links: [
      { label: "Everything", href: "/docs/gallery" },
      { label: "Components", href: "/docs/group/components" },
      { label: "Blocks", href: "/docs/group/blocks" },
      { label: "Templates", href: ALL_TEMPLATES_HREF },
      ...(KITS_LIVE ? [{ label: "Style kits", href: START_HREF }] : []),
      { label: "Flows", href: "/flows" },
      { label: "Wallpapers", href: "/wallpapers" },
    ],
  },
  {
    title: "Docs",
    links: [
      { label: "What’s new", href: "/docs/whats-new" },
      { label: "Introduction", href: "/docs/introduction" },
      { label: "Installation", href: "/docs/installation" },
      { label: "Theming", href: "/docs/theming" },
      { label: "Adapters", href: "/docs/adapters" },
      { label: "AI and MCP", href: "/docs/ai-and-mcp" },
      // Every page as a list for AI agents (src/app/llms.txt/route.ts).
      { label: "llms.txt", href: "/llms.txt" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "Sponsor", href: "/sponsor" },
      { label: "FAQ", href: "/#faq" },
      { label: "Issues", href: ISSUES_URL, external: true },
      { label: "Contact", href: `mailto:${SUPPORT_EMAIL}` },
      { label: "Privacy", href: "/privacy" },
      { label: "GitHub", href: REPO_URL, external: true },
    ],
  },
];
