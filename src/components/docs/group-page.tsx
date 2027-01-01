import type { VisibleGroup } from "@/lib/docs";
import { NextLink } from "./next-link";

/** The pages of Docs, or of one of its groups, as a list: each with what it is about. */
export function GroupPage({ group }: { group: VisibleGroup }) {
  const parts = group.childGroups.length ? group.childGroups : [group];
  return (
    <div className="max-w-[46rem] px-(--site-gutter) pt-3">
      <h1 className="site-h2">{group.title}</h1>
      <p className="site-lead pt-3">{group.description}</p>
      {parts.map((g) => (
        <div key={g.slug} className="pt-10">
          <h2 id={g.slug} className={g === group ? "sr-only" : "site-h3 scroll-mt-20 pb-2"}>
            {g === group ? "Pages" : <NextLink href={`/docs/group/${g.slug}`}>{g.title}</NextLink>}
          </h2>
          <ul>
            {g.pages.map((p) => (
              <li key={p.slug} className="border-t border-(--site-line)">
                <NextLink href={`/docs/${p.slug}`} className="group/page block py-4">
                  <b className="block text-[1.0625rem] font-[620] underline-offset-4 group-hover/page:underline">{p.title}</b>
                  <span className="text-(--site-soft)">{p.description}</span>
                </NextLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
