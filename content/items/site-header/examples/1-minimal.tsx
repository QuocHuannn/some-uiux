"use client";

import { useState } from "react";
import { SiteHeader, type NavEntry } from "@/components/ui/some-uiux/blocks/site/site-header";
import { Button } from "@/components/ui/some-uiux/button";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Brand, Page } from "./0-site-header";

export const title = "Minimal";
export const flush = true;

const NAV: NavEntry[] = [
  { label: "Docs", href: "#/docs" },
  { label: "Changelog", href: "#/changelog" },
  { label: "Status", href: "#/status" },
];

export default function MinimalExample() {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  return (
    <div className="px-4 pt-[15px] pb-[17px]">
    <div ref={setRoot} className="h-[300px] overflow-hidden rounded-xl border bg-background" onClickCapture={(e) => (e.target as Element).closest?.("a[href]") && e.preventDefault()}>
      <SiteHeader
        scrollRoot={root ?? undefined}
        variant="minimal"
        brand={<Brand />}
        nav={NAV}
        currentHref="#/docs"
        search={{ onOpen: () => {}, label: "Search docs" }}
        actions={
          <span className="flex items-center gap-3 pl-1">
            <Avatar label="Noor Haddad" initials="NH" size="md" shape="circle" />
            <Button size="sm" variant="secondary">New project</Button>
          </span>
        }
      />
      <Page />
    </div>
    </div>
  );
}
