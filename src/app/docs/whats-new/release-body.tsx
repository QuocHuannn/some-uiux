import { PageCard, type CardItem } from "@/components/docs/page-card";
import { KitCard } from "@/components/kits/kit-card";
import type { KitCardData } from "@/lib/kits";

/** A release's added pages, grouped by sidebar category, as plain data (so a client release can render it too). */
export interface ReleaseGroupData {
  id: string;
  label: string;
  section: string;
  items: CardItem[];
}

/** A release's intro, its style kits and its new pages as picture cards per category. Renders on the server and in the browser. */
export function ReleaseBody({ version, intro, kits = [], groups }: { version: string; intro?: string; kits?: KitCardData[]; groups: ReleaseGroupData[] }) {
  return (
    <div className="flex flex-col gap-8">
      {intro && <p className="max-w-[72ch] text-[14.5px] leading-relaxed text-muted-foreground">{intro}</p>}
      {kits.length > 0 && (
        <section aria-labelledby={`${version}-kits`} className="flex flex-col gap-3">
          <h3 id={`${version}-kits`} className="text-[15px] font-semibold tracking-tight">
            Style kits
            <span className="ml-2 text-[13px] font-normal text-muted-foreground tabular-nums">{kits.length}</span>
          </h3>
          <div className="@container">
            <ul className="grid gap-x-5 gap-y-8 @xl:grid-cols-2">
              {kits.map((k) => (
                <KitCard key={k.id} kit={k} heading="h3" />
              ))}
            </ul>
          </div>
        </section>
      )}
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`${version}-${g.id}`} className="flex flex-col gap-3">
          <h3 id={`${version}-${g.id}`} className="text-[15px] font-semibold tracking-tight">
            <span className="font-normal text-muted-foreground">{g.section} › </span>
            {g.label}
            <span className="ml-2 text-[13px] font-normal text-muted-foreground tabular-nums">{g.items.length}</span>
          </h3>
          <div className="@container">
            <ul className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
              {g.items.map((c) => (
                <PageCard key={c.slug} item={c} />
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
}
