"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PanelSlotContext } from "@/components/docs/example-kit";
import { HeroStage } from "@/components/docs/hero-stage";
import { isHeroStage } from "@/components/docs/hero-stage-kinds";
import "./frame.css";

/**
 * Tells the page around this frame how tall the demo is. Not with postMessage: called from an observer or a timer, WebKit
 * names the page itself as its source, and the page listens to its own frame only. `frameElement`: null under another origin.
 */
function tellHeight(height: number) {
  if (window.frameElement) window.parent.dispatchEvent(new MessageEvent("message", { data: { type: "su-frame-height", height }, origin: location.origin, source: window }));
}

function Frame({ flush, children }: { flush?: boolean; children: ReactNode }) {
  // ?theme= when given (the docs card always passes it). Without it the layout's theme script already chose before
  // paint (the saved site theme, else the system's), so the page opened on its own matches the visitor's setting.
  const params = useSearchParams();
  const asked = params.get("theme");
  // ?stage= (behind / beside / page): the docs card's in-context view, shown full-bleed. Without it the page is unchanged.
  const stage = params.get("stage");
  // ?controls=1: the item pages' frames. The demo stands at the top of the frame and the controls an example brings
  // (<ExamplePanel>) are a strip at its foot; without it an example shows no controls in a frame.
  const controls = params.get("controls") === "1";
  // &fit=1: the stage's frame, which may be shorter than the demo. See WithControls.
  const fit = controls && params.get("fit") === "1";
  useEffect(() => {
    if (asked === "dark" || asked === "light") document.documentElement.classList.toggle("dark", asked === "dark");
  }, [asked]);
  useEffect(() => {
    const framed = window.parent !== window;
    const post = () => {
      if (!fit) tellHeight(document.documentElement.scrollHeight);
    };
    const ro = new ResizeObserver(post);
    ro.observe(document.body);
    post();
    // Keys pressed in here never reach the parent page: hand it the Escape the demo did not use, so a full-screen card
    // around this frame closes even while focus is inside the frame.
    const onKey = (e: KeyboardEvent) => {
      if (framed && e.key === "Escape" && !e.defaultPrevented) parent.postMessage({ type: "su-frame-key", key: "Escape" }, location.origin);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      ro.disconnect();
      window.removeEventListener("keydown", onKey);
    };
  }, [fit]);
  if (isHeroStage(stage)) return <HeroStage kind={stage}>{children}</HeroStage>;
  const demo = (
    // A whole-page example (a template) sizes to --su-showcase-h: here that is this window, so it fills the frame it is
    // shown in, or the browser tab when the page is opened on its own.
    <div className={flush ? undefined : "p-3 sm:p-4"} style={flush ? ({ "--su-showcase-h": "100dvh" } as CSSProperties) : undefined}>
      {children}
    </div>
  );
  return controls ? <WithControls fit={fit}>{demo}</WithControls> : demo;
}

/**
 * The demo in its frame, over the strip its own controls stand in. `fit`: in a frame that is too short for both
 * the strip stays whole at the foot and the demo is cut above it; the height told to the parent is that of both, uncut.
 */
function WithControls({ fit, children }: { fit: boolean; children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [asked, setAsked] = useState(false);
  const [cut, setCut] = useState(false);
  const room = useRef<HTMLDivElement>(null);
  const demo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const [outer, inner] = [room.current, demo.current];
    if (!fit || !outer || !inner) return;
    const read = () => {
      const height = inner.offsetHeight + (slot?.offsetHeight ?? 0);
      setCut(height > outer.offsetHeight + 1);
      tellHeight(height);
    };
    const ro = new ResizeObserver(read);
    for (const el of [outer, inner, slot]) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [fit, slot]);
  const panel = useMemo(() => ({ slot, request: () => setAsked(true) }), [slot]);
  return (
    <PanelSlotContext.Provider value={panel}>
      <div ref={room} className={fit ? "flex h-dvh flex-col" : "flex min-h-dvh flex-col"}>
        {/* Hidden, not clipped: what the keyboard reaches below the cut comes into view. */}
        {/* Room it does not need is for what opens under it: 48px of it stand above, so it stays where it is when there is more. */}
        {!cut && <div data-spare="" className="basis-12" />}
        <div className={cut ? "min-h-0 min-w-0 overflow-hidden" : "min-w-0 flex-none"}>
          <div ref={demo}>{children}</div>
        </div>
        {!cut && <div className="flex-1" />}
        {asked && <div ref={setSlot} data-controls="" className="mx-4 flex-none border-t border-foreground/12 py-3" />}
      </div>
    </PanelSlotContext.Provider>
  );
}

/**
 * Body of the /preview page, the iframe behind the docs card's Tablet / Phone / other-theme views: applies ?theme=
 * (the visitor's theme without it), pads like the inline card, reports its height to the parent (the card sizes the
 * iframe to it) and forwards Escape to it. `?controls=1` also shows the example's own controls.
 */
export function PreviewFrame(props: { flush?: boolean; children: ReactNode }) {
  return (
    <Suspense>
      <Frame {...props} />
    </Suspense>
  );
}
