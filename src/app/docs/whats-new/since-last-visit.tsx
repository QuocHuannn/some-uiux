"use client";

import { useEffect } from "react";
import { markSeen, useSeenBefore } from "@/components/site/seen-release";
import { addedText } from "./added-text";

const day = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/**
 * The page's lead: for a returning visitor, what came out since they last read this page; for anyone else, `children`.
 * Both sit in one grid cell, the first kept as an invisible sizer, so the swap after hydration moves nothing: the lines for
 * a returning visitor are written to be no longer than `children`.
 */
export function SinceLastVisit({ releases, children }: { /** Newest first, with how many pages and style kits each added. */ releases: { version: string; count: number; kits: number }[]; children: string }) {
  const seen = useSeenBefore();
  const newest = releases[0]?.version;
  useEffect(() => {
    if (newest) markSeen(newest);
  }, [newest]);

  const at = seen ? releases.findIndex((r) => r.version === seen.version) : -1;
  if (!seen || at < 0) return children;
  const since = releases.slice(0, at);
  const added = addedText({ kits: since.reduce((n, r) => n + r.kits, 0), pages: since.reduce((n, r) => n + r.count, 0) });
  return (
    <span className="grid">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {children}
      </span>
      <span className="col-start-1 row-start-1">
        {at === 0 ? (
          <>You are up to date: you read about {newest}, the newest release, on {day(seen.day)}.</>
        ) : (
          <>
            Since {day(seen.day)}:{" "}
            <span className="font-[620] text-(--site-ink)">
              {at === 1 ? "one release" : `${at} releases`}
              {added && `, ${added}`}
            </span>
            .
          </>
        )}
      </span>
    </span>
  );
}
