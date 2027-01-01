/** What the kit pages show of a kit, with its ground, colours and type. Server code only (it reads the whole catalogue). */
import { THEME_PRESETS } from "@/components/ui/some-uiux/theme-customizer/theme-presets";
import type { Ground } from "@/components/site/thing";
import type { Kit, KitMode } from "@/content/kits";
import { groundOf } from "@/lib/grounds";
import { labelText } from "@/lib/kit-markdown";
import { cardOf, type KitCardData } from "@/lib/kits";

/** A kit's colour tokens in one mode, by name, each as a colour a browser can draw. */
export type KitColours = Record<(typeof SHOWN)[number], string>;
/** The tokens a visitor sees most of. */
const SHOWN = ["background", "foreground", "primary", "primary-foreground", "accent", "muted", "muted-foreground", "border"] as const;

export interface KitView extends KitCardData {
  ground: Ground;
  /** What its label means, in words. */
  labelSays: string;
  colours: Record<KitMode, KitColours>;
  /** The corners of its boxes, px. */
  radius: number;
  bestMode: KitMode;
  /** All of its screens; `screen` is the first. */
  screens: { id: string; title: string }[];
}

/** The colours of one of the kit's themes. A token may stand for another one: "var(--foreground)". */
export function coloursOf(kit: Kit, preset = kit.preset): Record<KitMode, KitColours> {
  const theme = THEME_PRESETS.find((p) => p.id === preset)!;
  const of = (mode: KitMode) => {
    const all: Record<string, string> = { ...theme[mode], ...kit.tokens?.[mode] };
    return Object.fromEntries(SHOWN.map((name) => [name, all[all[name].match(/^var\(--(.+)\)$/)?.[1] ?? name]])) as KitColours;
  };
  return { light: of("light"), dark: of("dark") };
}

export const kitView = (kit: Kit): KitView => ({
  ...cardOf(kit),
  ground: groundOf(`kit-${kit.id}`),
  labelSays: labelText(kit),
  colours: coloursOf(kit),
  radius: Math.round(THEME_PRESETS.find((p) => p.id === kit.preset)!.radius * 16),
  bestMode: kit.bestMode,
  screens: kit.screens.map(({ id, title }) => ({ id, title })),
});
