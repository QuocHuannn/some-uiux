import { NextLink } from "@/components/docs/next-link";
import { FOCUS } from "@/components/landing/section";
import { CountVisit } from "@/components/site/visits";
import type { SiteType } from "@/content/kits";
import { cardOf, signedKits, SITE_TYPE_IDS, SITE_TYPES } from "@/lib/kits";
import { REPO_URL, SITE_URL } from "@/lib/site";
import { kindHref, TEMPLATES_HREF } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { KitCopyButton } from "./kit-copy-button";
import { KitWall } from "./kit-wall";
import { NeedThis } from "./need-this";

const ASK = `Build my site with a some-uiux style kit. Read ${SITE_URL}/kits.json, show me the two kits that fit best with a link to each, and wait for me to pick one. Then follow that kit's prompt.`;

/** /start and /kits: every kit; with `type`, the ones for one kind of site. */
export function StartPage({ type }: { type?: SiteType }) {
  const all = signedKits();
  const kits = all.filter((k) => !type || k.siteType === type).map(cardOf);
  const covered = SITE_TYPE_IDS.filter((t) => all.some((k) => k.siteType === t));
  const missing = SITE_TYPE_IDS.filter((t) => !covered.includes(t));
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-7 px-5 pt-10 pb-24 sm:pt-14 lg:gap-10 lg:px-10">
      <CountVisit type="start_view" />
      <header className="flex flex-col gap-2">
        <h1 className="text-[34px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-[42px]">{type ? SITE_TYPES[type].title : "Pick a look. Your agent builds the rest."}</h1>
        <p className="max-w-[62ch] text-[15.5px] leading-relaxed text-pretty text-muted-foreground">
          A style kit is a finished page: its items, colours and fonts were chosen together, then checked by eye in light and dark, on a desktop and a phone. Install one and change the words.
        </p>
        {type && (
          <p>
            <NextLink href="/start" className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-md text-[13.5px] font-medium underline-offset-4 hover:underline pointer-coarse:min-h-11", FOCUS)}>
              All style kits
              <span aria-hidden="true">→</span>
            </NextLink>
          </p>
        )}
      </header>

      {kits.length > 0 ? (
        <KitWall kits={kits} types={type ? undefined : covered.map((id) => ({ id, label: SITE_TYPES[id].label }))} />
      ) : (
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed px-6 py-10 sm:px-10">
          <div className="flex flex-col gap-1">
            <h2 className="text-[17px] font-semibold tracking-tight">No kit is published here yet</h2>
            <p className="max-w-[56ch] text-[14px] leading-relaxed text-muted-foreground">Each one has to pass its check first. Until then, the templates are whole sites you can copy today.</p>
          </div>
          <NextLink href={TEMPLATES_HREF} className={cn("inline-flex h-10 items-center rounded-full bg-foreground px-4.5 text-[14px] font-medium text-background pointer-coarse:h-11", FOCUS)}>
            See the templates
          </NextLink>
        </div>
      )}

      {kits.length > 0 && (
        <div className="grid gap-x-10 gap-y-12 border-t pt-10 lg:grid-cols-2">
          <section aria-labelledby="ask-agent" className="flex min-w-0 flex-col gap-3">
            <div>
              <h2 id="ask-agent" className="text-[20px] font-semibold tracking-tight">
                Not sure which one?
              </h2>
              <p className="text-[14px] leading-relaxed text-muted-foreground">Paste this into Claude Code, Cursor, Codex or any other agent.</p>
            </div>
            <div className="flex flex-col gap-3 rounded-[18px] border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
              <p className="text-[13.5px] leading-[22px] wrap-anywhere">{ASK}</p>
              <KitCopyButton item="kits" kind="kit_prompt" text={ASK} label="Copy prompt" look="primary" className="self-end" />
            </div>
          </section>
          {!type && missing.length > 0 && (
            <section aria-labelledby="no-kit-yet" className="flex min-w-0 flex-col gap-3">
              <div>
                <h2 id="no-kit-yet" className="text-[20px] font-semibold tracking-tight">
                  No kit for your site yet?
                </h2>
                <p className="text-[14px] leading-relaxed text-muted-foreground">
                  These have templates to start from. For another look,{" "}
                  <a href={`${REPO_URL}/issues/new?template=feature_request.yml&title=${encodeURIComponent("Style kit: ")}`} target="_blank" rel="noopener noreferrer" className={cn("rounded-sm font-medium text-foreground underline underline-offset-4 hover:no-underline", FOCUS)}>
                    ask for a kit
                    <span className="sr-only"> (opens GitHub in a new tab)</span>
                  </a>
                  .
                </p>
              </div>
              <ul className="divide-y rounded-xl border bg-card">
                {missing.map((t) => (
                  <li key={t} className="flex items-center gap-1 pr-3 first:rounded-t-xl last:rounded-b-xl hover:bg-muted/60">
                    <NextLink href={kindHref(SITE_TYPES[t].templates)} className={cn("flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 rounded-xl px-4 text-[14px]", FOCUS)}>
                      {SITE_TYPES[t].label}
                      <span className="text-[13px] text-muted-foreground">
                        Templates <span aria-hidden="true">→</span>
                      </span>
                    </NextLink>
                    <NeedThis id={`type-${t}`} what="kit" label={`a kit for ${SITE_TYPES[t].label}`} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
