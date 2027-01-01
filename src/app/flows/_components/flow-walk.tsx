"use client";

import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Demo, DemoTools, useDemoView } from "@/components/docs/demo";
import { centreInRow } from "@/components/landing/row-scroll";
import { Icon } from "@/components/site/icons";
import { TakeHead, type TakeHeadProps } from "@/components/site/take-head";
import { groundVars } from "@/components/site/thing";
import type { ExampleBox } from "@/lib/example-boxes";
import type { FlowEntry } from "../_lib/data";
import { FLOW_STATE_LABEL } from "../_lib/spec";
import { ScreenPic } from "./screen-pic";
import "@/components/docs/item.css";
import "../flows.css";

/**
 * A flow to walk through: the steps with Back and Next beside them, and the chosen one running at its real size. The arrow
 * keys walk too, and `?step=<n>` opens a step. Under it every screen stands with what it reads and calls.
 */
export function FlowWalk({ flow, boxes, head, children }: { flow: FlowEntry; /** By step. */ boxes: Record<number, ExampleBox>; head: Pick<TakeHeadProps, "crumbs" | "prev" | "next" | "place" | "name" | "take">; /** The rest of the page. */ children: ReactNode }) {
  const { item, steps, ground, title } = flow;
  const [n, setN] = useState(0);
  const demo = useDemoView();
  const bar = useRef<HTMLOListElement>(null);
  const stage = useRef<HTMLElement>(null);

  // ?step=<n> opens that step. Read after mount: the page is static, so its HTML is the first step's.
  useEffect(() => {
    const asked = Number(new URLSearchParams(window.location.search).get("step"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable once mounted
    if (Number.isInteger(asked) && asked > 0 && asked < steps.length) setN(asked);
  }, [steps.length]);
  // On a phone the steps scroll sideways: bring the chosen one in, with the ones beside it.
  useEffect(() => centreInRow(bar.current, bar.current?.querySelector("[aria-current]")), [n]);

  const pick = (to: number) => {
    if (to < 0 || to >= steps.length || to === n) return;
    setN(to);
    demo.reset();
    // `null`: with the old state in it the router would not learn the address, and put the old one back at its next update.
    window.history.replaceState(null, "", `${window.location.pathname}?step=${to}`);
  };
  const onArrow = useEffectEvent((e: globalThis.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented || (document.activeElement !== document.body && document.activeElement?.id !== "main")) return;
    if (e.key === "ArrowLeft") pick(n - 1);
    if (e.key === "ArrowRight") pick(n + 1);
  });
  useEffect(() => {
    const on = (e: globalThis.KeyboardEvent) => onArrow(e);
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, []);
  // In the row of steps the arrows move the focus with the step.
  const onBarKey = (e: KeyboardEvent) => {
    const to = n + ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] ?? 0);
    if (to === n || to < 0 || to >= steps.length) return;
    e.preventDefault();
    pick(to);
    bar.current?.querySelectorAll("button")[to]?.focus({ preventScroll: true });
  };

  const step = steps[n];
  return (
    <>
      <section ref={stage} aria-label={title} className="site-stage site-g site-live" style={groundVars(ground)}>
        <TakeHead
          {...head}
          title={title}
          what={flow.description}
          examples={
            <div className="flow-steps">
              <ol ref={bar} aria-label="Steps" onKeyDown={onBarKey}>
                {steps.map((s, i) => (
                  <li key={s.id}>
                    <button type="button" aria-current={i === n ? "step" : undefined} onClick={() => pick(i)}>
                      <i>{i + 1}</i>
                      {s.label}
                    </button>
                  </li>
                ))}
              </ol>
              {/* Not `disabled`: the button that has the focus would lose it at the first and the last step. */}
              <div>
                <button type="button" className="site-btn" data-small="" aria-disabled={n === 0} onClick={() => pick(n - 1)}>
                  <Icon name="left" />
                  Back
                </button>
                <button type="button" className="site-btn" data-small="" data-fill="" aria-disabled={n === steps.length - 1} onClick={() => pick(n + 1)}>
                  Next step
                  <Icon name="right" />
                </button>
              </div>
            </div>
          }
          tools={<DemoTools title={`${title}, ${step.label}`} href={`/preview/${item}/${n}`} demo={demo} />}
        >
          <p className="flow-says" aria-live="polite">
            <b>{step.label}.</b> {step.caption}
          </p>
          <Demo slug={item} n={n} title={`${step.label}, step ${n + 1} of ${steps.length}`} box={boxes[n] ?? { heights: [600, 600, 600, 600, 600], strips: [0, 0] }} view={demo.view} bare />
        </TakeHead>
      </section>

      <section aria-labelledby="every-screen" className="flow-part">
        <h2 id="every-screen" className="site-h2">
          Every screen, and what it needs
        </h2>
        <p className="site-lead">“Reads” is the data you pass in; a question mark means you can leave it out. “Calls” is what the screen asks your code to do.</p>
        <ol className="flow-screens">
          {steps.map((s, i) => (
            <li key={s.id} className="site-g" style={groundVars(ground)}>
              <ScreenPic item={item} n={i} sizes="(min-width: 1020px) 30vw, (min-width: 720px) 46vw, 96vw" />
              <h3>
                <i>{i + 1}</i>
                {s.label}
              </h3>
              <p>{s.caption}</p>
              <dl>
                <div>
                  <dt>Opens</dt>
                  <dd>{FLOW_STATE_LABEL[s.state]}</dd>
                </div>
                <div>
                  <dt>Reads</dt>
                  <dd>{s.data.length ? <code>{s.data.join(", ")}</code> : "Nothing new"}</dd>
                </div>
                <div>
                  <dt>Calls</dt>
                  <dd>{s.callbacks.length ? <code>{s.callbacks.join(", ")}</code> : "Nothing"}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="site-btn"
                onClick={() => {
                  pick(i);
                  stage.current?.scrollIntoView({ block: "start" });
                }}
              >
                Live demo
                <span className="sr-only"> of {s.label}, at the top of the page</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      {children}
    </>
  );
}
