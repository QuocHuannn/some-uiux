"use client";

import { HelpCenter } from "../../blocks/content/help-center";
import { ARTICLES, CATEGORIES, NAME } from "./plain-docs-content";
import { PlainDocsFrame } from "./plain-docs-frame";

/** The help pages: a search, four doors, and what people ask most. The words are in plain-docs-content.ts. */
export function PlainDocsHelp() {
  return (
    <PlainDocsFrame active="/help">
      <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:py-14">
        <h1 className="sr-only">{NAME} help</h1>
        <HelpCenter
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
