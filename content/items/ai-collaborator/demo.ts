/**
 * The "server half" of the AI Collaborator demos: scripted stand-ins for the calls your app would make to a model.
 * Each planner gets the action, the prompt, the selection and the document, and returns steps (or streams them).
 */
import type { AiPlanContext, AiPlanner, AiStep, AskContent, AskPanel, BoardDoc, BoardObject, BoardOp, NoteColor } from "@/components/ui/some-uiux/blocks/crm/ai-collaborator/index";
import { textOf, unionBox, boxOf, byId, overlaps } from "@/components/ui/some-uiux/blocks/crm/ai-collaborator/whiteboard/whiteboard-model";

/** Waits like a network call would; resolves early when the run is stopped. */
export function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => (clearTimeout(t), resolve()), { once: true });
  });
}

const note = (id: string, x: number, y: number, text: string, color: NoteColor, extra: Partial<BoardObject> = {}): BoardObject => ({ type: "note", id, x, y, w: 168, h: 112, text, color, ...extra }) as BoardObject;
const add = (object: BoardObject): BoardOp => ({ op: "add", object });

/** The onboarding board of the first two examples. */
export const ONBOARDING: BoardDoc = {
  objects: [
    note("seed-1", 80, 90, "Setup: a checklist of five steps", "yellow", { author: "human" }),
    note("seed-2", 300, 90, "Learn: a three minute tour", "blue", { author: "human" }),
    note("seed-3", 190, 250, "Setup: import data from a file", "yellow", { author: "human" }),
    note("seed-4", 410, 250, "Learn: sample project to explore", "blue", { author: "human" }),
  ],
};

const IDEAS: [string, NoteColor][] = [
  ["Welcome email with one clear next step", "yellow"],
  ["Empty states that explain what to do", "green"],
  ["Invite a teammate on day one", "pink"],
  ["Progress bar for the setup checklist", "blue"],
  ["Short video from the founder", "violet"],
  ["Celebrate the first finished project", "yellow"],
];

const notesOf = (doc: BoardDoc, ids: string[]) => doc.objects.filter((o) => o.type === "note" && (ids.length ? ids.includes(o.id) : true));
const readingOrder = (list: BoardObject[]) => [...list].sort((a, b) => Math.round((a as { y: number }).y / 60) - Math.round((b as { y: number }).y / 60) || (a as { x: number }).x - (b as { x: number }).x);

/** Ask: a handful of new notes in a grid under the board, then a link between two of them. */
const ask: AiPlanner = async function* ({ doc, signal }: AiPlanContext) {
  await wait(700, signal);
  const box = unionBox(doc.objects.map((o) => boxOf(o, byId(doc)))) ?? { x: 80, y: 90, w: 0, h: 0 };
  const x0 = box.x - 320;
  const y0 = box.y + box.h + 46;
  const made: string[] = [];
  for (let i = 0; i < IDEAS.length; i++) {
    const id = `idea-${Date.now().toString(36)}-${i}`;
    made.push(id);
    yield { say: "adding notes", ops: [add(note(id, x0 + (i % 3) * 190, y0 + Math.floor(i / 3) * 140, IDEAS[i][0], IDEAS[i][1]))] };
  }
  yield { say: "connecting", ops: [add({ type: "connector", id: `idea-link-${Date.now().toString(36)}`, x: 0, y: 0, from: { id: made[0] }, to: { id: made[2] }, route: "elbow", arrow: true })] };
};

/** Extend: three more notes beside the selection, linked from its first note. */
const extend: AiPlanner = async ({ doc, selection, signal }) => {
  await wait(600, signal);
  const picked = readingOrder(notesOf(doc, selection));
  if (!picked.length) return [];
  const map = byId(doc);
  const box = unionBox(picked.map((o) => boxOf(o, map)))!;
  const x = box.x + box.w + 42;
  const top = box.y + box.h / 2 - (3 * 112 + 2 * 28) / 2;
  const texts = ["A version for mobile first", "What a first week looks like", "How we measure it worked"];
  return texts.map((t, i): AiStep => {
    const id = `ext-${Date.now().toString(36)}-${i}`;
    return { say: "adding notes", ops: [add(note(id, x, top + i * 140, t, "green")), add({ type: "connector", id: `${id}-c`, x: 0, y: 0, from: { id: picked[0].id, side: "right" }, to: { id, side: "left" }, route: "elbow", arrow: true })] };
  });
};

