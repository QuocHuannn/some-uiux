/** @registry part-of="ai-whiteboard" */
import type { BoardDoc, BoardObject } from "./whiteboard-model";

/** A small board: an "Ideas" frame of notes and a release flow, with connectors that stay stuck. */
export const demoObjects = (flowAt: { x: number; y: number }): BoardObject[] => {
  const { x, y } = flowAt;
  return [
    { id: "f1", type: "frame", x: 40, y: 40, w: 520, h: 320, title: "Ideas", author: "user" },
    { id: "n1", type: "note", frameId: "f1", x: 24, y: 52, w: 150, h: 130, text: "Shorter onboarding", color: "yellow", author: "user" },
    { id: "n2", type: "note", frameId: "f1", x: 192, y: 52, w: 150, h: 130, text: "Weekly digest email", color: "green", author: "user" },
    { id: "n3", type: "note", frameId: "f1", x: 360, y: 52, w: 140, h: 130, text: "Keyboard shortcuts sheet", color: "blue", author: "user" },
    { id: "n4", type: "note", frameId: "f1", x: 108, y: 196, w: 150, h: 100, text: "Dark mode polish", color: "pink", author: "user" },
    { id: "s1", type: "shape", shape: "rect", x, y: y + 20, w: 150, h: 70, text: "Draft", author: "user" },
    { id: "s2", type: "shape", shape: "diamond", x: x + 200, y, w: 150, h: 110, text: "Approved?", author: "user" },
    { id: "s3", type: "shape", shape: "ellipse", x: x + 410, y: y + 20, w: 130, h: 70, text: "Ship", author: "user" },
    { id: "s4", type: "shape", shape: "rect", x: x + 200, y: y + 180, w: 150, h: 70, text: "Revise", author: "user" },
    { id: "p1", type: "pen", x, y: y + 312, w: 150, h: 14, points: [[0, 9], [14, 3], [30, 11], [46, 2], [62, 10], [78, 3], [94, 11], [110, 4], [126, 10], [150, 5]], author: "user" },
    { id: "t1", type: "text", x, y: y + 280, w: 340, h: 23, text: "Review flow for the next release", fontSize: 15, align: "left", author: "user" },
    { id: "c1", type: "connector", x: 0, y: 0, from: { id: "s1", side: "r" }, to: { id: "s2", side: "l" }, author: "user" },
    { id: "c2", type: "connector", x: 0, y: 0, from: { id: "s2", side: "r" }, to: { id: "s3", side: "l" }, label: "yes", author: "user" },
    { id: "c3", type: "connector", x: 0, y: 0, from: { id: "s2", side: "b" }, to: { id: "s4", side: "t" }, label: "no", author: "user" },
    { id: "c4", type: "connector", x: 0, y: 0, from: { id: "s4", side: "l" }, to: { id: "s1", side: "b" }, author: "user" },
  ] as BoardObject[];
};

/** The first demo: the flow sits to the right of the frame. */
export const demoDoc = (): BoardDoc => ({ objects: demoObjects({ x: 660, y: 50 }) });
/** The phone demo: the same board stacked, flow below the frame. */
export const demoDocStacked = (): BoardDoc => ({ objects: demoObjects({ x: 60, y: 450 }) });
