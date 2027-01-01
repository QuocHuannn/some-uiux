import { Tile } from "@/components/site/tile";
import { everySection, libraryNav } from "./library/library-data";
import { NextLink } from "./next-link";

/** The Introduction's map of the kit: each part of the library with its count, four of its things and its categories. */
export function CatalogMap() {
  const shown = new Map(everySection().map((s) => [s.id, s.things.slice(0, 4)]));
  return (
    <div className="my-8 grid gap-12">
      {libraryNav().parts.map((p) => (
        <section key={p.id} aria-labelledby={`map-${p.id}`}>
          <h3 id={`map-${p.id}`} data-toc="false" className="site-h3">
            <NextLink href={p.href} className="rounded-[4px] underline-offset-[5px] hover:underline">
              {p.label}
            </NextLink>{" "}
            <span className="font-normal text-(--site-soft)">{p.count}</span>
          </h3>
          <p className="pt-1 pb-3 text-(--site-soft)">{p.line}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {shown.get(p.id)?.map((t) => (
              <Tile key={t.slug} thing={t} style={{ gridArea: "auto" }} />
            ))}
          </div>
          {p.id !== "templates" && (
            <ul aria-label={`${p.label} by category`} className="flex flex-wrap gap-x-5 pt-3">
              {p.categories.map((c) => (
                <li key={c.id}>
                  <NextLink href={c.href} className="inline-flex min-h-8 items-center gap-1.5 rounded-[4px] font-[540] underline-offset-4 hover:underline pointer-coarse:min-h-11">
                    {c.label}
                    <span className="font-normal text-(--site-soft)">{c.count}</span>
                  </NextLink>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p>
        <NextLink href="/docs/gallery" className="site-link">
          See all {libraryNav().all.count.toLocaleString("en")} in the library
        </NextLink>
      </p>
    </div>
  );
}
