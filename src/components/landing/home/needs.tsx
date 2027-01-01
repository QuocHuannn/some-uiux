import { NextLink } from "@/components/docs/next-link";
import { groundVars } from "@/components/site/thing";
import { ThingPic } from "@/components/site/thing-pic";
import type { MoreRow, Need } from "../data";
import { MoreGroup } from "./more-group";

/**
 * The library by what somebody needs: a category with one picture out of it, and under its name the parts most people
 * come for, each a link of its own. Every card is the same, so the eye runs down the names.
 */
export function Needs({ needs }: { needs: Need[] }) {
  return (
    <ul className="home-needs">
      {needs.map((n) => (
        <li key={n.href}>
          <NextLink href={n.href} className="home-need">
            <span className="site-pic site-g" style={groundVars(n.face.ground)}>
              <ThingPic thing={n.face} sizes="(min-width: 1020px) 24vw, (min-width: 720px) 48vw, 120px" />
            </span>
            <b>
              {n.label} <i>{n.count}</i>
            </b>
          </NextLink>
          <p>
            {n.links.map((l) => (
              <NextLink key={l.slug} href={`/docs/${l.slug}`}>
                {l.title}
              </NextLink>
            ))}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Everything else the library has, by name and with its count. */
export function More({ rows }: { rows: MoreRow[] }) {
  return (
    <div className="home-more">
      {rows.map((r) => (
        <MoreGroup key={r.id} id={r.id} anchor={r.id === "templates" ? "templates" : undefined} label={r.label} note={r.note}>
          {r.entries.map((c) => (
            <li key={c.href}>
              <NextLink href={c.href}>
                {c.label} <i>{c.count}</i>
              </NextLink>
            </li>
          ))}
        </MoreGroup>
      ))}
    </div>
  );
}
