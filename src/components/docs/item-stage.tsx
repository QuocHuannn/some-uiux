"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState, ViewTransition, type CSSProperties, type ReactNode } from "react";
import { StageExample } from "@/components/site/stage-example";
import { Choices } from "@/components/site/take-head";
import type { Thing } from "@/components/site/thing";
import { transitionName } from "@/components/site/thing-link";
import { ThingPic } from "@/components/site/thing-pic";
import type { ExampleBox } from "@/lib/example-boxes";
import { Demo, DemoTools, useDemoView } from "./demo";

export interface ItemStageProps {
  thing: Thing;
  /** What it is, in the server's HTML: breadcrumb, name, sentence. */
  head: ReactNode;
  /** How to take it. It follows the example that is shown (StageExample). */
  take: ReactNode;
  /** The row of the page's sections. */
  sections: ReactNode;
  /** The Copy page menu, for the tools. */
  copy: ReactNode;
  /** The code of the first example. The others have theirs further down. */
  code: ReactNode;
  /** The examples, the first is shown at the start. `box` is left out for a whole page (a template). */
  examples: { n: number; title: string; box?: ExampleBox }[];
  /** The still picture's place in a 720px frame, and that frame's height there and on a phone (stageBox of src/lib/grounds.ts). */
  still: { height: number; phoneHeight: number; picture: [x: number, y: number, width: number, height: number, drawn: number]; /** It shows what the demo opens, and the demo starts closed: only its room is kept. */ opened: boolean };
  prev?: string;
  next?: string;
}

/**
 * The first screen of an item: what it is and how to take it, the sections of its page, then its examples and tools over the
 * demo. The demo's picture is in the server's HTML; the demo starts once the page is idle and takes its place.
 */
export function ItemStage({ thing, head, take, sections, copy, code, examples, still, prev, next }: ItemStageProps) {
  const router = useRouter();
  const demo = useDemoView();
  const [first] = examples;
  const [n, setN] = useState(first.n);
  const [started, setStarted] = useState(false);
  const [live, setLive] = useState(false);
  const shown = examples.find((x) => x.n === n) ?? first;

  // Once the page is idle: the demo is a page of its own and must not compete with this one.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setStarted(true), { timeout: 1200 });
    return () => cancel(id);
  }, []);

  const go = useEffectEvent((slug?: string) => slug && router.push(`/docs/${slug}`));
  // ← and → walk from thing to thing while nothing else has the focus.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented || (document.activeElement !== document.body && document.activeElement?.id !== "main")) return;
      if (e.key === "ArrowLeft") go(prev);
      if (e.key === "ArrowRight") go(next);
    };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [prev, next]);

  const [x, y, width, , drawn] = still.picture;
  return (
    <>
      <div className="ip-head">
        {head}
        <StageExample value={n}>{take}</StageExample>
      </div>
      {sections}
      <section id="demo" aria-label="Live demo" className="ip-stage">
        <div className="ip-bar">
          {examples.length > 1 ? (
            <Choices
              label="Examples"
              items={examples.map((e) => ({ id: e.n, title: e.title }))}
              value={n}
              onChange={(to) => {
                setN(to);
                setLive(false);
                demo.reset();
              }}
            />
          ) : (
            <p>Live demo</p>
          )}
          <DemoTools title={shown.title} href={`/preview/${thing.slug}/${n}`} site={!shown.box} demo={demo}>
            {copy}
          </DemoTools>
        </div>
        <div className="ip-first" data-live={live ? "" : undefined} style={{ "--px": x, "--py": y, "--pw": width, "--pd": drawn, "--ph": still.height, "--php": still.phoneHeight } as CSSProperties}>
          <Demo
            slug={thing.slug}
            n={n}
            title={shown.title}
            box={shown.box}
            view={demo.view}
            wait={!started}
            onReady={() => setLive(true)}
            onAwake={() => demo.change({ awake: true })}
            poster={
              <ViewTransition name={transitionName(thing.slug)} share="site-thing" default="none">
                <span className="ip-poster site-pic" style={n === first.n && demo.view.run === 0 && !still.opened ? undefined : { visibility: "hidden" }}>
                  <ThingPic thing={thing} sizes={shown.box ? "720px" : "100vw"} first />
                </span>
              </ViewTransition>
            }
          />
        </div>
      </section>
      {/* Apart from the demo: on a phone it stands after the card, whose command is free. */}
      <div className="ip-stage-code">
        {n === first.n ? (
          code
        ) : (
          <a href={`#example-${n}`} className="site-link">
            The code of {shown.title} is further down
          </a>
        )}
      </div>
    </>
  );
}
