"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { IDLE_CURSOR, IDLE_RUN, type AiActionId, type AiBoard, type AiChoreography, type AiCursorState, type AiPlanner, type AiRunState, type AiStep, type AiTool, type Point } from "./ai-model";
import { boxOf, byId, endAnchor, isConnector, newId, type BoardDoc, type BoardObject, type BoardOp } from "./whiteboard/whiteboard-model";

export interface UseAiCollaboratorOptions {
  board: AiBoard;
  planners: Partial<Record<AiActionId, AiPlanner>>;
  /** quick places each object where it belongs; tools works like a person (drag, caret, placeholder). Default quick. */
  choreography?: AiChoreography;
}

export interface AiRunInput {
  /** What the person typed. */
  prompt?: string;
  /** Overrides the board's selection. */
  selection?: string[];
}

export interface AiCollaborator {
  state: AiRunState;
  cursor: AiCursorState;
  run: (action: AiActionId, input?: AiRunInput) => Promise<void>;
  /** Halts at once; what was added stays. */
  stop: () => void;
  /** Takes the AI mark off what the run made. */
  keep: () => void;
  /** Takes back the whole run, one undo step. */
  undo: () => void;
  /** Closes the run bar and leaves the board as it is. */
  dismiss: () => void;
}

const TOOL_OF: Record<string, AiTool> = { note: "note", frame: "frame", text: "text", math: "math", image: "image", pen: "pen" };
const toolOf = (o: BoardObject): AiTool => (o.type === "shape" ? (o.shape === "rect" ? "rect" : o.shape) : o.type === "connector" ? "connector" : (TOOL_OF[o.type] ?? "select"));

/** Which field of an object holds the text the AI types. */
const typedField = (o: BoardObject): "text" | null => (o.type === "note" || o.type === "text" || (o.type === "shape" && o.text) ? "text" : null);

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
/** A move across the board takes 180 to 600ms by distance. */
const moveMs = (from: Point, to: Point) => clamp(180 + Math.hypot(to.x - from.x, to.y - from.y) * 0.5, 180, 600);
/** A drag takes 160 to 600ms by size, so a long board stays quick. */
const dragMs = (w: number, h: number) => clamp(160 + (w + h) * 0.9, 160, 600);

/**
 * Runs an action: it asks your planner for steps (an array, or an async stream) and plays each one on the board as the
 * AI: a cursor that moves to a spot, then the edit ops applied with author "ai" in ONE undo group, so Undo takes back
 * the whole run. Stop aborts the planner and the playback; what was added stays until the person undoes it.
 */
