import { NextLink } from "@/components/docs/next-link";
import { groundVars } from "@/components/site/thing";
import type { KitMode } from "@/content/kits";
import { kitPath } from "@/lib/kit-paths";
import { cn } from "@/lib/utils";
import type { KitView } from "./kit-data";
import { KitBadge } from "./kit-badge";
import { KitPicture } from "./kit-picture";
import "@/components/templates/shelf.css";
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
 * A style kit on the shelf: the top of its first page, its name, what it is for and one sentence. `mode` is the theme of the
 * picture; without it the site's, but a kit made for the dark shows itself in the dark. `big`: across its row, for the one kit
 * a page is about. The name is the link and covers the tile; the label lies over it, with its meaning.
 */
export function KitTile({ kit, mode, heading: Heading = "h2", first = false, big = false }: { kit: KitView; mode?: KitMode; heading?: "h2" | "h3"; first?: boolean; big?: boolean }) {
  const dark = kit.bestMode === "dark";
  const shown = mode ?? (dark ? "dark" : undefined);
  return (
    <li className="site-g shelf-tile kit-tile" data-big={big ? "" : undefined} style={groundVars(kit.ground)}>
      <div className="kit-face">
        <span className="site-pic">
          <KitPicture id={kit.id} screen={kit.screen} width={1280} mode={shown} alt="" first={first} />
        </span>
        <div className="shelf-cap">
          <div className="kit-line">
            <Heading>
              <NextLink href={kitPath(kit.id)}>{kit.name}</NextLink>
            </Heading>
            <KitBadge label={kit.label} name={kit.name} says={kit.labelSays} />
            <span>{kit.typeLabel}</span>
          </div>
          <span className="shelf-say">
            {kit.tagline}
            {dark && " Best in dark."}
          </span>
          {big && (
            <span className="kit-more">
              <KitDiscs kit={kit} mode={shown} />
              {/* Looks like a button; the whole tile is the link. */}
              <span className="site-btn" data-fill="" aria-hidden="true">
                Open {kit.name}
              </span>
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
