"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/site/icons";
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

/**
 * The tree of the docs beside a page, from 1020px; below that the same tree folded into one line above it, which works
 * without script.
 */
export function DocsShell({ tree, children }: { tree: DocsTree; children: ReactNode }) {
  const here = usePathname().replace(/^\/docs\/(group\/)?/, "").replace(/\/+$/, "");
  const at = tree.flatMap((c) => c.pages).find(([slug]) => slug === here)?.[1];
  const fold = useRef<HTMLDetailsElement>(null);
  // The page changes, the frame may stay: the fold closes behind the link that was pressed.
  useEffect(() => {
    if (fold.current) fold.current.open = false;
  }, [here]);
  return (
    <div className="site-docs">
      <nav aria-label="Docs pages" className="site-docs-tree">
        <Tree tree={tree} here={here} />
      </nav>
      <details ref={fold} className="site-docs-fold">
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
      <div className="min-w-0">{children}</div>
    </div>
  );
}
