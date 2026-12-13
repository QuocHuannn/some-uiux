import { startTransition, useEffect, useRef, useState } from "react";

/**
 * True once the element has come within `margin` of the viewport, and for good: for demos that load on approach. The
 * switch waits for an idle moment and renders as a transition, so mounting a demo does not hitch the scroll.
 */
export function useNear<T extends HTMLElement = HTMLDivElement>(margin = "300px") {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let idle = 0;
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      io.disconnect();
      const go = () => startTransition(() => setNear(true));
      idle = typeof requestIdleCallback === "function" ? requestIdleCallback(go, { timeout: 600 }) : window.setTimeout(go, 50);
    }, { rootMargin: margin });
    io.observe(el);
    return () => {
      io.disconnect();
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle);
      else clearTimeout(idle);
    };
  }, [margin]);
  return [ref, near] as const;
}
