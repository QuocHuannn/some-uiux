"use client";

import { useCodeGate, type CopyKind, type CopyMeta } from "@/components/auth/code-gate";
import { CopyPageButton } from "@/components/ui/some-uiux/blocks/docs/docs-page-header";
import type { MenuItem, MenuSection } from "@/components/ui/some-uiux/menu";
import { toast } from "@/components/site/toast";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { chatLinks, chatMessage, markdownPath, MCP_SETUP } from "@/lib/handoff";

/** Menu links that hand the page's text to someone: gated like the copies, with what they count as. */
const GATED_LINKS: Record<string, CopyKind> = { "view-md": "markdown", claude: "ai_handoff", chatgpt: "ai_handoff" };

const glyph = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const MarkdownGlyph = () => (
  <svg {...glyph}>
    <rect x="1.75" y="3.75" width="12.5" height="8.5" rx="1.75" />
    <path d="M4.25 10V6l1.75 2 1.75-2v4M10.75 6v4m-1.5-1.5 1.5 1.5 1.5-1.5" />
  </svg>
);
const PromptGlyph = () => (
  <svg {...glyph}>
    <path d="M8 2.25 9.2 6.8l4.55 1.2L9.2 9.2 8 13.75 6.8 9.2 2.25 8 6.8 6.8z" />
  </svg>
);
const PlugGlyph = () => (
  <svg {...glyph}>
    <path d="M6 2.25v3M10 2.25v3M4.25 5.25h7.5v2.5a3.75 3.75 0 0 1-7.5 0zM8 11.5v2.25" />
  </svg>
);
const OutGlyph = () => (
  <svg {...glyph}>
    <path d="M9.5 2.75h3.75V6.5M13.25 2.75 7.5 8.5M11.75 9.5v2.25a1.5 1.5 0 0 1-1.5 1.5h-6a1.5 1.5 0 0 1-1.5-1.5v-6a1.5 1.5 0 0 1 1.5-1.5H6.5" />
  </svg>
);
const CodeGlyph = () => (
  <svg {...glyph}>
    <path d="m5.5 4.5-3.25 3.5 3.25 3.5M10.5 4.5l3.25 3.5-3.25 3.5" />
  </svg>
);

/**
 * The Copy page split button and its menu: the page as Markdown, the agent prompt (item pages), the MCP setup, the
 * Markdown file, the page handed to a chat app, and the source. Copies from the menu say so at the
 * foot of the screen, which screen readers hear too.
 */
export function CopyPageMenu({ slug, title, markdown, prompt, sourceUrl }: { slug: string; title: string; markdown: string; prompt?: string; sourceUrl?: string }) {
  const gate = useCodeGate();
  // A docs page is public: its text needs no account. An item's page brings its code.
  const free = prompt === undefined;
  const allow = (meta: CopyMeta) => (free && gate.locked) || gate.allow(meta);
  const copy = async (text: string, done: string) => {
    try {
      await writeClipboard(text);
      toast(done);
    } catch {
      toast("Could not copy: your browser blocked the clipboard");
    }
  };

  const links = chatLinks(chatMessage(title, slug, prompt !== undefined));
  const items: MenuSection[] = [
    {
      id: "copy",
      items: [
        { id: "markdown", label: "Copy as Markdown", description: "This page, ready for an LLM", icon: <MarkdownGlyph /> },
        ...(prompt ? [{ id: "prompt", label: "Copy prompt for your agent", description: "Install, import, usage, props, accessibility", icon: <PromptGlyph /> } satisfies MenuItem] : []),
        { id: "mcp", label: "MCP: add the registry", description: "Copy the components.json and MCP setup", icon: <PlugGlyph /> },
      ],
    },
    {
      id: "open",
      label: "Open",
      items: [
        { id: "view-md", label: "View as Markdown", href: markdownPath(slug), target: "_blank", icon: <MarkdownGlyph /> },
        { id: "claude", label: "Open in Claude", description: "Asks it to read this page", href: links.claude, target: "_blank", icon: <OutGlyph /> },
        { id: "chatgpt", label: "Open in ChatGPT", description: "Asks it to read this page", href: links.chatgpt, target: "_blank", icon: <OutGlyph /> },
        ...(sourceUrl ? [{ id: "source", label: "View source on GitHub", href: sourceUrl, target: "_blank", icon: <CodeGlyph /> } satisfies MenuItem] : []),
      ],
    },
  ];

  return (
    // The frame's button look (.site-btn) on the kit's split button.
    <CopyPageButton
      label={
        <>
          Copy as Markdown
          {gate.locked && !free && <span className="ml-1.5 font-normal">(free account)</span>}
        </>
      }
      className="rounded-[10px] border-0 bg-transparent [&_button]:h-9 [&_button]:w-auto [&_button]:min-w-9 [&_button]:rounded-[10px] [&_button]:border-0 [&_button]:px-3 [&_button]:text-[14.5px] [&_button]:font-[560] [&_button]:text-(--site-soft) pointer-coarse:[&_button]:h-11 pointer-coarse:[&_button]:min-w-11 [&_button:last-child:not(:first-child)]:px-2 [&_button:hover]:bg-(--site-wash) [&_button:hover]:text-(--site-ink)"
      getText={() => {
        // Throwing aborts the copy (CopyPageButton catches it): the sign-in dialog is open instead.
        if (!allow({ item: slug, kind: "markdown" })) throw new Error("Sign in to copy");
        return markdown;
      }}
      items={items}
      onSelect={(item, event) => {
        if (item.id === "markdown") {
          if (allow({ item: slug, kind: "markdown" })) void copy(markdown, "Page copied as Markdown");
        } else if (item.id === "prompt" && prompt) {
          if (allow({ item: slug, kind: "prompt" })) void copy(prompt, "Prompt copied");
        } else if (item.id === "mcp") void copy(MCP_SETUP, "MCP setup copied");
        // Link rows: Markdown and the AI hand-offs are gated; a stopped click does not open the link.
        else if (item.id in GATED_LINKS && !allow({ item: slug, kind: GATED_LINKS[item.id] })) event.preventDefault();
      }}
    />
  );
}
