import { NextLink } from "@/components/docs/next-link";
import { groundVars } from "@/components/site/thing";
import type { KitMode } from "@/content/kits";
import { kitItem, kitPath, kitPromptPath } from "@/lib/kit-paths";
import { cn } from "@/lib/utils";
import { KitCopyButton } from "./kit-copy-button";
import type { KitView } from "./kit-data";
import { KitLabel } from "./kit-label";
import { KitPicture } from "./kit-picture";
import "./kits.css";

/** A kit's colours as discs: page, text, button, accent, quiet fill. */
export const KitDiscs = ({ kit, mode }: { kit: KitView; mode?: KitMode }) =>
  (["light", "dark"] as const).map((m) => (
    <span key={m} role="img" aria-label={`${kit.name}’s colours, ${m}`} className={cn("kit-discs", mode ? m !== mode && "hidden!" : m === "light" ? "dark:hidden!" : "hidden! dark:flex!")}>
      {(["background", "foreground", "primary", "accent", "muted"] as const).map((c) => (
        <i key={c} style={{ background: kit.colours[m][c] }} />
      ))}
    </span>
  ));

/**
 * A style kit in one look, on its own ground: its checked page on a desktop and a phone, one in each theme, its colours, its
 * fonts and its prompt. `mode` is the theme of the large picture; without it, the site's. `wide`: alone in its row, with the
 * words beside the pictures. Renders on the server and the client.
 */
export function KitTile({ kit, mode, heading: Heading = "h2", first = false, wide = false }: { kit: KitView; mode?: KitMode; heading?: "h2" | "h3"; first?: boolean; wide?: boolean }) {
  return (
    <li className="site-tile site-g kit-tile" data-wide={wide ? "" : undefined} style={groundVars(kit.ground)}>
      <NextLink href={kitPath(kit.id)}>
        <span className="kit-pics">
          <span className="kit-shot" data-w="1280">
            <KitPicture id={kit.id} screen={kit.screen} width={1280} mode={mode} alt="" first={first} />
          </span>
          <span className="kit-shot" data-w="390">
            <KitPicture id={kit.id} screen={kit.screen} width={390} mode={mode} flip alt="" first={first} />
          </span>
        </span>
        <span className="kit-cap">
          <span className="flex flex-wrap items-center gap-x-3">
            <Heading className="site-h3">{kit.name}</Heading>
            <KitLabel label={kit.label} />
          </span>
          <span className="site-lead">{kit.tagline}</span>
        </span>
      </NextLink>
      <div className="kit-foot">
        <KitDiscs kit={kit} mode={mode} />
        <span className="min-w-0 flex-1">
          {kit.typeLabel}, {kit.items} items
          <br />
          {kit.fonts}
        </span>
        <KitCopyButton item={kitItem(kit.id)} kind="kit_prompt" from={kitPromptPath(kit.id)} label="Copy prompt" of={kit.name} />
      </div>
    </li>
  );
}
