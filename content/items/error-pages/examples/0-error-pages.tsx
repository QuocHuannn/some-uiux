"use client";

import { NotFoundPage } from "@/components/ui/some-uiux/blocks/error/error-pages";
import { NotFoundArt } from "../art";

export const title = "Error Pages";
export const flush = true;

export default function NotFoundExample() {
  return (
    <div className="bg-background">
    <NotFoundPage
      fullHeight={false}
      art={NotFoundArt}
      search={{ onSearch: () => {}, placeholder: "Search docs and blog" }}
      links={[
        { label: "Docs", href: "#docs", description: "Guides and API reference" },
        { label: "Changelog", href: "#changelog", description: "What shipped this week" },
        { label: "Status", href: "#status", description: "Uptime and incidents" },
      ]}
      home={{ href: "#home" }}
    />
    </div>
  );
}
