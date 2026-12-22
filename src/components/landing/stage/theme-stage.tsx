"use client";

import { lazy, Suspense, useSyncExternalStore } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ALL_LOOKS, LOOK_CHIP, LOOK_CHIP_ALL, LOOK_CHIP_PRESET, LOOK_CONTROLS, LOOK_PANEL, LOOK_ROW, LOOK_STACK } from "./look-styles";
import { useNear } from "./use-near";

const ThemeLooks = lazy(() => import("./theme-looks").then((m) => ({ default: m.ThemeLooks })));

let phoneQuery: MediaQueryList | undefined;
const phoneMq = () => (phoneQuery ??= matchMedia("(max-width: 639px)"));
const subscribe = (cb: () => void) => {
  phoneMq().addEventListener("change", cb);
  return () => phoneMq().removeEventListener("change", cb);
};

/** The looks' place: an empty panel, and their controls laid out unseen, so it wraps to the same height they do. */
function Hold({ names }: { names: string[] }) {
  return (
    <div aria-hidden="true" className={cn(LOOK_STACK, "[@media(scripting:none)]:hidden")}>
      <div className={cn(LOOK_PANEL, "bg-muted/40")} />
      <div className={cn(LOOK_CONTROLS, "invisible")}>
        <div className={LOOK_ROW}>
          <span className={cn(LOOK_CHIP, LOOK_CHIP_ALL)}>{ALL_LOOKS}</span>
          {names.map((name) => (
            <span key={name} className={cn(LOOK_CHIP, LOOK_CHIP_PRESET)}>
              <span className="size-5 flex-none" />
              {name}
            </span>
          ))}
        </div>
        <div className="h-9 w-[270px] flex-none pointer-coarse:h-12" />
      </div>
    </div>
  );
}

/**
 * The looks, loaded as the section approaches (1200px ahead). Their placeholder holds the place until they have
 * rendered: before the section is near and while the chunk downloads, so nothing below moves. `names`: every look's.
 */
export function ThemeStage({ names }: { names: string[] }) {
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