/** Cluster: a frame per prefix ("Setup", "Learn") and the notes moved into them. */
const cluster: AiPlanner = async ({ doc, selection, signal }) => {
  await wait(600, signal);
  const picked = readingOrder(notesOf(doc, selection)) as Extract<BoardObject, { type: "note" }>[];
  if (!picked.length) return [];
  const groups = new Map<string, typeof picked>();
  for (const n of picked) {
    const name = n.text.includes(":") ? n.text.split(":")[0].trim() : "Ideas";
    groups.set(name, [...(groups.get(name) ?? []), n]);
  }
  const box = unionBox(picked.map((o) => boxOf(o, byId(doc))))!;
  return [...groups].map(([name, list], gi): AiStep => {
    const fx = box.x + gi * 256;
    const fy = box.y + box.h + 80;
    const fid = `cluster-${name.toLowerCase()}-${Date.now().toString(36)}`;
    const ops: BoardOp[] = [add({ type: "frame", id: fid, x: fx, y: fy, w: 216, h: 40 + list.length * 128 + 8, title: name })];
    list.forEach((n, i) => {
      ops.push({ op: "move", id: n.id, dx: fx + 24 - n.x, dy: fy + 40 + i * 128 - n.y }, { op: "reparent", id: n.id, frameId: fid });
    });
    return { say: `grouping ${name.toLowerCase()}`, ops };
  });
};

/** Summarise: one note that sums up the selection, linked from each of its notes. */
const summarise: AiPlanner = async ({ doc, selection, signal }) => {
  await wait(700, signal);
  const picked = notesOf(doc, selection) as Extract<BoardObject, { type: "note" }>[];
  if (!picked.length) return [];
  const topics = [...new Set(picked.map((n) => (n.text.includes(":") ? n.text.split(":")[0].trim().toLowerCase() : "")).filter(Boolean))];
  const box = unionBox(picked.map((o) => boxOf(o, byId(doc))))!;
  const id = `sum-${Date.now().toString(36)}`;
  const text = `Summary: ${picked.length} ideas${topics.length ? ` across ${topics.join(" and ")}` : ""}. Start with the checklist.`;
  return [
    { say: "writing the summary", ops: [add({ ...note(id, box.x + box.w + 42, box.y - 24, text, "violet") })] },
    { say: "connecting", ops: picked.map((n) => add({ type: "connector", id: `${id}-${n.id}`, x: 0, y: 0, from: { id: n.id }, to: { id }, route: "elbow", arrow: true })) },
  ];
};

/** Tidy: every note on a grid, aligned. */
const tidy: AiPlanner = async ({ doc, selection, signal }) => {
  await wait(400, signal);
  const picked = readingOrder(notesOf(doc, selection)) as Extract<BoardObject, { type: "note" }>[];
  if (!picked.length) return [];
  const box = unionBox(picked.map((o) => boxOf(o, byId(doc))))!;
  const cols = Math.ceil(Math.sqrt(picked.length));
  return [{ say: "tidying", ops: picked.map((n, i) => ({ op: "move" as const, id: n.id, dx: box.x + (i % cols) * (n.w + 24) - n.x, dy: box.y + Math.floor(i / cols) * (n.h + 24) - n.y })) }];
};

export const brainstormPlanners: Record<"ask" | "extend" | "cluster" | "summarise" | "tidy", AiPlanner> = { ask, extend, cluster, summarise, tidy };

// ---------------------------------------------------------------- Math tutor

export const TUTOR_LINES = ["3^2 + h^2 = 5^2", "9 + h^2 = 25", "h^2 = 16", "h = \\sqrt{16} = 4\\,\\text{m}"];

const tutorShape = (id: string, x: number, y: number, size: number): BoardObject => ({ type: "shape", id, shape: "ellipse", x, y, w: size, h: size, frameId: "tutor-diagram" });
const label = (id: string, x: number, y: number, text: string, align = "left"): BoardObject => ({ type: "text", id, x, y, w: 40, h: 20, text, size: 13, frameId: "tutor-diagram", ...(align === "center" ? { muted: false } : {}) });
const line = (id: string, from: { id: string; side: "top" | "bottom" | "left" | "right" }, to: { id: string; side: "top" | "bottom" | "left" | "right" }, text: string): BoardObject => ({ type: "connector", id, x: 0, y: 0, from, to, label: text, route: "straight", arrow: false, frameId: "tutor-diagram" });

