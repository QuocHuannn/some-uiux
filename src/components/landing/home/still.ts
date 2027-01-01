import { thumbUrl } from "@/lib/thumbs";
import type { HomeSite } from "../data";

/** Below this the page in the window has its phone layout (home.css). */
export const PHONE = "(max-width: 719.98px)";

/** The pictures of a site's first screen, taken in a window of the demo's own size (scripts/gen-thumbs.mjs), so that the live page can take their place unseen. */
export const stillOf = ({ slug, n }: Pick<HomeSite, "slug" | "n">, theme: "light" | "dark") => ({
  phone: thumbUrl(`${slug}/${n}-${theme}-phone.webp`),
  wide: thumbUrl(`${slug}/${n}-${theme}-home.webp`),
});
