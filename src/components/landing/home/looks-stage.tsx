"use client";

import { lazy, Suspense, useSyncExternalStore } from "react";
import { useNear } from "./use-near";

export const ALL_LOOKS = "All at once";
const ThemeLooks = lazy(() => import("./looks").then((m) => ({ default: m.ThemeLooks })));

let phoneQuery: MediaQueryList | undefined;
const phoneMq = () => (phoneQuery ??= matchMedia("(max-width: 639px)"));
const subscribe = (cb: () => void) => {
  phoneMq().addEventListener("change", cb);
  return () => phoneMq().removeEventListener("change", cb);
};

/** The looks' place: an empty panel, and their controls laid out unseen, so it wraps to the same height they do. */
function Hold({ names }: { names: string[] }) {
  return (
    <div aria-hidden="true" className="home-looks [@media(scripting:none)]:hidden">
      <div className="home-look-panel" />
      <div className="home-look-controls invisible">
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
 * rendered: before the section is near and while the chunk downloads, so nothing below moves. `names`: every look's.
 */
export function LooksStage({ names }: { names: string[] }) {
  const [ref, near] = useNear("1200px");
  const phone = useSyncExternalStore(subscribe, () => phoneMq().matches, () => false);
  const hold = <Hold names={names} />;
  return (
    <div ref={ref}>
      {near ? (
        <Suspense fallback={hold}>
          <ThemeLooks phone={phone} />
        </Suspense>
      ) : (
        hold
      )}
    </div>
  );
}
