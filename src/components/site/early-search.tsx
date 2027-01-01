"use client";

import { useHydrated } from "./client-hooks";

const JS = `(()=>{let hit=false;const on=e=>{if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==="k"){e.preventDefault();hit=true}};document.addEventListener("keydown",on);window.__suEarlySearch=()=>{document.removeEventListener("keydown",on);return hit}})()`;

/**
 * Runs as the HTML arrives: remembers a ⌘K or Ctrl+K pressed before the page has its own listener. Nothing on a page
 * reached by a link: the listener is there already, and React does not run a script it renders.
 */
export function EarlySearch() {
  const hydrated = useHydrated();
  return hydrated ? null : <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: JS }} />;
}
