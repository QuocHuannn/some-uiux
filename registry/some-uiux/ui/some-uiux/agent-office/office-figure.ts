/** @registry part-of="agent-office" */
/**
 * The blocky figure of an agent as world boxes, for a pose, a facing and a walk phase. Built in the figure's own frame
 * (a to its right, f forward, z up, feet at the origin) and turned into the world in quarter turns.
 */
import { mat, shade, type Box, type Facing, type Material } from "./office-iso";

export type FigurePose = "stand" | "walk" | "sit" | "board" | "handUp" | "carry";
export type FigureHair = "cap" | "long" | "tall" | "bun" | "fringe";
export type FigureAccessory = "headset" | "scarf" | "backpack" | "badge";

export interface FigureLook {
  color: string;
  hair?: FigureHair;
  accessory?: FigureAccessory;
}

/** Forward and right-hand unit vectors in the world for each facing. */
const FRAME: Record<Facing, { f: [number, number]; r: [number, number] }> = {
  "y-": { f: [0, -1], r: [1, 0] },
  "y+": { f: [0, 1], r: [-1, 0] },
  "x+": { f: [1, 0], r: [0, 1] },
  "x-": { f: [-1, 0], r: [0, -1] },
};

const SKIN = "var(--su-office-skin)";
const LEGS = "var(--su-office-legs)";
const PAPER = "var(--su-office-paper)";

type Local = [a0: number, a1: number, f0: number, f1: number, z0: number, z1: number, m: Material];

/** Height of the top of the head above the feet, standing and seated. */
export const HEAD_TOP = { stand: 2.64, sit: 2.42 } as const;

/**
 * The boxes of one figure standing (or sitting) at world point (x, y) on height z. `phase` is the walk cycle in
 * radians; it only matters for the walk pose.
 */
