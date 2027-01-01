"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSiteTheme } from "@/components/site/client-hooks";
import type { Thing } from "@/components/site/thing";
import { ThingPic } from "@/components/site/thing-pic";
import type { StageBox } from "@/lib/grounds";

/**
 * A thing running in the page, on the ground around it: its picture at the exact place from the server's HTML, the demo
 * itself (a frame with a clear page) once it comes near. The box and its CSS are the stage's (.site-box in site.css).
 */
export function LiveThing({ thing, box }: { thing: Thing; box: StageBox }) {
  const theme = useSiteTheme();
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState<string | null>(null);
  const [grown, setGrown] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setNear(true);
    }, { rootMargin: "400px" });
    io.observe(el);
    // What the demo grows to past its first height: the card makes room.
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && e.source === frame.current?.contentWindow && e.data?.type === "su-frame-height" && typeof e.data.height === "number") setGrown((old) => Math.max(old, Math.ceil(e.data.height)));
    };
    window.addEventListener("message", onMessage);
    return () => {
      io.disconnect();
      window.removeEventListener("message", onMessage);
    };
  }, []);
  const [px, py, pw, , pd] = box.picture;
  return (
    <div ref={root} className="site-scene">
      <div
        className="site-box"
        data-live={ready === theme ? "" : undefined}
        style={{ "--site-sh": box.height, "--site-sh-phone": box.phoneHeight, "--site-grown": grown, "--site-px": px, "--site-py": py, "--site-pw": pw, "--site-pd": pd } as CSSProperties}
      >
        {near && <iframe key={theme} ref={frame} src={`/preview/${thing.slug}/${thing.n}?theme=${theme}&ground=clear`} title={`${thing.title}, running`} onLoad={(e) => e.currentTarget.contentDocument && window.setTimeout(() => setReady(theme), 350)} />}
        <span className="site-poster site-pic">
          <ThingPic thing={thing} sizes="(min-width: 1020px) 50vw, 100vw" />
        </span>
      </div>
    </div>
  );
}
