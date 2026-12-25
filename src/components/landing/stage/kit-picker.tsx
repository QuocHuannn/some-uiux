"use client";

import { useState } from "react";
import { NextLink } from "@/components/docs/next-link";
import { KitCopyButton } from "@/components/kits/kit-copy-button";
import { KitLabel } from "@/components/kits/kit-label";
import { KitPicture } from "@/components/kits/kit-picture";
import { kitItem, kitPath, kitPromptPath } from "@/lib/kit-paths";
import type { KitCardData } from "@/lib/kits";
import { cn } from "@/lib/some-uiux/utils";
import { BEZEL_INNER, BEZEL_OUTER, FOCUS, TEXT_LINK } from "../section";
import { useNear } from "./use-near";

export interface PickerKit extends KitCardData {
  /** The theme's own colours, for the two themes of the site. */
  colours: { light: string[]; dark: string[] };
  parts: { slug: string; title: string }[];
}

/** How many parts are named before "and N more". */
const NAMED = 5;

// The pictures move up while the section passes through the window: the page's own scroll shows more of the kit. The
// timeline is the stage's, since the frames clip. A picture that fits its frame stays where it is.
const CSS = `
@keyframes su-kit-pan{to{translate:0 max(-34%,calc(-100% + 100cqh))}}
.su-kit-frame{container-type:size;overflow:clip}
@supports (animation-timeline:view()){@media (prefers-reduced-motion:no-preference){
.su-kit-stage{view-timeline:--su-kit}
.su-kit-frame img{animation:su-kit-pan linear both;animation-timeline:--su-kit;animation-range:cover 46% cover 96%}
}}
@media (prefers-reduced-motion:no-preference){.su-kit-new{animation:su-kit-new 280ms var(--su-ease-out,ease-out)}}
@keyframes su-kit-new{from{opacity:0}}
`;

/** A theme's colours as dots, in the colours of the site's theme. */
function Dots({ kit, small }: { kit: PickerKit; small?: boolean }) {
  return (["light", "dark"] as const).map((mode) => (
    <span key={mode} aria-hidden="true" className={cn("flex-none", small ? "-space-x-1.5" : "gap-1.5", mode === "light" ? "flex dark:hidden" : "hidden dark:flex")}>
      {kit.colours[mode].slice(0, small ? 3 : undefined).map((c) => (
        <span key={c} className={cn("rounded-full shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_16%,transparent)]", small ? "size-4" : "size-5")} style={{ background: c }} />
      ))}
    </span>
  ));
}

/**
 * A style kit for each kind of site: say what you are building and see the finished page, what it is made of, and the
 * prompt that builds it. Radio buttons, so the arrow keys go through the kits.
 */
