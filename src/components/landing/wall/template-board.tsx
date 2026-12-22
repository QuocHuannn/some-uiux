"use client";

import { useRef, useState } from "react";
import { NextLink } from "@/components/docs/next-link";
import { TemplateCard } from "@/components/templates/template-card";
import { cn } from "@/lib/some-uiux/utils";
import type { TemplateBoardData } from "../data";
import { CONTAINER, FOCUS } from "../section";

/** Cards one filter shows; the rest are a link away. */
const SHOWN = 9;

/**
 * The templates as a board of large pictures, three across, and one swipeable row on a phone. The filters are the kinds
 * of site from /templates; the first view mixes them. Each card links to its page and opens the real thing with Live.
 */
export function TemplateBoard({ board, total }: { board: TemplateBoardData; total: number }) {
  const [kindId, setKindId] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const kind = board.kinds.find((k) => k.id === kindId);
  const items = (kind?.items ?? board.featured).slice(0, SHOWN);
  const choose = (id: string | null) => {
    setKindId(id);
    list.current?.scrollTo({ left: 0 });
  };
  return (
    <>
      <div className={CONTAINER}>
        <ul aria-label="Kind of site" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:gap-1 lg:px-0">
          {[{ id: null, label: "All kinds" }, ...board.kinds].map((k) => (
            <li key={k.label} className="flex-none">
              <button
                type="button"
                aria-pressed={k.id === kindId}
                onClick={() => choose(k.id)}
                className={cn(
                  "h-8 cursor-pointer rounded-full border px-3 text-[13px] whitespace-nowrap lg:px-2.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11",
                  k.id === kindId ? "border-transparent bg-foreground font-medium text-background" : "bg-card/70 text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                  FOCUS,
                )}
              >
                {k.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <ul
        ref={list}
        aria-label={kind ? `${kind.label} templates` : "Templates of every kind"}
        className="mx-auto mt-6 flex w-full max-w-6xl snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mt-8 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-9 sm:overflow-visible sm:px-6 lg:grid-cols-3"
      >
        {items.map((it, i) => (
          <TemplateCard
            key={it.slug}
            item={it}
            // Two columns show an even number, so no card is left alone on a tablet.
            className={cn("w-[84%] flex-none snap-start sm:w-auto", kindId !== null && "animate-in duration-(--su-dur-slow) fade-in motion-reduce:animate-none", i === SHOWN - 1 && "sm:max-lg:hidden")}
          />
        ))}
      </ul>
      <p className={cn(CONTAINER, "mt-6 text-center sm:mt-10")}>
        <NextLink
          href={kind?.href ?? board.href}
          className={cn("inline-flex h-11 items-center gap-2 rounded-full border bg-card px-5 text-[14.5px] font-medium transition-colors duration-(--su-dur-fast) hover:border-foreground/25 hover:bg-muted/50", FOCUS)}
        >
          {kind ? `See all in ${kind.label}` : `See all ${total} templates`}
          <span aria-hidden="true" className="text-muted-foreground">
            →
          </span>
        </NextLink>
      </p>
    </>
  );
}
