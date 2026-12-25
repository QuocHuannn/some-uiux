"use client";

import { useState, type ReactNode } from "react";
import { useCodeGate } from "@/components/auth/code-gate";
import { ChoiceGroup, FOCUS } from "@/components/docs/gallery-controls";
import type { KitMode } from "@/content/kits";
import { kitItem, kitPromptPath } from "@/lib/kit-paths";
import { cn } from "@/lib/utils";
import { KitCopyButton } from "./kit-copy-button";
import { KitPreview } from "./kit-preview";
import { useUrlQuery } from "./use-url-query";

export interface KitBenchProps {
  id: string;
  name: string;
  screens: { id: string; title: string }[];
  modes: KitMode[];
  /** The kit's own colours first; any other with the CSS that replaces them. */
  themes: { id: string; name: string; css: string }[];
  /** Items that come with the kit without being on its page. */
  extras: { slug: string; title: string; why: string }[];
  /** What a visitor can take; none for a draft, which is not published. */
  use?: { prompt: string; promptUrl: string; install: { newProject: string; existingTheme: string }; fonts: { name: string; license: string }[]; fontKb: number; /** Its photos stay on this site. */ demoPictures: boolean };
  /** The rest of the page, beside the card. */
  children: ReactNode;
}

const STEP = "text-[14px] font-semibold";
const NOTE = "text-[13px] leading-relaxed text-muted-foreground";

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
 * A kit's preview, what to copy, and the choices both follow. The choices are in the address (`mode`, `preset`, `off`),
 * so a shared link opens the same thing; unknown values are ignored.
 */
export function KitBench({ id, name, screens, modes, themes, extras, use, children }: KitBenchProps) {
  const { query, set, reader } = useUrlQuery();
  const { locked } = useCodeGate();
  const [target, setTarget] = useState<"newProject" | "existingTheme">("newProject");
  const mode = modes.find((m) => m === query.get("mode"));
  const theme = themes.slice(1).find((t) => t.id === query.get("preset"));
  const off = new Set(query.get("off")?.split(","));
  const left = extras.filter((x) => off.has(x.slug));
  const added = changes(theme, left);
  return (
    <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_372px]">
      {reader}
      {/* Before the preview in the document: a phone shows what to do first. */}
      <aside aria-labelledby="use-kit" className="lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto">
        <div className="flex flex-col gap-5 rounded-2xl border bg-card p-5">
          <h2 id="use-kit" className="text-[17px] font-semibold tracking-tight">
            Use this kit
          </h2>
          {use ? (
            <>
              <div className="flex flex-col gap-2.5">
                <h3 className={STEP}>Tell your agent</h3>
                <p className={NOTE}>
                  It installs the kit, asks for your content and compares the result with the checked pictures.
                  {added && " Your changes are in it."}
                </p>
                <KitCopyButton item={kitItem(id)} kind="kit_prompt" text={added ? `${use.prompt}\n${added}` : use.prompt} label="Copy prompt" look="primary" className="w-full" />
                <a href={kitPromptPath(id)} className={cn("rounded-sm text-[12.5px] leading-snug wrap-anywhere text-muted-foreground underline underline-offset-4 hover:text-foreground", FOCUS)}>
                  {use.promptUrl}
                </a>
              </div>
              <div className="flex flex-col gap-2.5 border-t pt-5">
                <h3 className={STEP}>Or install it yourself</h3>
                <ChoiceGroup
                  label="Install into"
                  choices={[
                    { value: "newProject", label: "New project" },
                    { value: "existingTheme", label: "Existing project" },
                  ]}
                  value={target}
                  fallback={target}
                  onChange={setTarget}
                  className="self-start"
                />
                <div className="flex items-start gap-2 rounded-xl border bg-background p-2 pl-3">
                  <code className="min-w-0 flex-1 py-1 font-mono text-[12.5px] leading-5 wrap-anywhere">{use.install[target]}</code>
                  <KitCopyButton item={kitItem(id)} kind="kit_command" text={use.install[target]} label="Copy" of="the install command" />
                </div>
                <p className={NOTE}>
                  {target === "newProject" ? "One command in Next.js or Vite with shadcn/ui set up. It adds the pages, items, colours and fonts, and replaces the project's theme." : "Adds the pages and items only. Your colours and fonts stay, so it will look different from the pictures."}
                </p>
                {use.demoPictures && <p className={NOTE}>The photos are samples and are not installed. Those places stay empty until you put your own in.</p>}
                {locked && <p className={NOTE}>Copying takes a free account. The prompt&rsquo;s address is open to everyone, and to your agent.</p>}
              </div>
              <div className="flex flex-col gap-1.5 border-t pt-5">
                <h3 className={STEP}>Fonts</h3>
                <ul className={NOTE}>
                  {use.fonts.map((f) => (
                    <li key={f.name}>
                      {f.name} <span className="text-[12px]">({f.license})</span>
                    </li>
                  ))}
                </ul>
                <p className={NOTE}>{use.fontKb} KB for the whole kit, with Vietnamese.</p>
              </div>
            </>
          ) : (
            <p className={NOTE}>This kit is a draft. It can be installed once it has passed its check.</p>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-12 lg:col-start-1 lg:row-start-1">
        <KitPreview id={id} name={name} screens={screens} modes={modes} mode={mode} onMode={(m) => set("mode", m)} preset={theme?.id} pictures={Boolean(use)} />
        {(themes.length > 1 || extras.length > 0) && (
          <section aria-labelledby="make-it-yours" className="flex flex-col gap-4">
            <div>
              <h2 id="make-it-yours" className="text-[20px] font-semibold tracking-tight">
                Make it yours
              </h2>
              <p className="text-[14px] leading-relaxed text-muted-foreground">Your choices go into the prompt and into the link you share.</p>
            </div>
            {themes.length > 1 && (
              <div className="flex flex-wrap items-center gap-3">
                <span aria-hidden="true" className="text-[14px] font-medium">
                  Colours, each checked
                </span>
                <ChoiceGroup look="chips" label="Colours, each checked" choices={themes.map((t) => ({ value: t.id, label: t.name }))} value={theme?.id ?? themes[0].id} fallback={theme?.id ?? themes[0].id} onChange={(t) => set("preset", t === themes[0].id ? undefined : t)} />
              </div>
            )}
            {extras.length > 0 && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[14px] font-medium">Also installed, for you to place</legend>
                {extras.map((x) => (
                  <label key={x.slug} className="flex cursor-pointer items-start gap-3 rounded-xl border bg-card px-4 py-3 text-[14px] leading-relaxed">
                    <input
                      type="checkbox"
                      checked={!off.has(x.slug)}
                      onChange={(e) => set("off", [...left.map((l) => l.slug).filter((s) => s !== x.slug), ...(e.target.checked ? [] : [x.slug])].join(","))}
                      className={cn("mt-1 size-4 flex-none accent-foreground", FOCUS)}
                    />
                    <span>
                      <span className="font-medium">{x.title}</span> <span className="text-muted-foreground">{x.why}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </section>
        )}
        {children}
      </div>
    </div>
  );
}
