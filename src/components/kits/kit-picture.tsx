import type { KitMode } from "@/content/kits";
import { kitPicturePath, type KitShot } from "@/lib/kit-paths";
import { cn } from "@/lib/utils";

/**
 * A checked picture of a kit. Without `mode` it follows the site's theme: both are in the HTML and CSS shows one, so the
 * right one is there before any script (the hidden one is lazy, and never loads). `flip`: the other theme than that.
 * Without `width` a phone gets the picture of a phone.
 */
export function KitPicture({ id, screen, width, mode, flip = false, preset, alt, first = false, className }: Omit<KitShot, "mode" | "width"> & { id: string; width?: KitShot["width"]; mode?: KitMode; flip?: boolean; alt: string; /** On the first screen. */ first?: boolean; className?: string }) {
  const one = (m: KitMode, only?: string) => (
    <picture key={m} className={cn("contents", only)}>
      {!width && <source media="(max-width: 719.98px)" srcSet={kitPicturePath(id, { screen, width: 390, mode: m, preset })} />}
      {/* A static export has no image optimiser; these files are WebP at the size they were checked at. */}
      <img src={kitPicturePath(id, { screen, width: width ?? 1280, mode: m, preset })} alt={alt} loading="lazy" decoding="async" fetchPriority={first ? "high" : undefined} className={cn("block w-full", className)} />
    </picture>
  );
  const [light, dark] = flip ? (["dark", "light"] as const) : (["light", "dark"] as const);
  return mode ? one(mode === "light" ? light : dark) : [one(light, "dark:hidden"), one(dark, "hidden dark:contents")];
}