/** Ask for a problem: the statement, what is given, a diagram, hints and an empty Solution frame. */
const tutorAsk: AiPlanner = async function* ({ signal }) {
  await wait(800, signal);
  yield {
    say: "writing the problem",
    ops: [
      add({ type: "frame", id: "tutor-problem", x: -288, y: -288, w: 420, h: 330, title: "Problem" }),
      add({ type: "text", id: "tutor-statement", x: -272, y: -244, w: 350, h: 41, text: "A 5 m ladder leans against a wall. Its foot is 3 m from the wall. How high up the wall does it reach?", size: 15, frameId: "tutor-problem" }),
    ],
  };
  yield {
    say: "listing what is given",
    ops: [
      add(note("tutor-g1", -272, -74, "Ladder length: 5 m", "yellow", { w: 120, h: 96, frameId: "tutor-problem" })),
      add(note("tutor-g2", -142, -74, "Foot to wall: 3 m", "yellow", { w: 120, h: 96, frameId: "tutor-problem" })),
      add(note("tutor-g3", -12, -74, "Find the height h", "blue", { w: 120, h: 96, frameId: "tutor-problem" })),
    ],
  };
  yield {
    say: "drawing the diagram",
    ops: [
      add({ type: "frame", id: "tutor-diagram", x: 172, y: -288, w: 300, h: 330, title: "Diagram" }),
      add(tutorShape("tutor-top", 387, -223, 10)),
      add(label("tutor-top-label", 404, -227, "top")),
      add(tutorShape("tutor-base", 387, -43, 10)),
      add(label("tutor-base-label", 372, -28, "base", "center")),
      add(tutorShape("tutor-foot", 217, -43, 10)),
      add(label("tutor-foot-label", 202, -28, "foot", "center")),
      add({ type: "shape", id: "tutor-base-right-angle", shape: "rect", x: 378, y: -52, w: 14, h: 14, frameId: "tutor-diagram" }),
      add(line("tutor-l1", { id: "tutor-foot", side: "right" }, { id: "tutor-base", side: "left" }, "3 m")),
      add(line("tutor-l2", { id: "tutor-base", side: "top" }, { id: "tutor-top", side: "bottom" }, "h")),
      add(line("tutor-l3", { id: "tutor-foot", side: "top" }, { id: "tutor-top", side: "left" }, "5 m")),
    ],
  };
  yield {
    say: "adding hints",
    ops: [
      add({ type: "frame", id: "tutor-hints", x: -288, y: 82, w: 420, h: 150, title: "Hints" }),
      add(note("tutor-h1", -272, 122, "Draw the right triangle", "green", { w: 120, h: 96, frameId: "tutor-hints" })),
      add(note("tutor-h2", -142, 122, "Which side is the longest?", "green", { w: 120, h: 96, frameId: "tutor-hints" })),
      add(note("tutor-h3", -12, 122, "Try a² + b² = c²", "green", { w: 120, h: 96, frameId: "tutor-hints" })),
    ],
  };
  yield {
    say: "leaving the solution empty",
    ops: [
      add({ type: "frame", id: "tutor-solution", x: 172, y: 82, w: 300, h: 280, title: "Solution" }),
      add(note("tutor-hidden", 188, 126, "Hidden. Work on it first, then ask for the next step.", "gray", { w: 268, h: 80, frameId: "tutor-solution" })),
    ],
  };
};

/** Show next step: the next worked line of the Solution frame. */
const tutorReveal: AiPlanner = async ({ doc, signal }) => {
  await wait(450, signal);
  const shown = doc.objects.filter((o) => /^tutor-s\d$/.test(o.id)).length;
  if (!doc.objects.some((o) => o.id === "tutor-solution") || shown >= TUTOR_LINES.length) return [];
  const ops: BoardOp[] = [];
  if (shown === 0) ops.push({ op: "remove", id: "tutor-hidden" });
  ops.push(add({ type: "math", id: `tutor-s${shown + 1}`, x: 188, y: 126 + shown * 58, w: 268, h: 50, src: TUTOR_LINES[shown], frameId: "tutor-solution" }));
  return [{ say: "working the next line", ops }];
};

