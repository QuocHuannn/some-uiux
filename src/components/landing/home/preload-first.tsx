"use client";

import { useHydrated } from "@/components/site/client-hooks";
import { PHONE, stillOf } from "./still";

/**
 * Runs as the HTML arrives: asks for the first screen's picture in the theme the page is about to be painted in. The
 * picture is in the HTML for both themes and CSS hides one, so neither may load by itself before the styles are known.
 * Nothing on a page reached by a link, where the script would not run.
 */
export function PreloadFirst({ slug, n }: { slug: string; n: number }) {
  const hydrated = useHydrated();
  if (hydrated) return null;
  const files = (["light", "dark"] as const).map((t) => {
    const still = stillOf({ slug, n }, t);
    return [still.wide, still.phone];
  });
  const js = `(()=>{const f=${JSON.stringify(files)}[+document.documentElement.classList.contains("dark")],l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.href=f[+matchMedia("${PHONE}").matches];document.head.append(l)})()`;
  return <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: js }} />;
}
