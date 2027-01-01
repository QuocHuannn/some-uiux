import { startTransition, useEffect, useRef, useState } from "react";

/**
 * True once the element has come within `margin` of the viewport, or keyboard focus has entered the section before
 * the element's own, and for good: for demos that load on approach. Focus counts because Tab does not scroll through a
 * tall section (the Motion band's ring), so without it the demo would not be in the page yet when Tab reaches it, and
 * focus would skip the whole section. The switch waits for an idle moment and renders as a transition, so mounting a
 * demo does not hitch the scroll.
 */
export function useNear<T extends HTMLElement = HTMLDivElement>(margin = "300px") {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let idle = 0;
    const before = el.closest("section")?.previousElementSibling;
    const onFocus = (e: FocusEvent) => {
      if (before && e.target instanceof Node && before.contains(e.target)) arrive();
    };
    const io = new IntersectionObserver((e) => {
      if (e.some((x) => x.isIntersecting)) arrive();
    }, { rootMargin: margin });
    function arrive() {
      io.disconnect();
      document.removeEventListener("focusin", onFocus);
      if (idle) return;
      const go = () => startTransition(() => setNear(true));
      idle = typeof requestIdleCallback === "function" ? requestIdleCallback(go, { timeout: 600 }) : window.setTimeout(go, 50);
    }
    io.observe(el);
    document.addEventListener("focusin", onFocus);
    return () => {
      io.disconnect();
      document.removeEventListener("focusin", onFocus);
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle);
      else clearTimeout(idle);
    };
  }, [margin]);
  return [ref, near] as const;
}
