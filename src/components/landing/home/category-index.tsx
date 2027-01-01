import type { CSSProperties } from "react";
import { NextLink } from "@/components/docs/next-link";
import { groundVars } from "@/components/site/thing";
import { thumbUrl } from "@/lib/thumbs";
import type { IndexEntry, IndexPart } from "../data";

/** The pictures an entry shows while it is pointed at: CSS fetches one only then. */
function pictures(face: NonNullable<IndexEntry["face"]>): CSSProperties {
  const url = (t: "l" | "d") => `url("${thumbUrl(`${face.slug}/${face.n}-${t === "l" ? "light" : "dark"}${face.ground[t][2] === "c" ? "-cut" : ""}-sm.webp`)}")`;
  return { ...groundVars(face.ground), "--home-pl": url("l"), "--home-pd": url("d") } as CSSProperties;
}

/**
 * Every category by name, with how many things it has. Pointed at or focused, a name takes the ground of its strongest
 * thing and shows it. Plain links in columns, so it reads from top to bottom and works without script.
 */
export function CategoryIndex({ parts }: { parts: IndexPart[] }) {
  return (
    <div className="home-index">
      {parts.map((p) => (
        <section key={p.href} id={p.label === "Templates" ? "templates" : undefined} aria-label={p.label}>
          <h3>
            <NextLink href={p.href}>
              {p.label} <i>{p.count}</i>
            </NextLink>
          </h3>
          <ul style={Object.fromEntries([2, 3, 4].map((cols) => [`--home-r${cols}`, Math.ceil(p.entries.length / cols)])) as CSSProperties}>
            {p.entries.map((c) => (
              <li key={c.href}>
                <NextLink href={c.href} className="site-g site-plain" style={c.face && pictures(c.face)}>
                  <span>
                    {c.label}
                    {"\u00a0"}
                    <i>{c.count}</i>
                  </span>
                </NextLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
