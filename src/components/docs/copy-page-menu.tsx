"use client";

import { useEffect, useRef, useState } from "react";
import { useCodeGate, type CopyKind } from "@/components/auth/code-gate";
import { CopyPageButton } from "@/components/ui/some-uiux/blocks/docs/docs-page-header";
import type { MenuItem, MenuSection } from "@/components/ui/some-uiux/menu";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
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
 * Markdown file, the page handed to a chat app, and the source. Copies from the menu say so in a small status bubble
 * under the button, which screen readers hear too.
 */
export function CopyPageMenu({ slug, title, markdown, prompt, sourceUrl }: { slug: string; title: string; markdown: string; prompt?: string; sourceUrl?: string }) {
  const { allow } = useCodeGate();
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const announce = (text: string) => {
    setStatus(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(""), 2200);
  };
  const copy = async (text: string, done: string) => {
    try {
      await writeClipboard(text);
      announce(done);
    } catch {
      announce("Could not copy: your browser blocked the clipboard");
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
    <div className="relative inline-flex shrink-0">
      <CopyPageButton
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
      <span
        role="status"
        className={cn(
          "pointer-events-none absolute top-full right-0 z-20 mt-1.5 rounded-md bg-foreground px-2 py-1 text-[12px] font-medium whitespace-nowrap text-background shadow-[0_6px_16px_-8px_rgb(0_0_0/0.4)] transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          status ? "opacity-100" : "opacity-0",
        )}
      >
        {status}
      </span>
    </div>
  );
}
