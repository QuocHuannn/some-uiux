import { NextLink } from "@/components/docs/next-link";
import { groundVars } from "@/components/site/thing";
import type { KitMode } from "@/content/kits";
import { kitPath } from "@/lib/kit-paths";
import { cn } from "@/lib/utils";
import type { KitView } from "./kit-data";
import { KitLabel } from "./kit-label";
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
 * picture; without it, the site's. `big`: across its row, for the one kit a page is about. Renders on the server and the client.
 */
export function KitTile({ kit, mode, heading: Heading = "h2", first = false, big = false }: { kit: KitView; mode?: KitMode; heading?: "h2" | "h3"; first?: boolean; big?: boolean }) {
  return (
    <li className="site-g shelf-tile kit-tile" data-big={big ? "" : undefined} style={groundVars(kit.ground)}>
      <NextLink href={kitPath(kit.id)}>
        <span className="site-pic">
          <KitPicture id={kit.id} screen={kit.screen} width={1280} mode={mode} alt="" first={first} />
        </span>
        <span className="shelf-cap">
          <span className="kit-line">
            <Heading>{kit.name}</Heading>
            <KitLabel label={kit.label} />
            <span>{kit.typeLabel}</span>
          </span>
          <span className="shelf-say">{kit.tagline}</span>
          {big && (
            <span className="kit-more">
              <KitDiscs kit={kit} mode={mode} />
              {/* Looks like a button; the whole tile is the link. */}
              <span className="site-btn" data-fill="">
                Open {kit.name}
              </span>
            </span>
          )}
        </span>
      </NextLink>
    </li>
  );
}
