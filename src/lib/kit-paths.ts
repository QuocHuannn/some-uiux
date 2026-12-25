/** The style kits' addresses, for the server and the client. The kits themselves are read in kits.ts, on the server. */
import type { KitMode } from "@/content/kits";
import { KIT_STATES } from "@/content/kits.generated";
import { REPO_URL } from "./site";

/** Every kit on one page; the menus lead here. */
export const START_HREF = "/start";
export const kitPath = (id: string) => `/kits/${id}`;
/** Its registry item, which is also its name in the counts. */
export const kitItem = (id: string) => `kit-${id}`;
export const kitTypePath = (type: string) => `/kits/for/${type}`;
/** The kit as Markdown, and its agent prompt: static files (src/app/kits/md/[file]/route.ts). */
export const kitMarkdownPath = (id: string) => `/kits/md/${id}.md`;
export const kitPromptPath = (id: string) => `/kits/md/${id}.prompt.md`;

/** One checked picture. `preset` only for the kit's second colours. */
export interface KitShot {
  screen: string;
  width: 1280 | 390;
  mode: KitMode;
  preset?: string;
}
/** Signed again, a kit has new pictures under the old names, which the CDN keeps for weeks: the address changes with the kit. */
const versioned = (id: string, file: string) => `/kits/${id}/${file}?v=${KIT_STATES[id].build.slice(0, 8)}`;
/** The names scripts/kits-sign.mjs publishes the pictures under. */
export const kitPicturePath = (id: string, { screen, width, mode, preset }: KitShot) => versioned(id, `${screen}-${width}-${mode}${preset ? `-${preset}` : ""}.webp`);
/** The picture of a shared link, 1200 × 630. */
export const kitSocialPath = (id: string) => versioned(id, "og.png");
/** A screen of the kit running on its own. */
export const kitFramePath = (id: string, screen: string, mode: KitMode, preset?: string) => `/kits/${id}/frame/${screen}?theme=${mode}${preset ? `&preset=${preset}` : ""}`;

/** The "looks off" form with the kit, theme and width filled in (.github/ISSUE_TEMPLATE/kit-looks-off.yml). */
export function looksOffUrl(name: string, mode: KitMode, width: number): string {
  const query = new URLSearchParams({ template: "kit-looks-off.yml", title: `[Kit] ${name}: `, kit: name, theme: mode === "dark" ? "Dark" : "Light", width: `${width} px` });
  return `${REPO_URL}/issues/new?${query}`;
}
