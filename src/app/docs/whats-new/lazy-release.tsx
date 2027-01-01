"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/site/icons";
import { KitPicture } from "@/components/kits/kit-picture";
import { groundVars, type Thing } from "@/components/site/thing";
import { ThingPic } from "@/components/site/thing-pic";
import { ReleaseBody, type ReleaseData } from "./release-body";

/**
 * A release as a row: version, title, date, and a few of its things. Its tiles are only built once it is first opened (then
 * kept, so closing and reopening is instant): the page's HTML carries the rows, not hundreds of folded tiles. Opening the
 * page at `#<id>`, or a jump from the release list (which sets `open` on the element), unfolds it. `start`: open at first.
 */
export function LazyRelease({ id, version, title, note, strip, data, start = false }: { id: string; version: string; title: string; note: ReactNode; strip: Thing[]; data: ReleaseData; start?: boolean }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [seen, setSeen] = useState(start);

  useEffect(() => {
    const fromHash = () => {
      if (location.hash === `#${id}` && ref.current) ref.current.open = true;
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [id]);

  return (
    <details ref={ref} id={id} open={start || undefined} onToggle={(e) => e.currentTarget.open && setSeen(true)} className="site-rel">
      <summary>
        <b>{version}</b>
        <span>
          <span>{title}</span>
          <small>{note}</small>
        </span>
        <span aria-hidden="true">
          {data.kits.slice(0, 4).map((k) => (
            <span key={k.id}>
              <KitPicture id={k.id} screen={k.screen} width={390} alt="" className="h-full object-cover object-top" />
            </span>
          ))}
          {!data.kits.length &&
            strip.map((t) => (
              <span key={t.slug} className="site-g site-pic" style={{ ...groundVars(t.ground), background: "var(--site-ground)" }}>
                <ThingPic thing={t} sizes="80px" />
              </span>
            ))}
        </span>
        <Icon name="down" />
      </summary>
      <div>{seen ? <ReleaseBody {...data} /> : <div className="h-24" aria-hidden="true" />}</div>
    </details>
  );
}
