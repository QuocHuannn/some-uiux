import { ThingPic } from "@/components/site/thing-pic";
import type { Ground } from "@/components/site/thing";

/** Flows show whole screens, each on a page of its own: never the cut-out picture, which some steps do not have. */
const WHOLE: Ground = { l: [0, 0, "o"], d: [0, 0, "o"] };

/** One screen of a flow as its picture (`n` is the step). Decoration: the words beside it name the step. */
export const ScreenPic = ({ item, n, sizes, first }: { item: string; n: number; sizes: string; first?: boolean }) => (
  <span className="site-pic flow-shot">
    <ThingPic thing={{ slug: item, n, ground: WHOLE }} sizes={sizes} first={first} />
  </span>
);
