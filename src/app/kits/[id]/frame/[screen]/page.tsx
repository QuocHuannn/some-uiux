import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KIT_FONT_FAMILIES } from "@/app/kits/fonts";
import { KitScope } from "@/components/kits/kit-scope";
import { KitScreen, KIT_SCREEN_IDS } from "@/content/kit-screens.generated";
import { KITS } from "@/content/kits";
import { KIT_STATES } from "@/content/kits.generated";
import { Specimen } from "./specimen";

/** The kits' font sheet, beside the screens of their own; "specimen" is reserved for it (scripts/gen-kits.mjs). */
const SPECIMEN = "specimen";

export const dynamicParams = false;

export const generateStaticParams = () => KITS.filter((kit) => KIT_SCREEN_IDS.includes(`${kit.id}/${kit.screens[0].id}`)).flatMap((kit) => [...kit.screens.map((s) => s.id), SPECIMEN].map((screen) => ({ id: kit.id, screen })));

export async function generateMetadata({ params }: PageProps<"/kits/[id]/frame/[screen]">): Promise<Metadata> {
  const { id, screen } = await params;
  return { title: `${KITS.find((k) => k.id === id)?.name}: ${screen}`, robots: { index: false } };
}

/** One screen of a kit on its own, under the kit's theme and fonts: what the kit's pictures are taken of. */
export default async function KitFrame({ params }: PageProps<"/kits/[id]/frame/[screen]">) {
  const { id, screen } = await params;
  const kit = KITS.find((k) => k.id === id);
  if (!kit) notFound();
  const { heading, body = heading, mono } = kit.fonts;
  const { preset, altPresets, bestMode, modes, tokens } = kit;
  return (
    <KitScope
      kit={{ preset, altPresets, bestMode, modes, tokens }}
      fonts={{ sans: KIT_FONT_FAMILIES[body], heading: heading === body ? undefined : KIT_FONT_FAMILIES[heading], mono: mono && KIT_FONT_FAMILIES[mono] }}
      build={KIT_STATES[id].build}
    >
      {screen === SPECIMEN ? <Specimen mono={Boolean(mono)} /> : <KitScreen id={`${id}/${screen}`} />}
    </KitScope>
  );
}