export function KitPicker({ kits }: { kits: PickerKit[] }) {
  const [id, setId] = useState(kits[0].id);
  const [before, setBefore] = useState<string | null>(null);
  const kit = kits.find((k) => k.id === id) ?? kits[0];
  // `loading="lazy"` alone fetches these half a megabyte from the top of the page.
  const [ref, near] = useNear("600px");
  // The last picture stays under the new one until that has loaded and covers it.
  const stack = near ? [...new Set([before, kit.id])].flatMap((x) => kits.find((k) => k.id === x) ?? []) : [];
  const pick = (next: string) => {
    if (next === id) return;
    setBefore(id);
    setId(next);
  };

  return (
    <div ref={ref} className="su-kit-stage grid gap-x-8 gap-y-5 lg:grid-cols-[264px_minmax(0,1fr)]">
      <style href="su-kit-picker" precedence="default">
        {CSS}
      </style>
      <fieldset className="min-w-0">
        <legend className="mb-2.5 text-[14px] font-medium lg:px-3">What are you building?</legend>
        <div className="flex gap-1.5 max-lg:-mx-4 max-lg:[scrollbar-width:none] max-lg:overflow-x-auto max-lg:px-4 max-lg:py-1 max-sm:scroll-px-4 sm:max-lg:-mx-6 sm:max-lg:px-6 lg:flex-col lg:gap-0.5">
          {kits.map((k) => (
            <label
              key={k.id}
              className={cn(
                "relative flex flex-none cursor-pointer items-center gap-3 rounded-full border px-3.5 py-2 transition-[background-color,border-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) lg:rounded-xl lg:border-transparent lg:px-3 lg:py-2.5",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-solid",
                k.id === id ? "border-foreground/25 bg-card shadow-[0_1px_2px_rgb(0_0_0/0.05)] lg:border-border" : "hover:bg-foreground/[0.04]",
              )}
            >
              <input type="radio" name="su-kit" value={k.id} checked={k.id === id} onChange={() => pick(k.id)} className="sr-only" />
              <Dots kit={k} small />
              <span className="min-w-0">
                <span className="block text-[14px] leading-5 font-medium whitespace-nowrap">{k.typeLabel}</span>
                <span className="block text-[12.5px] leading-4 text-muted-foreground max-lg:sr-only">{k.name}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="relative">
          <div className={cn(BEZEL_OUTER, "lg:mr-16")}>
            <div className={BEZEL_INNER}>
              <div className="flex h-11 items-center gap-2 border-b pr-1.5 pl-4">
                <span className="truncate text-[13px] font-medium">{kit.name}</span>
                <KitLabel label={kit.label} />
                <NextLink href={kitPath(kit.id)} className={cn("ml-auto inline-flex h-8 flex-none items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors duration-(--su-dur-fast) hover:bg-muted pointer-coarse:h-11", FOCUS)}>
                  <span>
                    Open<span className="max-sm:sr-only"> the kit</span>
                    <span className="sr-only">: {kit.name}</span>
                  </span>
                  <span aria-hidden="true">→</span>
                </NextLink>
              </div>
              <div className="su-kit-frame relative aspect-[4/5] bg-muted/40 sm:aspect-[16/10]">
                {stack.map((k) => (
                  <div key={k.id} className={cn("absolute inset-0", k.id === id && before && "su-kit-new")}>
                    <KitPicture id={k.id} screen={k.screen} alt={k.id === id ? `${k.name}: ${k.tagline}` : ""} />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div aria-hidden="true" className="absolute right-0 -bottom-6 hidden w-[190px] rounded-[30px] bg-foreground/85 p-[5px] shadow-[0_24px_48px_-20px_rgb(0_0_0/0.45)] lg:block dark:bg-muted dark:ring-1 dark:ring-foreground/15">
            <div className="su-kit-frame relative aspect-[390/800] rounded-[25px] bg-background">
              {stack.map((k) => (
                <div key={k.id} className={cn("absolute inset-0", k.id === id && before && "su-kit-new")}>
                  <KitPicture id={k.id} screen={k.screen} width={390} alt="" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-x-8 gap-y-4 sm:flex-row sm:items-end sm:justify-between lg:mr-60">
          <div className="flex min-w-0 flex-col gap-2.5 text-[14px] leading-6 sm:min-h-[92px]">
            <p aria-live="polite" className="text-pretty">
              {kit.tagline}
            </p>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-muted-foreground">
              <Dots kit={kit} />
              <span>{kit.fonts}</span>
            </p>
            <p className="text-[13px] leading-5 text-pretty text-muted-foreground">
              {kit.parts.slice(0, NAMED).map((p) => (
                <span key={p.slug}>
                  <NextLink href={`/docs/${p.slug}`} className={cn("rounded-sm underline-offset-[3px] hover:text-foreground hover:underline", FOCUS)}>
                    {p.title}
                  </NextLink>
                  ,{" "}
                </span>
              ))}
              <NextLink href={kitPath(kit.id)} className={cn(TEXT_LINK, "rounded-sm", FOCUS)}>
                {kit.parts.length - NAMED} more parts
              </NextLink>
            </p>
          </div>
          <KitCopyButton key={kit.id} item={kitItem(kit.id)} kind="kit_prompt" from={kitPromptPath(kit.id)} label="Copy prompt" of={kit.name} look="primary" className="self-start sm:self-end" />
        </div>
      </div>
    </div>
  );
}
