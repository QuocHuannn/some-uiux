import { NextLink } from "@/components/docs/next-link";
import { CountVisit } from "@/components/site/visits";
import type { SiteType } from "@/content/kits";
import { signedKits, SITE_TYPE_IDS, SITE_TYPES } from "@/lib/kits";
import { REPO_URL, SITE_URL } from "@/lib/site";
import { kindHref, TEMPLATES_HREF } from "@/lib/templates";
import { KitCopyButton } from "./kit-copy-button";
import { kitView } from "./kit-data";
import { KitWall } from "./kit-wall";
import { NeedThis } from "./need-this";
import "./kits.css";

const ASK = `Build my site with a some-uiux style kit. Read ${SITE_URL}/kits.json, show me the two kits that fit best with a link to each, and wait for me to pick one. Then follow that kit's prompt.`;

/** /start and /kits: every kit; with `type`, the ones for one kind of site, then the others. */
export function StartPage({ type }: { type?: SiteType }) {
  const all = signedKits();
  const kits = all.filter((k) => !type || k.siteType === type).map(kitView);
  const others = type && all.filter((k) => k.siteType !== type).map(kitView);
  const covered = SITE_TYPE_IDS.filter((t) => all.some((k) => k.siteType === t));
  const missing = SITE_TYPE_IDS.filter((t) => !covered.includes(t));
  const head = (
    <>
      <h1>{type ? SITE_TYPES[type].title : "Style kits"}</h1>
      <p className="site-lead">
        A look for a whole product. A kit adds its pages and sets your project’s colours and fonts, so what you add later matches. For one site only, take a{" "}
        <NextLink href={TEMPLATES_HREF} className="shelf-link">
          template
        </NextLink>
        .
      </p>
    </>
  );
  return (
    <div className="shelf-page">
      <CountVisit type="start_view" />
      {kits.length > 0 ? (
        <KitWall kits={kits} types={type ? undefined : covered.map((id) => ({ id, label: SITE_TYPES[id].label }))} others={others}>
          {head}
        </KitWall>
      ) : (
        <div className="flex max-w-[640px] flex-col items-start gap-4">
          <header className="shelf-head">{head}</header>
          <h2 className="site-h2">No kit is published here yet</h2>
          <p className="site-lead">Each one has to pass its check first. Until then, the templates are whole sites you can copy today.</p>
          <NextLink href={TEMPLATES_HREF} className="site-btn" data-fill="">
            See the templates
          </NextLink>
        </div>
      )}

      {kits.length > 0 && (
        <section aria-labelledby="ask-agent" className="kit-ask">
          <div>
            <h2 id="ask-agent" className="site-h2">
              Not sure which one?
            </h2>
            <p className="site-lead pt-2">Let your agent choose. This works in Claude Code, Cursor, Codex and any other that can read a web page.</p>
          </div>
          <div className="kit-ask-card">
            <p>{ASK}</p>
            <KitCopyButton item="kits" kind="kit_prompt" text={ASK} label="Copy prompt" look="primary" />
          </div>
        </section>
      )}

      {kits.length > 0 && !type && missing.length > 0 && (
        <section aria-labelledby="no-kit-yet" className="kit-ask">
          <div>
            <h2 id="no-kit-yet" className="site-h2">
              No kit for your site yet?
            </h2>
            <p className="site-lead pt-2">
              These have templates to start from. For another look,{" "}
              <a href={`${REPO_URL}/issues/new?template=feature_request.yml&title=${encodeURIComponent("Style kit: ")}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                ask for a kit
                <span className="sr-only"> (opens GitHub in a new tab)</span>
              </a>
              .
            </p>
          </div>
          <ul className="kit-lines">
            {missing.map((t) => (
              <li key={t}>
                <NextLink href={kindHref(SITE_TYPES[t].templates)}>{SITE_TYPES[t].label} templates</NextLink>
                <NeedThis id={`type-${t}`} what="kit" label={`a kit for ${SITE_TYPES[t].label}`} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
