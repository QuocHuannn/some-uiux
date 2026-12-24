"use client";

import { HelpCenter } from "../../blocks/content/help-center";
import { ARTICLES, CATEGORIES, NAME } from "./plain-docs-content";
import { PlainDocsFrame } from "./plain-docs-frame";

/** The help pages: a search, four doors, and what people ask most. The words are in plain-docs-content.ts. */
export function PlainDocsHelp() {
  return (
    <PlainDocsFrame active="/help">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="sr-only">{NAME} help</h1>
        <HelpCenter
          // The question stands on the page itself; only what can be opened is a card, with the docs page's edge.
          className="[&>header]:bg-transparent [&>header]:py-8 [&>header]:shadow-none [&_:is(ul,aside,li>button)]:border-border [&>aside]:rounded-[12px] [&>aside]:border [&>aside]:px-4 [&>aside]:shadow-none [&_h3.font-heading]:text-[20px] [&_ul.bg-card]:border [&_ul.bg-card]:shadow-none [&_li>button.bg-card]:border [&_li>button.bg-card]:shadow-none"
          title="What went wrong?"
          description="Paste the line from the email or the terminal. Most of them are answered here."
          placeholder="Search the help pages"
          categories={CATEGORIES}
          articles={ARTICLES}
          contact={{ title: "Still stuck, or it is urgent?", text: "Two people answer, every day from 7 to 22 UTC. Send the output of dunlin doctor along.", label: "Write to us", href: "#write" }}
        />
      </div>
    </PlainDocsFrame>
  );
}
