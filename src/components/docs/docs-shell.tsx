"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/site/icons";
import { useDocHeadings } from "@/components/ui/some-uiux/blocks/docs/docs-toc";
import { NextLink } from "./next-link";

/** The docs by category; a page is its slug, its title and a 1 when it belongs under the page before it (the three adapters). */
export type DocsTree = { label: string; pages: [slug: string, title: string, under: 0 | 1][] }[];

function Tree({ tree, here }: { tree: DocsTree; here: string }) {
  return tree.map((c) => (
    <section key={c.label} aria-label={c.label}>
      <h2>{c.label}</h2>
      <ul>
        {c.pages.map(([slug, title, under]) => (
          <li key={slug}>
            <NextLink href={`/docs/${slug}`} aria-current={here === slug ? "page" : undefined} className={under ? "site-row pl-6!" : "site-row"}>
              <span>{title}</span>
            </NextLink>
          </li>
        ))}
      </ul>
    </section>
  ));
}

/** What is on this page, in the bar above it. A page with three headings or fewer is short enough to scroll. */
function OnThisPage() {
  const items = useDocHeadings("article");
  const fold = useRef<HTMLDetailsElement>(null);
  if (items.length <= 3) return null;
  return (
    <details ref={fold} name="docs-bar" className="site-docs-fold site-docs-here">
      <summary>
        On this page
        <Icon name="down" />
      </summary>
      <nav aria-label="On this page">
        <ul onClick={(e) => e.target instanceof Element && e.target.closest("a") && fold.current && (fold.current.open = false)}>
          {items.map((h) => (
            <li key={h.id}>
              <a href={`#${h.id}`} className={h.depth > 2 ? "site-row pl-6!" : "site-row"}>
                <span>{h.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}

/**
 * The tree of the docs beside a page, from 1020px; below that a bar that stays under the header, with the same tree folded
 * into it (it works without script) and, up to 1280px, what is on this page.
 */
export function DocsShell({ tree, children }: { tree: DocsTree; children: ReactNode }) {
  const here = usePathname().replace(/^\/docs\/(group\/)?/, "").replace(/\/+$/, "");
  const at = tree.flatMap((c) => c.pages).find(([slug]) => slug === here)?.[1];
  const bar = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLDetailsElement>(null);
  // The page changes, the frame may stay: the fold closes behind the link that was pressed.
  useEffect(() => {
    if (fold.current) fold.current.open = false;
  }, [here]);
  // The lists lie over the page: a press beside them or Escape puts them away.
  useEffect(() => {
    const shut = (focus: boolean) => {
      const open = bar.current?.querySelector<HTMLDetailsElement>("details[open]");
      if (!open) return;
      open.open = false;
      if (focus) open.querySelector("summary")?.focus();
    };
    const press = (e: PointerEvent) => e.target instanceof Node && !bar.current?.contains(e.target) && shut(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && shut(true);
    document.addEventListener("pointerdown", press);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <div className="site-docs">
      <nav aria-label="Docs pages" className="site-docs-tree">
        <Tree tree={tree} here={here} />
      </nav>
      <div ref={bar} className="site-docs-bar">
        <details ref={fold} name="docs-bar" className="site-docs-fold site-docs-all">
          <summary>
            Docs
            {at && <span>{at}</span>}
            <Icon name="down" />
          </summary>
          <nav aria-label="All docs pages">
            <div>
              <Tree tree={tree} here={here} />
            </div>
          </nav>
        </details>
        <OnThisPage key={here} />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
