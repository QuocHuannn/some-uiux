"use client";

import { useState, ViewTransition, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { NextLink } from "@/components/docs/next-link";

/** The names a thing's picture and its ground carry while they move between pages; a Stage uses the same two. */
export const transitionName = (slug: string) => `thing-${slug}`;
export const groundName = (slug: string) => `ground-${slug}`;

/**
 * The link to a thing, with its picture, which grows into the page it opens with its tile's ground (Chromium, Safari and Firefox with view
 * transitions; elsewhere the page just opens). Only the picture that was clicked is named: a page may show a thing twice.
 */
export function ThingLink({ slug, picture, children, className }: { slug: string; /** The picture, in its `.site-pic` box. */ picture: ReactNode; children?: ReactNode; className?: string }) {
  const [lent, setLent] = useState(false);
  return (
    <NextLink href={`/docs/${slug}`} className={className} onNavigate={() => flushSync(() => setLent(true))}>
      {lent && (
        <ViewTransition name={groundName(slug)} share="site-ground" default="none">
          <span aria-hidden="true" className="site-under" />
        </ViewTransition>
      )}
      <ViewTransition name={lent ? transitionName(slug) : undefined} share="site-thing" default="none">
        {picture}
      </ViewTransition>
      {children}
    </NextLink>
  );
}
