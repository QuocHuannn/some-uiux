"use client";

import { Icon } from "@/components/site/icons";
import { useSite } from "@/components/site/site-shell";

/** Opens the site's search. */
export function SearchButton({ children }: { children: string }) {
  const { openSearch } = useSite();
  return (
    <button type="button" className="site-btn" onClick={() => openSearch()}>
      <Icon name="search" />
      {children}
    </button>
  );
}
