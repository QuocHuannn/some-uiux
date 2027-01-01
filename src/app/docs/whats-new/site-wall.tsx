import type { CSSProperties } from "react";
import { NextLink } from "@/components/docs/next-link";
import { groundVars, type Thing } from "@/components/site/thing";
import { ThingPic } from "@/components/site/thing-pic";
import { cn } from "@/lib/utils";

/** Something that changed on the site itself ("### The site" in CHANGELOG.md), as plain data. */
export interface SiteChange {
  title: string;
  text: string;
  href: string;
  /** The things in its picture: one fills it, more make a small wall. */
  things: Thing[];
}

/** One thing in full, or a small wall of up to six, each on its own ground. */
export function ChangePicture({ things, sizes, first }: { things: Thing[]; sizes: string; first?: boolean }) {
  const list = things.slice(0, things.length >= 6 ? 6 : things.length >= 4 ? 4 : things.length);
  return (
    <span className="site-change-pic" style={{ "--n": list.length === 6 ? 3 : Math.min(2, list.length) } as CSSProperties}>
      {list.map((t) => (
        <span key={t.slug} className="site-pic site-g" style={groundVars(t.ground)}>
          <ThingPic thing={t} sizes={sizes} first={first} />
        </span>
      ))}
    </span>
  );
}

/** What changed on the site: each change a tile that leads to it. Works on the server and in the browser. */
export function SiteWall({ changes, className }: { changes: SiteChange[]; className?: string }) {
  return (
    <ul className={cn("site-changes", className)} style={{ "--cols": Math.min(3, changes.length) } as CSSProperties}>
      {changes.map((c) => (
        <li key={c.title} className="site-g" style={groundVars(c.things[0].ground)}>
          <NextLink href={c.href}>
            <ChangePicture things={c.things} sizes="(min-width: 720px) 32vw, 96vw" />
            <b>{c.title}</b>
            <span>{c.text}</span>
          </NextLink>
        </li>
      ))}
    </ul>
  );
}
