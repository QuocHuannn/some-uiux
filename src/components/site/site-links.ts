import type { FooterLinkColumn } from "@/components/ui/some-uiux/blocks/marketing/footer-parts";
import { KITS_LIVE } from "@/content/kits.generated";
import { START_HREF } from "@/lib/kit-paths";
import { ISSUES_URL, REPO_URL, SUPPORT_EMAIL } from "@/lib/site";

/** Where "All templates" leads, from the header menu and the footer: the templates by kind of site. */
export const ALL_TEMPLATES_HREF = "/templates";

/**
 * The footer's columns: the kit's groups (with their counts once known; with no templates there is no Templates
 * link), the docs, and the project links (sponsoring, the FAQ, issues and the
 * repository). Shared by the server footer and the 404 page, which builds it on the client.
 */
export function siteFooterColumns(counts: { components: number; blocks: number; templates: number } | undefined): FooterLinkColumn[] {
  const n = (label: string, count: number | undefined) => (count === undefined ? label : `${label} (${count})`);
  return [
    {
      title: "Kit",
      links: [
        { label: n("Components", counts?.components), href: "/docs/group/components" },
        { label: n("Blocks", counts?.blocks), href: "/docs/group/blocks" },
        ...(counts?.templates !== 0 ? [{ label: n("Templates", counts?.templates), href: ALL_TEMPLATES_HREF }] : []),
        ...(KITS_LIVE ? [{ label: "Style kits", href: START_HREF }] : []),
        { label: "Flows", href: "/flows" },
        { label: "Gallery", href: "/docs/gallery" },
        { label: "Wallpapers", href: "/wallpapers" },
        { label: "What’s new", href: "/docs/whats-new" },
      ],
    },
    {
      title: "Docs",
      links: [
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
}
