/** The places an example can be shown in (hero-stage.tsx draws them): apart, so a server page reads them without its code. */
export type HeroStageKind = "behind" | "beside" | "page";

export const HERO_STAGE_LABEL: Record<HeroStageKind, string> = { behind: "Behind a hero", beside: "Beside a hero", page: "In a page" };

export const isHeroStage = (v: unknown): v is HeroStageKind => v === "behind" || v === "beside" || v === "page";
