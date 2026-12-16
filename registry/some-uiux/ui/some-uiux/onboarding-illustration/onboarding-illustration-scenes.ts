/** @registry part-of="onboarding-illustration" */
/**
 * The pictures for OnboardingIllustration. Every scene is the same nine rounded rectangles (circles and bars are
 * rectangles too), so moving between scenes is a morph of their boxes rather than a cut. No React here.
 */

/** One rounded rectangle in the 240 × 140 scene: box, corner radius, opacity and accent fill (0 = card, 1 = primary). */
export interface SceneShape {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  /** Opacity, 0 to 1. Default 1. */
  o?: number;
  /** How much of the accent colour fills it, 0 to 1. Default 0. */
  a?: number;
}

/** Shapes per scene; a scene with fewer is padded with hidden ones at the centre. */
export const SCENE_SLOTS = 9;
export const SCENE_WIDTH = 240;
export const SCENE_HEIGHT = 140;

/** A slot a scene does not use: a dot at the centre, invisible, so it grows out of the middle when the next scene needs it. */
const HIDDEN: Required<SceneShape> = { x: 120, y: 70, w: 0, h: 0, r: 0, o: 0, a: 0 };

export type OnboardingSceneId = "workspace" | "collect" | "people" | "plan";

/** A small glyph drawn over a scene (an add sign, a tick). It fades with the scene instead of morphing. */
export interface SceneMark {
  d: string;
}

export const ONBOARDING_SCENES: Record<OnboardingSceneId, { shapes: SceneShape[]; mark?: SceneMark }> = {
  // A window with a sidebar and four content blocks.
  workspace: {
    shapes: [
      { x: 58, y: 20, w: 124, h: 100, r: 12 },
      { x: 66, y: 28, w: 30, h: 84, r: 7 },
      { x: 104, y: 30, w: 70, h: 10, r: 5, a: 1 },
      { x: 104, y: 48, w: 70, h: 26, r: 7 },
      { x: 104, y: 82, w: 32, h: 30, r: 7 },
      { x: 142, y: 82, w: 32, h: 30, r: 7 },
    ],
  },
  // Three cards in a row, the middle one raised with an add button on it.
  collect: {
    shapes: [
      { x: 30, y: 36, w: 54, h: 72, r: 9 },
      { x: 93, y: 24, w: 54, h: 86, r: 9 },
      { x: 156, y: 36, w: 54, h: 72, r: 9 },
      { x: 39, y: 48, w: 30, h: 6, r: 3 },
      { x: 102, y: 38, w: 34, h: 6, r: 3 },
      { x: 165, y: 48, w: 30, h: 6, r: 3 },
      { x: 108, y: 66, w: 24, h: 24, r: 12, a: 1 },
      { x: 39, y: 60, w: 22, h: 6, r: 3, o: 0.6 },
      { x: 165, y: 60, w: 22, h: 6, r: 3, o: 0.6 },
    ],
    mark: { d: "M120 72v12M114 78h12" },
  },
  // Three people: heads over shoulders, the one in the middle a little closer.
  people: {
    shapes: [
      { x: 38, y: 80, w: 50, h: 34, r: 17 },
      { x: 95, y: 72, w: 50, h: 42, r: 21, a: 1 },
      { x: 152, y: 80, w: 50, h: 34, r: 17 },
      { x: 51, y: 50, w: 24, h: 24, r: 12 },
      { x: 106, y: 36, w: 28, h: 28, r: 14 },
      { x: 165, y: 50, w: 24, h: 24, r: 12 },
    ],
  },
  // A week grid with today filled and ticked.
  plan: {
    shapes: [
      { x: 54, y: 18, w: 132, h: 104, r: 12 },
      { x: 64, y: 28, w: 60, h: 8, r: 4 },
      { x: 64, y: 46, w: 32, h: 30, r: 7 },
      { x: 104, y: 46, w: 32, h: 30, r: 7 },
      { x: 144, y: 46, w: 32, h: 30, r: 7, a: 1 },
      { x: 64, y: 84, w: 32, h: 28, r: 7 },
      { x: 104, y: 84, w: 32, h: 28, r: 7 },
      { x: 144, y: 84, w: 32, h: 28, r: 7 },
      { x: 158, y: 28, w: 18, h: 8, r: 4, o: 0.6 },
    ],
    mark: { d: "M153 61.5l4 4 8-8.5" },
  },
};

/** Nine full shapes for a scene: missing slots hidden at the centre, extra ones dropped, defaults filled in. */
export function sceneSlots(shapes: readonly SceneShape[]): Required<SceneShape>[] {
  return Array.from({ length: SCENE_SLOTS }, (_, i) => {
    const s = shapes[i];
    return s ? { o: 1, a: 0, ...s } : HIDDEN;
  });
}

/** The step to show after a press: clamped to the steps there are (a shrinking list never points past its end). */
export function clampStep(step: number, count: number): number {
  if (count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(step)));
}
