import { NextLink } from "@/components/docs/next-link";
import { KitPicture } from "@/components/kits/kit-picture";
import { groundVars } from "@/components/site/thing";
import { kitItem, kitPath, kitPromptPath } from "@/lib/kit-paths";
import type { LandingData } from "../data";
import { CopyKit } from "./copy-kit";

/** The style kits, all in view: each a finished page standing on the kit's own colour. */
export function Kits({ kits }: { kits: LandingData["kits"] }) {
  return (
    <ul className="home-kits">
      {kits.map((k) => (
        <li key={k.id} className="site-g" style={groundVars(k.ground)}>
          <NextLink href={kitPath(k.id)}>
            <b>{k.typeLabel}</b>
            <span>{k.name}</span>
            <span className="home-page">
              <KitPicture id={k.id} screen={k.screen} width={390} alt="" />
            </span>
          </NextLink>
          <CopyKit item={kitItem(k.id)} from={kitPromptPath(k.id)} name={k.name} />
        </li>
      ))}
    </ul>
  );
}
