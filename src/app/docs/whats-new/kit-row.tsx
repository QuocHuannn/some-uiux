import { NextLink } from "@/components/docs/next-link";
import { KitPicture } from "@/components/kits/kit-picture";
import { kitPath, START_HREF } from "@/lib/kit-paths";
import type { KitCardData } from "@/lib/kits";
import { cn } from "@/lib/utils";

/** The style kits a release added: each as the top of its page, with its name and the kind of site it is for. */
export function KitRow({ kits, className }: { kits: KitCardData[]; className?: string }) {
  return (
    <div className={cn("flex flex-col items-start gap-4", className)}>
      <ul aria-label="Style kits" className="site-news-kits">
        {kits.map((k) => (
          <li key={k.id}>
            <NextLink href={kitPath(k.id)} className="site-tile site-g">
              {/* The name under it says what it is. */}
              <span className="block aspect-[16/10] overflow-hidden">
                <KitPicture id={k.id} screen={k.screen} width={1280} alt="" className="h-full object-cover object-top" />
              </span>
              <span className="site-cap">
                <b>{k.name}</b>
                <span className="block!">{k.typeLabel}</span>
              </span>
            </NextLink>
          </li>
        ))}
      </ul>
      <NextLink href={START_HREF} className="site-btn" data-fill="">
        Pick a style kit
      </NextLink>
    </div>
  );
}
