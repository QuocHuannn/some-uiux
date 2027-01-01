"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { NextLink } from "@/components/docs/next-link";
import { HeadGround } from "@/components/site/head-ground";
import { Icon } from "@/components/site/icons";
import { groundVars } from "@/components/site/thing";
import type { HomeSite } from "../data";
import { centreInRow } from "../row-scroll";
import { PHONE, stillOf } from "./still";
import { useDemo } from "./use-demo";

const PANEL = "home-demo";

/**
 * The first screen: what the kit is (`children`: words that never change) and, under it, a real site out of it in a browser
 * frame, so that its menu and its headline are not taken for ours. The tabs over it choose the kind of site; the ground takes
 * the colour of the site that is shown. Nothing changes by itself.
 */
export function Hero({ sites, templates, children }: { sites: HomeSite[]; templates: number; children: ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const waker = useRef<HTMLButtonElement>(null);
  const d = useDemo(sites, frame, waker);
  const site = sites[d.at];

  return (
    <section className="home-hero site-g" style={groundVars(site.ground)}>
      <HeadGround ground={site.ground} over=".home-hero" />
      <div className="home-say">{children}</div>

      <div className="home-choose">
        <p id="home-kinds">What are you building?</p>
        <Kinds sites={sites} want={d.want} pick={d.pick} />
        <NextLink href="/templates" className="site-link">
          All {templates} templates
        </NextLink>
      </div>

      <div id={PANEL} role="tabpanel" aria-labelledby={`${PANEL}-${site.slug}`} className="home-browser" data-on={d.woken ? "" : undefined}>
        <div className="home-bar">
          <span aria-hidden="true" className="home-dots">
            <i />
            <i />
            <i />
          </span>
          <p>
            <b>{site.title}</b> <span>Live demo</span>
          </p>
          <button ref={waker} type="button" className="site-btn" aria-pressed={d.woken} onClick={() => (d.woken ? d.sleep() : d.wake())}>
            {d.woken ? "Stop using it" : "Use the demo"}
          </button>
          <NextLink href={`/docs/${site.slug}`} className="site-btn">
            Get this site
            <Icon name="right" />
          </NextLink>
        </div>
        <div className="home-window" data-live={d.ready ? "" : undefined} data-used={d.used ? "" : undefined}>
          {d.framed && <iframe key={d.key} ref={frame} src={`/preview/${site.slug}/${site.n}?theme=${d.theme}`} title={`${site.title}, live demo`} inert={!d.woken} onLoad={d.onLoad} />}
          {[d.prev, d.at].map(
            (i) =>
              i !== null && (
                <span key={sites[i].slug} className="home-poster site-pic" data-in={i === d.at && d.prev !== null ? "" : undefined} data-out={i !== d.at ? "" : undefined}>
                  <Still site={sites[i]} first={i === 0} />
                </span>
              ),
          )}
          {/* A press on the demo starts it too; for the keyboard the button above does. */}
          {!d.woken && <div aria-hidden="true" className="home-cover" onClick={(e) => d.wake([e.clientX, e.clientY])} />}
        </div>
      </div>
      {/* A phone has no room for this beside the tabs. */}
      <div className="home-after">
        <NextLink href="/templates" className="site-btn">
          All {templates} templates
        </NextLink>
      </div>
    </section>
  );
}

/** A site's first screen in the window's two layouts; site.css hides the other theme's, which is then never fetched. */
function Still({ site, first }: { site: HomeSite; first: boolean }) {
  return (["light", "dark"] as const).map((t) => {
    const still = stillOf(site, t);
    return (
      <picture key={t} data-t={t[0]}>
        <source media={PHONE} srcSet={still.phone} width={720} height={960} />
        {/* A static export has no image optimiser; these are pre-sized files. */}
        <img src={still.wide} alt="" width={1728} height={1080} loading="lazy" fetchPriority={first ? "high" : undefined} decoding="async" />
      </picture>
    );
  });
}

/** The kinds of site as tabs: one tab stop and the arrow keys. A row to swipe where it does not fit. */
function Kinds({ sites, want, pick }: { sites: HomeSite[]; want: number; pick: (i: number) => void }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => centreInRow(row.current, row.current?.children[want]), [want]);
  const onKey = (e: KeyboardEvent) => {
    const n = sites.length;
    const to = { ArrowRight: want + 1, ArrowLeft: want - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = (to + n) % n;
    pick(i);
    (row.current?.children[i] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
  return (
    <div ref={row} role="tablist" aria-labelledby="home-kinds" className="home-kinds" onKeyDown={onKey}>
      {sites.map((s, i) => (
        <button key={s.slug} type="button" role="tab" id={`${PANEL}-${s.slug}`} aria-selected={i === want} aria-controls={PANEL} tabIndex={i === want ? 0 : -1} onClick={() => pick(i)}>
          {s.kind}
        </button>
      ))}
    </div>
  );
}
