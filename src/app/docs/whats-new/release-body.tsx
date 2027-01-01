import { NextLink } from "@/components/docs/next-link";
import type { Thing } from "@/components/site/thing";
import { Wall } from "@/components/site/wall";
import type { KitCardData } from "@/lib/kits";
import { KitRow } from "./kit-row";
import { SiteWall, type SiteChange } from "./site-wall";

/** What a release added, as plain data: a row builds its tiles from it in the browser. */
export interface ReleaseData {
  intro?: string;
  kits: KitCardData[];
  /** What changed on the site itself. */
  site: SiteChange[];
  things: Thing[];
  /** Pages without a picture: slug and title. */
  pages: [slug: string, title: string][];
}

/** An opened release: its intro, its style kits, what changed on the site, and its things on a wall. */
export function ReleaseBody({ intro, kits, site, things, pages }: ReleaseData) {
  return (
    <div className="flex flex-col gap-6">
      {intro && <p className="max-w-[40.5rem] text-[1.0625rem] leading-[1.6] text-pretty">{intro}</p>}
      {kits.length > 0 && <KitRow kits={kits} />}
      {site.length > 0 && <SiteWall changes={site} />}
      {things.length > 0 && <Wall things={things} wide={5} />}
      {pages.length > 0 && (
        <p>
          Also new:{" "}
          {pages.map(([slug, title], i) => (
            <span key={slug}>
              {i > 0 && ", "}
              <NextLink href={`/docs/${slug}`} className="site-text-link">
                {title}
              </NextLink>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
