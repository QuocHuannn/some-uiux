"use client";

import { useDeferredValue, useSyncExternalStore } from "react";
import { retryable, useLazyPart } from "@/components/site/lazy-part";
import { useNear } from "./use-near";

export const ALL_LOOKS = "All at once";
const loadLooks = retryable(() => import("./looks").then((m) => m.ThemeLooks));

let phoneQuery: MediaQueryList | undefined;
const phoneMq = () => (phoneQuery ??= matchMedia("(max-width: 639px)"));
const subscribe = (cb: () => void) => {
  phoneMq().addEventListener("change", cb);
  return () => phoneMq().removeEventListener("change", cb);
};

/** The looks' place: an empty panel, and their controls laid out unseen, so it wraps to the same height they do. */
function Hold({ names, retry }: { names: string[]; /** They could not load: says so, and asks again. */ retry?: () => void }) {
  return (
    <div className="home-looks [@media(scripting:none)]:hidden">
      <div className="home-look-panel">
        {retry && (
          <div role="alert" className="grid h-full place-content-center justify-items-center gap-4 p-6 text-center">
            <p className="site-lead">The looks could not load. Check your connection and try again.</p>
            <button type="button" className="site-btn" data-fill="" onClick={retry}>
              Try again
            </button>
          </div>
        )}
      </div>
      <div aria-hidden="true" className="home-look-controls invisible">
        <div className="home-look-row">
          <span>{ALL_LOOKS}</span>
          {names.map((name) => (
            <span key={name}>
              <span className="size-5 flex-none" />
              {name}
            </span>
          ))}
        </div>
        <div className="home-look-do" />
      </div>
    </div>
  );
}

/**
 * The looks, loaded as the section approaches (1200px ahead). Their placeholder holds the place until they have
 * rendered: before the section is near and while the chunk downloads, so nothing below moves. A download that fails says
 * so in their place; it does not throw, which would take the whole page away. `names`: every look's.
 */
export function LooksStage({ names }: { names: string[] }) {
  const [ref, near] = useNear("1200px");
  const phone = useSyncExternalStore(subscribe, () => phoneMq().matches, () => false);
  const { View, failed, retry } = useLazyPart(loadLooks, near);
  // Deferred: drawing them all must not hold up a scroll.
  const draw = useDeferredValue(View !== null);
  return <div ref={ref}>{View && draw ? <View phone={phone} /> : <Hold names={names} retry={failed ? retry : undefined} />}</div>;
}