export function figureBoxes(look: FigureLook, pose: FigurePose, facing: Facing, x: number, y: number, z = 0, phase = 0): Box[] {
  const shirt = mat(look.color);
  const sleeve = mat(shade(look.color, 0.9));
  const hairM = mat(shade(look.color, 0.62));
  const skin = mat(SKIN, 0.94, 0.84);
  const legs = mat(LEGS, 0.9, 0.75);
  const parts: Local[] = [];
  const sit = pose === "sit";
  // Seated, the hips rest on the seat (0.55) and the shins hang down in front of it.
  const hip = sit ? 0.55 : 1.02;
  const swing = pose === "walk" ? Math.sin(phase) * 0.2 : 0;

  // Legs.
  if (sit) {
    for (const s of [-1, 1]) {
      const a0 = s < 0 ? -0.3 : 0.04;
      parts.push([a0, a0 + 0.26, -0.12, 0.42, hip, hip + 0.24, legs]);
      parts.push([a0, a0 + 0.26, 0.3, 0.52, 0, hip, legs]);
    }
  } else {
    parts.push([-0.3, -0.04, -0.14 + swing, 0.14 + swing, 0, hip, legs]);
    parts.push([0.04, 0.3, -0.14 - swing, 0.14 - swing, 0, hip, legs]);
  }

  // Torso.
  const t0 = sit ? hip + 0.24 : hip;
  const t1 = t0 + 0.92;
  parts.push([-0.36, 0.36, -0.2, 0.2, t0, t1, shirt]);

  // Arms: [left, right], each its own shape for the pose.
  const armL = (f0: number, f1: number, z0: number, z1: number): Local => [-0.56, -0.36, f0, f1, z0, z1, sleeve];
  const armR = (f0: number, f1: number, z0: number, z1: number): Local => [0.36, 0.56, f0, f1, z0, z1, sleeve];
  if (sit) {
    parts.push(armL(-0.08, 0.58, t1 - 0.5, t1 - 0.28), armR(-0.08, 0.58, t1 - 0.5, t1 - 0.28));
  } else if (pose === "handUp") {
    parts.push(armL(-0.12, 0.12, t0 + 0.1, t1 - 0.04), armR(-0.11, 0.11, t1 - 0.2, t1 + 0.74));
    parts.push([0.37, 0.55, -0.1, 0.1, t1 + 0.74, t1 + 0.92, skin]);
  } else if (pose === "board") {
    parts.push(armL(-0.12, 0.12, t0 + 0.1, t1 - 0.04), armR(0, 0.52, t1 - 0.32, t1 + 0.18));
    parts.push([0.37, 0.55, 0.52, 0.66, t1 - 0.3, t1 + 0.16, skin]);
  } else if (pose === "carry") {
    parts.push(armL(0, 0.46, t1 - 0.56, t1 - 0.34), armR(0, 0.46, t1 - 0.56, t1 - 0.34));
    parts.push([-0.3, 0.3, 0.46, 0.54, t1 - 0.72, t1 - 0.22, mat(PAPER, 0.95, 0.86)]);
  } else {
    parts.push(armL(-0.12 - swing * 0.8, 0.12 - swing * 0.8, t0 + 0.1, t1 - 0.04), armR(-0.12 + swing * 0.8, 0.12 + swing * 0.8, t0 + 0.1, t1 - 0.04));
  }

  // Head and hair.
  const h0 = t1;
  const h1 = h0 + 0.56;
  parts.push([-0.27, 0.27, -0.27, 0.27, h0, h1, skin]);
  const hair = look.hair;
  const top = hair === "tall" ? 0.44 : 0.14;
  parts.push([-0.29, 0.29, -0.29, 0.29, h1, h1 + top, hairM]);
  if (hair === "long") parts.push([-0.29, 0.29, -0.4, -0.27, h0 - 0.42, h1, hairM]);
  else parts.push([-0.29, 0.29, -0.4, -0.27, h0 + 0.18, h1, hairM]);
  if (hair === "cap") parts.push([-0.27, 0.27, 0.29, 0.52, h1, h1 + 0.06, hairM]);
  if (hair === "bun") parts.push([-0.12, 0.12, -0.24, 0, h1 + top, h1 + top + 0.22, hairM]);
  if (hair === "fringe") parts.push([-0.29, 0.29, 0.27, 0.33, h1 - 0.18, h1, hairM]);

  // Accessory.
  const acc = look.accessory;
  if (acc === "headset") {
    const dark = mat("#26262b", 0.9, 0.78);
    parts.push([-0.33, -0.27, -0.06, 0.06, h0 + 0.16, h1 - 0.04, dark], [0.27, 0.33, -0.06, 0.06, h0 + 0.16, h1 - 0.04, dark]);
    parts.push([0.27, 0.33, 0.06, 0.34, h0 + 0.16, h0 + 0.24, dark]);
  } else if (acc === "scarf") {
    parts.push([-0.38, 0.38, -0.22, 0.22, t1 - 0.2, t1 + 0.02, mat("#f2b632")]);
    parts.push([0.08, 0.22, 0.2, 0.26, t1 - 0.56, t1 - 0.18, mat("#f2b632")]);
  } else if (acc === "backpack") {
    parts.push([-0.28, 0.28, -0.44, -0.2, t0 + 0.12, t1 - 0.08, mat(shade(look.color, 0.45))]);
  } else if (acc === "badge") {
    parts.push([0.08, 0.26, 0.2, 0.24, t1 - 0.4, t1 - 0.2, mat(PAPER, 0.96, 0.88)]);
  }

  const { f, r } = FRAME[facing];
  return parts.map(([a0, a1, f0, f1, z0, z1, m]) => {
    // Turn the local rectangle into the world: a along r, f along f.
    const xs = [a0 * r[0] + f0 * f[0], a1 * r[0] + f1 * f[0], a0 * r[0] + f1 * f[0], a1 * r[0] + f0 * f[0]];
    const ys = [a0 * r[1] + f0 * f[1], a1 * r[1] + f1 * f[1], a0 * r[1] + f1 * f[1], a1 * r[1] + f0 * f[1]];
    const bx = Math.min(...xs);
    const by = Math.min(...ys);
    return { x: x + bx, y: y + by, z: z + z0, w: Math.max(...xs) - bx, d: Math.max(...ys) - by, h: z1 - z0, m };
  });
}
