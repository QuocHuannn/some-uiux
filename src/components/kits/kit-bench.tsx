"use client";

import { type ReactNode } from "react";
import { Choices, type TakeHeadProps } from "@/components/site/take-head";
import { groundVars, type Ground } from "@/components/site/thing";
import type { KitMode } from "@/content/kits";
import type { KitColours } from "./kit-data";
import { KitSpecimen, type KitType } from "./kit-specimen";
import { KitTake, type KitUse } from "./kit-take";
import { KitWindow } from "./kit-window";
import { useUrlQuery } from "./use-url-query";

export interface KitBenchProps {
  id: string;
  name: string;
  tagline: string;
  ground: Ground;
  screens: { id: string; title: string }[];
  modes: KitMode[];
  /** The theme it was made for. */
  best: KitMode;
  /** The kit's own colours first; any other with the CSS that replaces them. */
  themes: { id: string; name: string; css: string; colours: Record<KitMode, KitColours>; radius: number }[];
  /** Items that come with the kit without being on its page. */
  extras: { slug: string; title: string; why: string }[];
  /** What a visitor can take; none for a draft, which is not published. */
  use?: KitUse;
  type: KitType;
  /** Where it is and what it is: the top of the stage. */
  head: Pick<TakeHeadProps, "crumbs" | "prev" | "next" | "place" | "name" | "what">;
  /** What is in it, item by item. */
  pieces: ReactNode;
  /** The rest of the page. */
  children: ReactNode;
}

/** The visitor's choices as a last part of the prompt. */
function changes(theme: KitBenchProps["themes"][number] | undefined, left: KitBenchProps["extras"]): string {
  if (!theme && !left.length) return "";
  return [
    "## My changes to the kit",
    "",
    ...(theme ? [`- Use the ${theme.name} colours, the kit's second checked theme. After the install, replace the variables in the global CSS file with these and leave the rest of the file alone:`, "", "```css", theme.css.trimEnd(), "```", ""] : []),
    ...left.map((x) => `- Leave out ${x.title} (\`${x.slug}\`). It is not on the page: delete its files from components/ui/some-uiux after the install, unless something else imports them.`),
    "",
  ].join("\n");
}

/**
 * A kit on its stage: what to copy, the site running, and the choices both follow. The choices are in the address (`mode`,
 * `preset`, `off`), so a shared link opens the same thing; unknown values are ignored.
 */
export function KitBench({ id, name, tagline, ground, screens, modes, best, themes, extras, use, type, head, pieces, children }: KitBenchProps) {
  const { query, set, reader } = useUrlQuery();
  const mode = modes.find((m) => m === query.get("mode"));
  const theme = themes.slice(1).find((t) => t.id === query.get("preset"));
  const off = new Set(query.get("off")?.split(","));
  const left = extras.filter((x) => off.has(x.slug));
  const added = changes(theme, left);
  const colours = themes.length > 1 && (
    <Choices label="Colours, each checked" items={themes.map((t) => ({ id: t.id, title: t.name }))} value={theme?.id ?? themes[0].id} onChange={(t) => set("preset", t === themes[0].id ? undefined : t)} />
  );
  return (
    <>
      {reader}
      <section aria-label={name} className="site-stage site-g" style={groundVars(ground)}>
        <div className="kit-stage">
          <KitWindow
            id={id}
            name={name}
            head={{ ...head, title: name, take: use ? <KitTake id={id} name={name} use={use} added={added} /> : <p className="site-what">This kit is a draft. It can be installed once it has passed its check.</p> }}
            screens={screens}
            modes={modes}
            mode={mode}
            best={best}
            onMode={(m) => set("mode", m)}
            preset={theme?.id}
            colours={colours}
            pages={{ light: (theme ?? themes[0]).colours.light.background, dark: (theme ?? themes[0]).colours.dark.background }}
            pictures={Boolean(use)}
          />
        </div>
      </section>
      <div className="kit-page kit-rest">
        <KitSpecimen name={name} tagline={tagline} theme={theme ?? themes[0]} type={type} choice={colours} />
        {pieces}
        {extras.length > 0 && (
          <fieldset className="kit-part">
            <legend className="site-h2">Also installed, for you to place</legend>
            <p className="site-lead">These fit the kit and are not on its pages. Untick what you do not want: the prompt and the link you share follow.</p>
            <div className="kit-extras">
              {extras.map((x) => (
                <label key={x.slug}>
                  <input type="checkbox" checked={!off.has(x.slug)} onChange={(e) => set("off", [...left.map((l) => l.slug).filter((s) => s !== x.slug), ...(e.target.checked ? [] : [x.slug])].join(","))} />
                  <span>
                    <b>{x.title}</b>
                    <span>{x.why}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {children}
      </div>
    </>
  );
}
