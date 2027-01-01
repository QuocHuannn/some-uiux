"use client";

import { useHydrated } from "@/components/site/client-hooks";
import { thumbUrl } from "@/lib/thumbs";

/**
 * Runs as the HTML arrives: asks for the first screen's picture in the theme the page is about to be painted in. The
 * picture is in the HTML for both themes and CSS hides one, so neither may load by itself before the styles are known.
 * Nothing on a page reached by a link, where the script would not run.
 */
export function PreloadFirst({ slug, n }: { slug: string; n: number }) {
  const hydrated = useHydrated();
  if (hydrated) return null;
  const url = (file: string) => thumbUrl(`${slug}/${n}-T${file}`);
  const set = `${url("-sm.webp")} 720w, ${url(".jpg")} 1080w`;
  const js = `(()=>{const l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.imageSizes="100vw";l.imageSrcset=${JSON.stringify(set)}.replaceAll("-T",document.documentElement.classList.contains("dark")?"-dark":"-light");document.head.append(l)})()`;
  return <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: js }} />;
}