const WHY: Record<string, string> = {
  "Draw the right triangle": "The wall stands straight up and the floor lies flat, so they meet at a right angle. The ladder is the slanted side.",
  "Which side is the longest?": "In a right triangle the longest side faces the right angle. Here that is the ladder, 5 m.",
  "Try a² + b² = c²": "The squares of the two short sides add up to the square of the longest side. Put 3 and h in for the short sides.",
  "Ladder length: 5 m": "The ladder is the slanted side of the triangle, the one that does not touch the floor or the wall.",
  "Foot to wall: 3 m": "This is the side along the floor, from the wall to where the foot of the ladder stands.",
  "Find the height h": "h is the side up the wall. It is the number the problem asks for.",
};

/** Explain: a note beside the selected note, linked to it. */
const tutorExplain: AiPlanner = async ({ doc, selection, signal }) => {
  await wait(600, signal);
  const target = doc.objects.find((o) => o.id === selection[0]);
  if (!target || target.type === "connector") return [];
  const map = byId(doc);
  const anchor = target.frameId ? (map.get(target.frameId) ?? target) : target;
  const ab = boxOf(anchor, map);
  const text = WHY[textOf(target)] ?? `This says: "${textOf(target)}". Check it against what the problem asks.`;
  const w = 200;
  const h = 120;
  const x = ab.x + ab.w + 24;
  let y = ab.y;
  const others = doc.objects.filter((o) => o.type !== "connector").map((o) => boxOf(o, map));
  for (let i = 0; i < 40 && others.some((b) => overlaps({ x, y, w, h }, b, 12)); i++) y += 24;
  const id = `explain-${Date.now().toString(36)}`;
  return [{ say: "explaining", ops: [add(note(id, x, y, text, "violet", { w, h })), add({ type: "connector", id: `${id}-c`, x: 0, y: 0, from: { id: target.id }, to: { id }, label: "why", route: "elbow", arrow: true, dashed: true })] }];
};

export const tutorPlanners = { ask: tutorAsk, reveal: tutorReveal, explain: tutorExplain };

// ---------------------------------------------------------------- Ask on the board

const EXPLAIN: AskPanel[] = [
  { title: "The idea", text: "The wall, the floor and the ladder make a right triangle. The ladder is the longest side.", link: "idea" },
  { title: "A worked step", text: "Put the two sides you know into the rule for right triangles.", math: "3^2 + h^2 = 5^2", link: "so" },
  { title: "Check", text: "The height has to be shorter than the ladder, so any answer of 5 m or more is wrong.", link: "check" },
];
const HINTS: AskPanel[] = [
  { title: "Hint 1", text: "Sketch the wall, the floor and the ladder. What shape do the three make?", link: "hint" },
  { title: "Hint 2", text: "The ladder is the longest side. Which rule links the three sides?", math: "a^2 + b^2 = c^2", link: "hint" },
  { title: "Hint 3", text: "Put the two known sides in the rule, then solve for h.", link: "hint" },
];
const STEPS: AskPanel[] = [
  { title: "Step 1", text: "Use the right triangle: wall, floor and ladder.", math: "a^2 + h^2 = c^2", link: "steps" },
  { title: "Step 2", text: "Square the known sides.", math: "9 + h^2 = 25", link: "then" },
  { title: "Step 3", text: "Subtract 9 from both sides.", math: "h^2 = 16", link: "then" },
  { title: "Step 4", text: "Take the positive root: the height is 4 m.", math: "h = 4\\,\\text{m}", link: "then" },
];

/** What a model would write for the ladder question; any other question gets a generic outline. */
export const askContent: AskContent = async ({ action, text, shown, signal }) => {
  await wait(600, signal);
  const ladder = /ladder/i.test(text);
  if (action === "explain") return ladder ? EXPLAIN : [{ title: "The idea", text: `Say what "${text.replace(/\?$/, "")}" asks for, then list what you already know.`, link: "idea" }];
  if (action === "answer") return [{ title: "Answer", text: ladder ? "The ladder reaches 4 m up the wall." : "Here is a short answer to your question.", math: ladder ? "h = \\sqrt{5^2 - 3^2} = 4\\,\\text{m}" : undefined, link: "answer" }];
  if (action === "hint") return HINTS.slice(shown, shown + 1);
  return ladder ? STEPS : [{ title: "Step 1", text: "Break the question into smaller parts.", link: "steps" }];
};
