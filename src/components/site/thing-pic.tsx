import { thumbUrl } from "@/lib/thumbs";
import type { Thing } from "./thing";

/**
 * A thing's picture for a box on its ground: cut out of its page, or whole. Both themes' files are in the HTML, lazy, and
 * site.css hides one of them, so the right one shows from the first paint without script and the other is never fetched.
 * Decoration: the name beside it says what it is.
 */
export function ThingPic({ thing: { slug, n, ground }, sizes, first = false }: { thing: Pick<Thing, "slug" | "n" | "ground">; /** How wide it is drawn, for the browser to choose the file. */ sizes: string; /** On the first screen: fetched first. */ first?: boolean }) {
  return (["l", "d"] as const).map((t) => {
    const base = `${slug}/${n}-${t === "l" ? "light" : "dark"}`;
    const [small, large] = ground[t][2] === "c" ? [`${base}-cut-sm.webp`, `${base}-cut.webp`] : [`${base}-sm.webp`, `${base}.jpg`];
    return (
      // A static export has no image optimiser; these are pre-sized files.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={t}
        data-t={t}
        src={thumbUrl(small)}
        srcSet={`${thumbUrl(small)} 720w, ${thumbUrl(large)} 1080w`}
        sizes={sizes}
        alt=""
        width={720}
        height={450}
        loading="lazy"
        fetchPriority={first ? "high" : undefined}
        decoding="async"
      />
    );
  });
}