export function useAiCollaborator({ board, planners, choreography = "quick" }: UseAiCollaboratorOptions): AiCollaborator {
  const [state, setState] = useState<AiRunState>(IDLE_RUN);
  const [cursor, setCursor] = useState<AiCursorState>(IDLE_CURSOR);
  const boardRef = useRef(board);
  boardRef.current = board;
  const plannersRef = useRef(planners);
  plannersRef.current = planners;
  const modeRef = useRef(choreography);
  modeRef.current = choreography;
  const abort = useRef<AbortController | null>(null);
  const runGroup = useRef<string | null>(null);
  const touched = useRef(new Set<string>());
  const live = useRef(false);
  const cursorRef = useRef<AiCursorState>(IDLE_CURSOR);
  const counts = useRef({ added: 0, changed: 0 });

  const put = useCallback((patch: Partial<AiCursorState>) => {
    cursorRef.current = { ...cursorRef.current, ...patch };
    setCursor(cursorRef.current);
  }, []);

  useEffect(() => () => abort.current?.abort(), []);

  const run = useCallback(
    async (action: AiActionId, input: AiRunInput = {}) => {
      const planner = plannersRef.current[action];
      if (!planner || live.current) return;
      live.current = true;
      const ac = new AbortController();
      abort.current = ac;
      const { signal } = ac;
      const group = newId("ai-run");
      runGroup.current = group;
      touched.current = new Set();
      counts.current = { added: 0, changed: 0 };
      const madeIds = new Set<string>();
      const reduced = prefersReducedMotion();
      const tools = modeRef.current === "tools" && !reduced;
      const b = () => boardRef.current;

      const sleep = (ms: number) =>
        reduced || ms <= 0 || signal.aborted
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              const done = () => (clearTimeout(t), signal.removeEventListener("abort", done), resolve());
              const t = setTimeout(done, ms);
              signal.addEventListener("abort", done);
            });
      const frame = () => (reduced ? Promise.resolve() : new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
      const setSay = (say?: string) => {
        if (say === undefined) return;
        setState((s) => (s.status === "running" ? { ...s, say } : s));
        put({ status: say });
      };

      const apply = (ops: BoardOp[]) => {
        if (!ops.length || signal.aborted) return;
        const res = b().apply(ops, { groupId: group, author: "ai" });
        for (const id of res.touched) touched.current.add(id);
        for (const o of res.applied) {
          if (o.op === "add") {
            counts.current.added++;
            madeIds.add(o.object.id);
          } else if (!madeIds.has(o.id)) counts.current.changed++;
        }
        setState((s) => (s.status === "running" ? { ...s, added: counts.current.added, changed: counts.current.changed } : s));
      };

      const view = b().getView?.();
      const start: Point = view ? { x: view.x + view.w / 2, y: view.y + view.h / 3 } : { x: 0, y: 0 };
      setState({ status: "running", action, say: "thinking", added: 0, changed: 0 });
      cursorRef.current = { visible: true, x: start.x, y: start.y, ms: 0, status: "thinking" };
      setCursor(cursorRef.current);

      const docNow = (): BoardDoc => b().getDoc();
      /** Where a point or object id is, falling back to the first thing the ops touch. */
      const targetOf = (step: AiStep): Point | undefined => {
        const doc = docNow();
        if (typeof step.at === "string") {
          const o = byId(doc).get(step.at);
          return o ? { x: boxOf(o, byId(doc)).x, y: boxOf(o, byId(doc)).y } : undefined;
        }
        if (step.at) return step.at;
        const first = step.ops[0];
        return first ? opPoint(first, doc) : undefined;
      };
      const moveTo = async (p: Point, tool: AiTool = "select") => {
        const from = { x: cursorRef.current.x, y: cursorRef.current.y };
        b().reveal?.({ x: p.x - 80, y: p.y - 50, w: 200, h: 140 });
        const ms = reduced ? 0 : moveMs(from, p);
        put({ x: p.x, y: p.y, ms, tool, caret: false, visible: true });
        await sleep(ms);
      };

      const playAdd = async (op: Extract<BoardOp, { op: "add" }>) => {
        const o = op.object;
        const doc = docNow();
        if (isConnector(o)) {
          const map = byId(doc);
          const a = endAnchor(o.from, map, o.to);
          const z = endAnchor(o.to, map, o.from);
          await moveTo(a, "connector");
          const ms = dragMs(Math.abs(z.x - a.x), Math.abs(z.y - a.y));
          put({ line: { a, b: z, grow: false, ms } });
          await frame();
          put({ line: { a, b: z, grow: true, ms }, x: z.x, y: z.y, ms });
          await sleep(ms);
          apply([op]);
          put({ line: undefined });
          return;
        }
        const tool = toolOf(o);
        const box = { x: o.x, y: o.y, w: o.w, h: o.h };
        if (o.type === "math" || o.type === "image") {
          await moveTo({ x: box.x + box.w / 2, y: box.y + box.h / 2 }, tool);
          put({ placeholder: { box, kind: o.type } });
          await sleep(650);
          apply([op]);
          put({ placeholder: undefined });
          return;
        }
        const field = typedField(o);
        const full = field ? ((o as { text?: string }).text ?? "") : "";
        const empty = field ? ({ ...o, text: "" } as BoardObject) : o;
        const tiny = box.w * box.h < 1200;
        if ((o.type === "note" || o.type === "shape" || o.type === "frame") && !tiny) {
          await moveTo({ x: box.x, y: box.y }, tool);
          const ms = dragMs(box.w, box.h);
          put({ outline: { box, grow: false, ms } });
          await frame();
          put({ outline: { box, grow: true, ms }, x: box.x + box.w, y: box.y + box.h, ms });
          await sleep(ms);
          apply([{ ...op, object: empty }]);
          put({ outline: undefined });
        } else {
          await moveTo({ x: box.x, y: box.y }, tool);
          await sleep(120);
          apply([{ ...op, object: empty }]);
        }
        if (field && full && !signal.aborted) {
          put({ caret: true, x: box.x + 12, y: box.y + 18, ms: reduced ? 0 : 120 });
          const chunks = Math.min(full.length, 8);
          const per = clamp(1000 / chunks, 40, 140);
          for (let i = 1; i <= chunks && !signal.aborted; i++) {
            await sleep(per);
            apply([{ op: "update", id: o.id, patch: { text: full.slice(0, Math.ceil((full.length * i) / chunks)) } }]);
          }
          put({ caret: false });
        }
      };

      const play = async (step: AiStep) => {
        setSay(step.say);
        if (tools) {
          for (const op of step.ops) {
            if (signal.aborted) return;
            if (op.op === "add") await playAdd(op);
            else {
              const p = opPoint(op, docNow());
              if (p) await moveTo(p);
              apply([op]);
            }
          }
        } else {
          const p = targetOf(step);
          if (p) await moveTo(p);
          apply(step.ops);
        }
        await sleep(step.pace ?? 140);
      };

      try {
        const result = await planner({ action, prompt: input.prompt ?? "", selection: input.selection ?? b().getSelection?.() ?? [], doc: docNow(), view, signal });
        if (result && typeof result === "object" && Symbol.asyncIterator in result) {
          for await (const step of result as AsyncIterable<AiStep>) {
            if (signal.aborted) break;
            await play(step);
          }
        } else if (result) {
          for (const step of Array.isArray(result) ? result : [result]) {
            if (signal.aborted) break;
            await play(step);
          }
        }
        if (!signal.aborted) b().fit?.();
        put({ visible: false, outline: undefined, line: undefined, placeholder: undefined, caret: false, status: undefined });
        setState((s) => ({ ...s, status: signal.aborted ? "stopped" : "done" }));
      } catch (err) {
        put({ visible: false, outline: undefined, line: undefined, placeholder: undefined, caret: false });
        setState((s) => (signal.aborted ? { ...s, status: "stopped" } : { ...s, status: "error", error: err instanceof Error ? err.message : "The plan failed" }));
      } finally {
        live.current = false;
      }
    },
    [put],
  );

  const stop = useCallback(() => {
    abort.current?.abort();
    put({ visible: false, outline: undefined, line: undefined, placeholder: undefined, caret: false });
    setState((s) => (s.status === "running" ? { ...s, status: "stopped" } : s));
  }, [put]);

  const reset = useCallback(() => {
    setState(IDLE_RUN);
    runGroup.current = null;
    touched.current = new Set();
  }, []);

  const keep = useCallback(() => {
    const doc = boardRef.current.getDoc();
    const ops: BoardOp[] = doc.objects.filter((o) => touched.current.has(o.id) && o.ai).map((o) => ({ op: "update", id: o.id, patch: { ai: false } }));
    if (ops.length) boardRef.current.apply(ops, { groupId: `keep-${runGroup.current}`, author: "human", record: false });
    reset();
  }, [reset]);

  const undo = useCallback(() => {
    abort.current?.abort();
    if (runGroup.current) boardRef.current.undoGroup(runGroup.current);
    reset();
  }, [reset]);

  return { state, cursor, run, stop, keep, undo, dismiss: reset };
}

/** The point an op acts at: a new object's top left, an existing object's top left. */
function opPoint(op: BoardOp, doc: BoardDoc): Point | undefined {
  const map = byId(doc);
  if (op.op === "add") {
    const o = op.object;
    if (isConnector(o)) return endAnchor(o.from, map, o.to);
    return { x: o.x, y: o.y };
  }
  const o = map.get(op.id);
  if (!o) return undefined;
  const b = boxOf(o, map);
  return { x: b.x, y: b.y };
}

