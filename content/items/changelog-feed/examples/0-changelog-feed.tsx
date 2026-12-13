"use client";

import { ChangelogFeed } from "@/components/ui/some-uiux/blocks/content/changelog-feed";
import { ENTRIES } from "../data";

export const title = "Changelog Feed";
export const flush = true;

const FIRST_POINTS = ["A new plan view checks steps off as they finish.", "Replaced steps are struck through, so the history stays readable.", "Approvals now show which step is waiting."];
const FEED = ENTRIES.map((e, i) =>
  i === 0
    ? {
        ...e,
        blocks: undefined,
        body: (
          <ul className="list-disc space-y-1 pl-5 marker:text-muted-foreground">
            {FIRST_POINTS.map((t) => (
              <li key={t} className="pl-1">
                {t}
              </li>
            ))}
          </ul>
        ),
      }
    : e,
);

export default function ChangelogFeedExample() {
  return (
    <div className="px-8 pt-10 pb-8">
      <ChangelogFeed entries={FEED} description="New features, improvements and fixes in Relaybox." rssHref="#rss" />
    </div>
  );
}
