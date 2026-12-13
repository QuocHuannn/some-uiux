"use client";

import dynamic from "next/dynamic";
import { useNear } from "./use-near";

/** The playground's rendered height at each layout, so nothing below moves while it loads. */
const HOLD = "h-[1233px] min-[430px]:h-[1144px] sm:h-[1410px] md:h-[853px] lg:h-[1268px] xl:h-[917px]";
const Hold = () => <div aria-hidden="true" className={HOLD} />;

const ThemePlayground = dynamic(() => import("./theme-playground").then((m) => m.ThemePlayground), { ssr: false, loading: Hold });

/**
 * The theme playground, loaded as the section approaches (1200px ahead). A box of its height holds the place until it
 * has rendered: before the section is near and while the chunk downloads (dynamic's `loading`), so the section never
 * collapses to its heading.
 */
export function ThemeStage() {
  const [ref, near] = useNear("1200px");
  return <div ref={ref}>{near ? <ThemePlayground /> : <Hold />}</div>;
}
