"use client";

import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Choices } from "@/components/kits/choices";
import { centreInRow } from "@/components/landing/row-scroll";
import { useSiteTheme } from "@/components/site/client-hooks";
import { Icon } from "@/components/site/icons";
import { groundVars } from "@/components/site/thing";
import type { FlowEntry } from "../_lib/data";
import { FLOW_STATE_LABEL } from "../_lib/spec";
import { ScreenPic } from "./screen-pic";
import "../flows.css";

type Device = "desktop" | "phone";

/** How long a screen gets to draw itself after it has loaded, before it takes the picture's place, ms. */
const SETTLE = 350;

/**
 * A flow to walk through: its steps in order, the chosen one running, the one before and the one after beside it. The
 * arrow keys walk too, and `?step=<n>` opens a step. Under the stage every screen stands with what it reads and calls.
 */
export function FlowWalk({ flow, head, children }: { flow: FlowEntry; /** Where it is, its name and what it is. */ head: ReactNode; /** How to take it. */ children: ReactNode }) {
  const { item, steps, ground } = flow;
  const [n, setN] = useState(0);
  const [device, setDevice] = useState<Device>("desktop");
  const [started, setStarted] = useState(false);
  const [woken, setWoken] = useState(false);
  const [run, setRun] = useState(0);
  const [ready, setReady] = useState("");
  /** There is more of the running screen below the window's edge. */
  const [more, setMore] = useState(false);
  const theme = useSiteTheme();
  const settle = useRef(0);
  const bar = useRef<HTMLOListElement>(null);
  const stage = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  // ?step=<n> opens that step. Read after mount: the page is static, so its HTML is the first step's.
  useEffect(() => {
    const asked = Number(new URLSearchParams(window.location.search).get("step"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable once mounted
    if (Number.isInteger(asked) && asked > 0 && asked < steps.length) setN(asked);
  }, [steps.length]);
  // Once the page is idle: the screen is a page of its own and must not compete with this one.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setStarted(true), { timeout: 1200 });
    return () => cancel(id);
  }, []);
  useEffect(() => () => window.clearTimeout(settle.current), []);
  // A tall screen scrolls in its window: while some of it is below the edge, it fades out there. The listeners go with the frame.
  const watch = (el: HTMLIFrameElement) => {
    const [screen, doc] = [el.contentWindow, el.contentDocument];
    if (!screen || !doc) return;
    const read = () => {
      const page = doc.scrollingElement;
      if (page && el === frame.current) setMore(page.scrollHeight - page.scrollTop - page.clientHeight > 24);
    };
    screen.addEventListener("scroll", read, { passive: true });
    screen.addEventListener("resize", read);
    new ResizeObserver(read).observe(doc.body);
  };
  // On a phone the steps scroll sideways: bring the chosen one in, with the ones beside it.
  useEffect(() => centreInRow(bar.current, bar.current?.querySelector("[aria-current]")), [n]);

  const pick = (to: number) => {
    if (to < 0 || to >= steps.length || to === n) return;
    setN(to);
    setWoken(false);
    setMore(false);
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
  // `ground=clear`: besides its page colour, which the window has, such a frame cannot take the focus by itself. A screen that
  // opens with a dialog took it from "Next", and the keyboard with it.
  const src = `/preview/${item}/${n}?theme=${theme}&ground=clear`;
  const key = `${src} ${device} ${run}`;
  const beside = (to: number, side: "left" | "right") =>
    steps[to] ? (
      <button type="button" className="flow-beside" data-side={side} onClick={() => pick(to)}>
        <ScreenPic item={item} n={to} sizes="20vw" />
        <span>
          {side === "left" && <Icon name="left" />}
          <span>
            <span className="sr-only">{side === "left" ? "Back: " : "Next: "}</span>
            {steps[to].label}
          </span>
          {side === "right" && <Icon name="right" />}
        </span>
      </button>
    ) : (
      <span className="flow-beside" />
    );

  return (
    <>
      <section ref={stage} aria-label={flow.title} className="site-stage site-g" style={groundVars(ground)}>
        <div className="site-whole flow-stage">
          <div>{head}</div>
          <div className="site-wing">{children}</div>
          <ol ref={bar} className="flow-bar" aria-label="Steps" onKeyDown={onBarKey}>
            {steps.map((s, i) => (
              <li key={s.id}>
                <button type="button" aria-current={i === n ? "step" : undefined} onClick={() => pick(i)}>
                  <i>{i + 1}</i>
                  <b>{s.label}</b>
                  <span>{s.hint}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="flow-scene">
            {beside(n - 1, "left")}
            <div className="site-window flow-window" data-phone={device === "phone" ? "" : undefined} data-live={ready === key ? "" : undefined} data-more={more ? "" : undefined}>
              {started && (
                <iframe
                  key={key}
                  ref={frame}
                  src={src}
                  title={`${step.label}, step ${n + 1} of ${steps.length}, running`}
                  onLoad={(e) => {
                    window.clearTimeout(settle.current);
                    // Offline this is the browser's own error page, which cannot be read: the picture stays.
                    if (!e.currentTarget.contentDocument) return;
                    watch(e.currentTarget);
                    settle.current = window.setTimeout(() => setReady(key), SETTLE);
                  }}
                />
              )}
              <div className="flow-poster" aria-hidden="true" style={device === "phone" ? { visibility: "hidden" } : undefined}>
                <ScreenPic key={n} item={item} n={n} sizes="(min-width: 1020px) 50vw, 100vw" first />
              </div>
              {!woken && (
                // Only where a finger scrolls the page: the screen would catch it (flows.css).
                <button
                  type="button"
                  className="site-wake"
                  onClick={() => {
                    setWoken(true);
                    frame.current?.focus();
                  }}
                >
                  <span>
                    <Icon name="pointer" />
                    Use it here
                  </span>
                </button>
              )}
            </div>
            {beside(n + 1, "right")}
          </div>
          <div className="flow-under">
            <p aria-live="polite">
              <b>{step.label}.</b> {step.caption}
            </p>
            <div>
              {flow.phone ? (
                <Choices<Device>
                  label="Width"
                  choices={[
                    { value: "desktop", label: "Desktop" },
                    { value: "phone", label: "Phone" },
                  ]}
                  value={device}
                  onChange={setDevice}
                  className="max-[719px]:hidden!"
                />
              ) : (
                <span className="max-[719px]:hidden">Made for a desktop</span>
              )}
              <button type="button" className="site-ib" aria-label="Start this step again" title="Start again" onClick={() => setRun((r) => r + 1)}>
                <Icon name="again" />
              </button>
              <a href={`/preview/${item}/${n}`} target="_blank" rel="noopener" className="site-ib" aria-label="Open this step in a new tab" title="Open in a new tab">
                <Icon name="out" />
              </a>
              {/* Not `disabled`: the button that has the focus would lose it at the first and the last step. */}
              <button type="button" className="site-btn flow-go" aria-disabled={n === 0} onClick={() => pick(n - 1)}>
                Back
              </button>
              <button type="button" className="site-btn flow-go" data-fill="" aria-disabled={n === steps.length - 1} onClick={() => pick(n + 1)}>
                {steps[n + 1] ? (
                  <span>
                    Next<span className="max-[379px]:hidden">: {steps[n + 1].label}</span>
                  </span>
                ) : (
                  <span>Last step</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="every-screen" className="flow-part">
        <h2 id="every-screen" className="site-h2">
          Every screen, and what it needs
        </h2>
        <p className="site-lead">“Reads” is the data you pass in; a question mark means you can leave it out. “Calls” is what the screen asks your code to do.</p>
        <ol className="flow-screens">
          {steps.map((s, i) => (
            <li key={s.id} className="site-g" style={groundVars(ground)}>
              <button
                type="button"
                onClick={() => {
                  pick(i);
                  stage.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
                }}
              >
                <ScreenPic item={item} n={i} sizes="(min-width: 1020px) 46vw, 96vw" />
                <span className="sr-only">Run {s.label} on the stage</span>
              </button>
              <h3 className="site-h3">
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
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
