import { NextLink } from "@/components/docs/next-link";
import type { KitMode } from "@/content/kits";
import { kitItem, kitPath, kitPromptPath } from "@/lib/kit-paths";
import type { KitCardData } from "@/lib/kits";
import { KitCopyButton } from "./kit-copy-button";
import { KitLabel } from "./kit-label";
import { KitPicture } from "./kit-picture";

/**
 * A kit as the top of its checked page, with its name, label and prompt. As on a template's card, the name is the one
 * link and covers the card, and the picture is drawn above it by `order`. Renders on the server and the client.
 */
export function KitCard({ kit, mode, heading: Heading = "h2", first = false }: { kit: KitCardData; /** The theme of the picture; the site's without it. */ mode?: KitMode; heading?: "h2" | "h3"; first?: boolean }) {
  return (
    <li className="group/card relative flex min-w-0 flex-col gap-3">
      <div className="flex items-start justify-between gap-4 px-0.5">
        <div className="min-w-0">
          <Heading className="flex flex-wrap items-center gap-x-2 text-[15px] leading-6 font-medium">
            <NextLink
              href={kitPath(kit.id)}
              className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
            >
              {kit.name}
            </NextLink>
            <KitLabel label={kit.label} />
          </Heading>
          <p className="text-[13.5px] leading-snug text-pretty text-muted-foreground">{kit.tagline}</p>
          <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">
            {kit.typeLabel} · {kit.items} items · {kit.fonts}
          </p>
        </div>
        <KitCopyButton item={kitItem(kit.id)} kind="kit_prompt" from={kitPromptPath(kit.id)} label="Copy prompt" of={kit.name} />
      </div>
      <div className="relative order-first aspect-[4/5] overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) group-hover/card:border-foreground/25 group-hover/card:shadow-[0_18px_40px_-22px_rgb(0_0_0/0.35)] motion-reduce:transition-none sm:aspect-[16/10] dark:group-hover/card:shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)]">
        {/* The name beside it says what it is. */}
        <KitPicture id={kit.id} screen={kit.screen} mode={mode} alt="" first={first} className="h-full object-cover object-top" />
      </div>
    </li>
  );
}
