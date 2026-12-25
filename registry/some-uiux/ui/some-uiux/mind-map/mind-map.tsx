"use client";
/** @registry name="mind-map" type="ui" title="Mind Map" description="Ideas as a tree that lays itself out: Enter adds a sibling, Tab a child, typing renames, Delete removes with undo. Fold a branch, drag it to another parent, pan, zoom and fit, on both sides or one; an indented list editor on a phone; indented text in and out." */

/**
 * MindMap: one middle idea with branches. It is an ARIA tree with a roving tab stop, drawn on the kit's canvas; under
 * 640px it is the same tree as an indented list. Every edit makes a new tree and hands it to `onChange`. Sizes are read
 * from the page, so ideas of any length lay out right in any font.
 *
 * Tab only adds an idea while somebody is at work in the map (after a click or a key other than Tab), and Escape ends
 * that, so a person who tabs through the page never gets stuck here.
 */

import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { CanvasGrid, trackPointer, useElementSize, usePanZoom, ZoomControls } from "@/components/ui/some-uiux/canvas-kit/use-canvas";
import { boundsOf, fitView, screenToWorld, zoomAt, type View } from "@/components/ui/some-uiux/canvas-kit/viewport";
import { fieldClass } from "@/components/ui/some-uiux/input";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Popover } from "@/components/ui/some-uiux/popover";
import {
  above,
  dropAt,
  FALLBACK,
  findNode,
  freshIds,
  fromOutline,
  indexMind,
  insertNodes,
  keepFolds,
  layoutMind,
  mindPath,
  moveNode,
  neighbour,
  pinSides,
  removeNode,
  toOutline,
  updateNode,
  visibleMind,
  type Box,
  type MindDrop,
  type MindEdge,
  type MindNode,
  type MindSide,
} from "./mind-map-utils";

export * from "./mind-map-utils";

export interface MindMapProps {
  /** The middle idea with everything under it. Give it together with `onChange` to keep the map yourself. */
  value?: MindNode;
  /** The map to start with when it keeps itself. It may arrive later, as long as nobody has edited yet. */
  defaultValue?: MindNode;
  /** Every edit, with the whole new tree. Folding a branch counts too. */
  onChange?: (map: MindNode) => void;
  /** Names the map for screen readers. */
  label: string;
  /** "both" (default) shares the main branches out left and right; "right" keeps them on one side. */
  sides?: "both" | "right";
  /** "auto" (default) draws the map from 640px and the list below. */
  view?: "auto" | "map" | "list";
  /** Look, fold and zoom only. */
  readOnly?: boolean;
  /** Height in px. Default 560. */
  height?: number;
  /** The idea somebody moved to. */
  onSelect?: (node: MindNode) => void;
  /** Shown in an idea without text. Default "Main idea" and "New idea". */
  placeholders?: { root?: string; idea?: string };
  className?: string;
}

const LIST_BELOW = 640;
/** Far enough out for a few hundred ideas. */
const MIN_K = 0.1;
const EMPTY: MindNode = { id: "root", text: "" };
const HUES = ["var(--chart-1)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-2)"];
const glideCss = `${MOTION.glide}ms ${EASE.glide}`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const clean = (t: string) => t.replace(/\s+/g, " ").trim();
const NO_SIZES: ReadonlyMap<string, { w: number; h: number }> = new Map();

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const icons = {
  under: <path d="M2.5 4h5M4.5 4v6.5a1 1 0 0 0 1 1h2M11.5 8.75v5.5M8.75 11.5h5.5" />,
  beside: <path d="M2.5 4.5h7M2.5 11.5h4M11.5 8.75v5.5M8.75 11.5h5.5" />,
  remove: <path d="M3 4.5h10M6.5 4.25V3h3v1.25M4.25 4.5l.6 8a1 1 0 0 0 1 .9h4.3a1 1 0 0 0 1-.9l.6-8M6.75 7v3.75M9.25 7v3.75" />,
  undo: <path d="M5.5 3 2.75 5.75 5.5 8.5M3 5.75h6.25a3.75 3.75 0 0 1 0 7.5H6" />,
  redo: <path d="m10.5 3 2.75 2.75L10.5 8.5M13 5.75H6.75a3.75 3.75 0 0 0 0 7.5H10" />,
  text: <path d="M3 4h10M5.5 8H13M5.5 12H13" />,
  keys: <path d="M2.5 4.5h11a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1ZM4.5 7h.01M7 7h.01M9.5 7h.01M12 7h.01M5.5 9.25h5" />,
  out: <path d="M13 4H7.5M13 8H7.5M13 12H3M5 4 3 6l2 2" />,
  in: <path d="M13 4H7.5M13 8H7.5M13 12H3M3 4l2 2-2 2" />,
  up: <path d="M8 12.5v-9M4.25 7.25 8 3.5l3.75 3.75" />,
  down: <path d="M8 3.5v9M4.25 8.75 8 12.5l3.75-3.75" />,
} satisfies Record<string, ReactNode>;
const Icon = ({ of }: { of: keyof typeof icons }) => <svg {...S}>{icons[of]}</svg>;

interface Adding {
  id: string;
  parent: string;
  at: number;
  side?: MindSide;
  /** Where focus goes back to when nothing is typed. */
  from: string;
}

export function MindMap({ value, defaultValue, onChange, label, sides = "both", view = "auto", readOnly = false, height = 560, onSelect, placeholders, className }: MindMapProps) {
  const both = sides === "both";
  const hintId = useId();
  const [own, setOwn] = useState<MindNode | null>(null);
  const tree = value ?? own ?? defaultValue ?? EMPTY;

  /* ── History: only for the tree this component made last. One that comes from the page starts afresh. ── */
  const [history, setHistory] = useState<{ past: MindNode[]; future: MindNode[]; at: MindNode }>({ past: [], future: [], at: tree });
  /** Goes up when a map arrives that has to be framed again. */
  const [arrival, setArrival] = useState(0);
  if (history.at !== tree) {
    setHistory({ past: [], future: [], at: tree });
    if (history.at.id !== tree.id || !history.at.children?.length) setArrival((n) => n + 1);
  }

  const [adding, setAdding] = useState<Adding | null>(null);
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null);
  const shown = useMemo(() => (adding && findNode(tree, adding.parent) ? insertNodes(tree, adding.parent, [{ id: adding.id, text: "", side: adding.side }], adding.at) : tree), [tree, adding]);
  const index = useMemo(() => indexMind(shown, both), [shown, both]);
  /** A colour stays with its branch when others come, go or change places. */
  const [hues, setHues] = useState<ReadonlyMap<string, number>>(new Map());
  const uncoloured = (shown.children ?? []).filter((c) => !hues.has(c.id));
  if (uncoloured.length) setHues(new Map([...hues, ...uncoloured.map((c, i) => [c.id, hues.size + i] as const)]));
  const visible = useMemo(() => visibleMind(shown), [shown]);
  // The page may take away the idea somebody is writing in, or the one it would go under.
  if (edit && !visible.includes(edit.id)) {
    setEdit(null);
    setAdding(null);
  }
  const [stop, setStop] = useState(tree.id);
  const current = visible.includes(stop) ? stop : (above(index, stop).find((id) => visible.includes(id)) ?? shown.id);
  const [cut, setCut] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(t);
  }, [notice]);

  /* ── Sizes, read from the page ── */
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const size = useElementSize(box);
  const list = view === "list" || (view === "auto" && size.w > 0 && size.w < LIST_BELOW);
  const [sizes, setSizes] = useState(NO_SIZES);
  const [fonts, setFonts] = useState(0);
  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => live && setFonts((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);
  const draft = edit?.text;
  useLayoutEffect(() => {
    if (list || !size.w) return;
    const next = new Map<string, { w: number; h: number }>();
    let same = true;
    for (const el of world.current?.querySelectorAll<HTMLElement>("[data-mind-node]") ?? []) {
      const id = el.dataset.mindNode!;
      const now = { w: el.offsetWidth, h: el.offsetHeight };
      const was = sizes.get(id);
      if (was && was.w === now.w && was.h === now.h) next.set(id, was);
      else {
        next.set(id, now);
        same = false;
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the layout needs the real sizes before the first paint
    if (!same) setSizes((old) => new Map([...old, ...next]));
    // The sizes themselves are what this reads and writes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, draft, list, size.w > 0, fonts]);
  const { boxes, edges } = useMemo(() => layoutMind(shown, sizes, both), [shown, sizes, both]);
  const measured = visible.every((id) => sizes.has(id));

  /* ── Camera ── */
  const [cam, setCam] = useState<View>({ x: 0, y: 0, k: 1 });
  const [gliding, setGliding] = useState(false);
  /** Freezes a glide where it is drawn, so the hand takes over without a jump. */
  const grab = () => {
    if (!gliding || !world.current) return;
    const m = new DOMMatrixReadOnly(getComputedStyle(world.current).transform);
    setCam({ x: m.m41, y: m.m42, k: m.a || 1 });
    setGliding(false);
  };
  const moveTo = (v: View) => {
    setGliding(true);
    setCam(v);
  };
  const { panning, handlers } = usePanZoom(box, {
    view: cam,
    setView: useCallback((update: (v: View) => View) => {
      setGliding(false);
      setCam(update);
    }, []),
    enabled: !list,
    minK: MIN_K,
    ignore: "[data-canvas-ui],[data-mind-node]",
  });
  const fit = () => fitView(boundsOf([...boxes.values()]), size, { t: 32, r: 36, b: 64, l: 36 }, 1, MIN_K);
  const [framed, setFramed] = useState(-1);
  // Once for every map that arrives, as soon as its ideas have a size.
  useLayoutEffect(() => {
    if (list || !size.w || !measured || framed === arrival) return;
    const v = fit();
    const middle = boxes.get(shown.id)!;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- before the first paint
    setFramed(arrival);
    // Too small to read when it all fits: start at the middle.
    setCam(v.k >= 0.6 ? v : { k: 0.8, x: size.w / 2, y: size.h / 2 - (middle.y + middle.h / 2) * 0.8 });
    // `framed` stops it from running again; the rest is read as it is at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, size.w, measured, arrival, framed]);
  const reveal = (b: Box | undefined) => {
    if (!b || list) return;
    const over = (from: number, len: number, room: number, foot: number) => (from < 20 ? 20 - from : from + len > room - foot ? Math.max(20 - from, room - foot - from - len) : 0);
    setCam((v) => {
      const dx = over(b.x * v.k + v.x, b.w * v.k, size.w, 20);
      const dy = over(b.y * v.k + v.y, b.h * v.k, size.h, 60);
      if (!dx && !dy) return v;
      setGliding(true);
      return { ...v, x: v.x + dx, y: v.y + dy };
    });
  };

  /* ── Focus ── */
  const focusId = useRef<string | null>(null);
  const [, wake] = useState(0);
  const focus = (id: string) => {
    focusId.current = id;
    setStop(id);
    wake((n) => n + 1);
  };
  // After the next render: the idea may have just been made, moved or unfolded.
  useLayoutEffect(() => {
    const id = focusId.current;
    if (!id) return;
    focusId.current = null;
    box.current?.querySelector<HTMLElement>(`[data-mind-node="${CSS.escape(id)}"]`)?.focus({ preventScroll: !list });
    reveal(boxes.get(id));
  });
  // The idea being written stays in view while it grows.
  const editBox = edit ? boxes.get(edit.id) : undefined;
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- moves with the layout of this same render
    if (editBox) reveal(editBox);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editBox?.x, editBox?.y, editBox?.w, editBox?.h]);
  /** Somebody is at work here: Tab means a new idea. */
  const working = useRef(false);
  const select = (id: string) => {
    setStop(id);
    const n = index.get(id)?.node;
    if (n && id !== current) onSelect?.(n);
  };

  /* ── Edits ── */
  const apply = (next: MindNode, track = true) => {
    if (next === tree) return;
    setHistory((h) => (track ? { past: [...h.past.slice(-99), tree], future: [], at: next } : { ...h, at: next }));
    if (value === undefined) setOwn(next);
    onChange?.(next);
  };
  const travel = (back: boolean, toMap = false) => {
    const from = back ? history.past : history.future;
    const target = from[from.length - 1];
    if (!target) return;
    const next = keepFolds(target, index);
    const rest = from.slice(0, -1);
    setHistory(back ? { past: rest, future: [...history.future, tree], at: next } : { past: [...history.past, tree], future: rest, at: next });
    if (value === undefined) setOwn(next);
    onChange?.(next);
    setNotice(null);
    setCut(null);
    setSaid(back ? "Undone" : "Done again");
    // Back to the idea the step was about: the first one the older map does not share.
    const after = indexMind(next, both);
    const changed = [...after.values()].find((e) => !index.has(e.node.id)) ?? [...after.values()].find((e) => index.get(e.node.id)?.node.text !== e.node.text);
    const at = changed?.node.id ?? (after.has(current) ? current : (above(index, current).find((id) => after.has(id)) ?? next.id));
    // The button that was pressed may be about to go, or to switch off.
    if (toMap || !rest.length || box.current?.contains(document.activeElement)) focus(at);
    else setStop(at);
  };
  const startAdd = (from: MindNode, near: string, how: "under" | "beside") => {
    const at = indexMind(from, both);
    const e = at.get(near);
    if (!e || readOnly) return;
    const under = how === "under" || e.depth === 0;
    const parent = under ? near : e.parent!;
    let side = !under && e.depth === 1 && both ? e.side : undefined;
    if (under && e.depth === 0 && both) {
      // The side with less on it.
      const load = { left: 0, right: 0 };
      for (const m of at.values()) if (m.depth === 1) load[m.side] += m.below + 1;
      side = load.left < load.right ? "left" : "right";
    }
    const id = freshIds(at)();
    working.current = true;
    // The keyboard of a phone only opens when the field gets focus inside the press itself.
    flushSync(() => {
      setAdding({ id, parent, at: under ? (e.node.children?.length ?? 0) : e.at + 1, side, from: near });
      setEdit({ id, text: "" });
      setStop(id);
    });
  };
  const startEdit = (id: string) => {
    const n = index.get(id)?.node;
    if (!n || readOnly) return;
    working.current = true;
    flushSync(() => {
      setStop(id);
      setEdit({ id, text: n.text });
    });
  };
  const editing = useRef(edit);
  useLayoutEffect(() => {
    editing.current = edit;
  });
  const endEdit = (how: "enter" | "tab" | "blur" | "escape") => {
    const e = editing.current;
    if (!e) return;
    editing.current = null;
    const text = clean(e.text);
    setEdit(null);
    let next = tree;
    let at = e.id;
    if (adding) {
      setAdding(null);
      if (how === "escape" || !text) at = adding.from;
      else next = insertNodes(pinSides(tree, both), adding.parent, [{ id: adding.id, text, ...(adding.side ? { side: adding.side } : {}) }], adding.at);
    } else if (how !== "escape" && text && text !== findNode(tree, e.id)?.text) next = updateNode(tree, e.id, (n) => ({ ...n, text }));
    apply(next);
    if (how === "blur") return setStop(at);
    // The tree it starts from is not on screen yet, so it is handed over.
    if (how === "tab" && text) return startAdd(next, at, "under");
    // In the list, Enter goes on to the next line, until one is left empty.
    if (how === "enter" && list && text) return startAdd(next, at, "beside");
    focus(at);
  };

  const remove = (id: string) => {
    const e = index.get(id);
    if (!e || readOnly || e.depth === 0) return;
    const kids = index.get(e.parent!)!.node.children!;
    const next = kids[e.at + 1] ?? kids[e.at - 1];
    apply(removeNode(pinSides(tree, both), id));
    const text = `Removed “${e.node.text || "idea"}”${e.below ? ` and ${plural(e.below, "idea", "ideas")} under it` : ""}`;
    setNotice(text);
    setSaid(text);
    if (cut === id) setCut(null);
    focus(next?.id ?? e.parent!);
  };
  const setFold = (id: string, folded: boolean) => {
    if (!index.get(id)?.node.children?.length || adding) return;
    const next = updateNode(tree, id, (n) => ({ ...n, folded: folded || undefined }));
    if (!list) {
      // The idea that was pressed stays where it is.
      const a = boxes.get(id)!;
      const b = layoutMind(next, sizes, both).boxes.get(id)!;
      moveTo({ ...cam, x: cam.x + (a.x - b.x) * cam.k, y: cam.y + (a.y - b.y) * cam.k });
    }
    apply(next, false);
    focus(id);
  };
  const move = (id: string, to: MindDrop) => {
    const from = pinSides(tree, both);
    const next = moveNode(from, id, to);
    if (next === from || readOnly) return;
    apply(next);
    const under = index.get(to.parent)?.node.text;
    setSaid(index.get(id)?.parent === to.parent ? "Moved" : `Moved under “${under}”`);
    focus(id);
  };
  /** One step with the keyboard or a button. */
  const step = (id: string, way: "up" | "down" | "in" | "out"): MindDrop | null => {
    const e = index.get(id);
    if (!e || e.depth === 0) return null;
    const parent = index.get(e.parent!)!;
    const kids = parent.node.children!;
    // On the map the one above is the one above on the same side; the list has no sides.
    const peers = kids.map((c, i) => ({ id: c.id, i })).filter((c) => list || index.get(c.id)!.side === e.side || e.depth > 1);
    const here = peers.findIndex((c) => c.id === id);
    if (way === "up" || way === "down") {
      const other = peers[here + (way === "up" ? -1 : 1)];
      return other ? { parent: parent.node.id, at: way === "up" ? other.i : other.i + 1, side: e.depth === 1 && both ? e.side : undefined } : null;
    }
    if (way === "in") {
      const before = peers[here - 1];
      return before ? { parent: before.id, at: index.get(before.id)!.node.children?.length ?? 0 } : null;
    }
    if (e.depth === 1) return null;
    return { parent: parent.parent!, at: parent.at + 1, side: parent.depth === 1 && both ? parent.side : undefined };
  };
  const go = (id: string, way: "up" | "down" | "in" | "out") => {
    const to = step(id, way);
    if (to) move(id, to);
  };

  /* ── Keyboard ── */
  const onTreeKey = (e: KeyboardEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-mind-node]")?.dataset.mindNode;
    const entry = id ? index.get(id) : undefined;
    if (!id || !entry || edit || e.nativeEvent.isComposing) return;
    const mod = e.metaKey || e.ctrlKey;
    // The list is indented from the right on a page that reads that way; the map keeps its sides.
    const mirrored = list && getComputedStyle(e.currentTarget).direction === "rtl";
    const arrow = e.key === "ArrowUp" || e.key === "ArrowDown" ? e.key : e.key === "ArrowLeft" || e.key === "ArrowRight" ? (mirrored === (e.key === "ArrowLeft") ? "ArrowRight" : "ArrowLeft") : null;
    const to = (next: string | null | undefined) => {
      if (!next) return;
      select(next);
      focus(next);
    };
    if (e.key === "Tab") {
      if (!working.current || readOnly || e.shiftKey || mod || e.altKey) return;
      e.preventDefault();
      startAdd(tree, id, "under");
      return;
    }
    if (mod && !e.altKey && (e.key === "z" || e.key === "Z")) travel(!e.shiftKey);
    else if (mod && !e.altKey && e.key === "y") travel(false);
    else if (mod) return;
    else if (e.altKey && arrow) {
      if (readOnly) return;
      if (arrow === "ArrowUp") go(id, "up");
      else if (arrow === "ArrowDown") go(id, "down");
      else {
        const outwards = list ? arrow === "ArrowRight" : (arrow === "ArrowRight") === (entry.side === "right");
        if (outwards) go(id, "in");
        else if (entry.depth === 1 && both && !list) move(id, { parent: entry.parent!, at: entry.at, side: entry.side === "right" ? "left" : "right" });
        else go(id, "out");
      }
    } else if (e.altKey) return;
    else if (arrow && list) {
      const at = visible.indexOf(id);
      if (arrow === "ArrowDown") to(visible[at + 1]);
      else if (arrow === "ArrowUp") to(visible[at - 1]);
      else if (arrow === "ArrowRight") {
        if (entry.node.folded) setFold(id, false);
        else to(entry.node.children?.[0]?.id);
      } else if (entry.node.children?.length && !entry.node.folded && entry.depth > 0) setFold(id, true);
      else to(entry.parent);
    } else if (arrow) {
      const outwards = entry.depth > 0 && (arrow === "ArrowRight") === (entry.side === "right") && arrow !== "ArrowUp" && arrow !== "ArrowDown";
      if (outwards && entry.node.folded) setFold(id, false);
      else to(neighbour(index, boxes, id, arrow));
    } else if (e.key === "Home") to(visible[0]);
    else if (e.key === "End") to(visible[visible.length - 1]);
    else if (e.key === " ") setFold(id, !entry.node.folded);
    else if (e.key === "Escape") {
      setCut(null);
      if (working.current) setSaid("Tab leaves the map now");
      working.current = false;
      e.preventDefault();
      return;
    } else if (readOnly) return;
    else if (e.key === "Enter") startAdd(tree, id, "beside");
    else if (e.key === "F2") startEdit(id);
    else if (e.key === "Delete" || e.key === "Backspace") {
      // A key that is held down must not eat its way through the map.
      if (!e.repeat) remove(id);
    }
    else if (e.key.length === 1 || e.key === "Process" || e.keyCode === 229) {
      // The key itself lands in the field, over the old text, so any keyboard and any language works.
      startEdit(id);
      return;
    } else return;
    working.current = true;
    e.preventDefault();
  };

  // Safari switches its copy, cut and paste commands off where no text is selected, unless these are answered.
  useEffect(() => {
    const el = world.current;
    const allow = (e: Event) => !(e.target as Element).closest("textarea") && e.preventDefault();
    const names = ["beforecopy", "beforecut", "beforepaste"];
    names.forEach((n) => el?.addEventListener(n, allow));
    return () => names.forEach((n) => el?.removeEventListener(n, allow));
  }, []);
  const onCopy = (e: ClipboardEvent, away: boolean) => {
    if (edit) return;
    const n = index.get(current)?.node;
    if (!n) return;
    e.preventDefault();
    e.clipboardData.setData("text/plain", toOutline(n));
    const cutting = away && !readOnly && current !== tree.id;
    setCut(cutting ? current : null);
    setSaid(cutting ? `Cut “${n.text}”. Paste it on another idea` : `Copied “${n.text}”`);
  };
  const onPaste = (e: ClipboardEvent) => {
    if (edit || readOnly) return;
    const text = e.clipboardData.getData("text/plain");
    if (!clean(text)) return;
    e.preventDefault();
    const moving = cut ? findNode(tree, cut) : undefined;
    if (moving && toOutline(moving) === text) {
      move(moving.id, { parent: current, at: index.get(current)!.node.children?.length ?? 0 });
      setCut(null);
      return;
    }
    const nodes = fromOutline(text, freshIds(index));
    apply(insertNodes(pinSides(tree, both), current, nodes));
    setSaid(`Added ${plural(nodes.reduce((n, x) => n + toOutline(x).split("\n").length, 0), "idea", "ideas")}`);
    if (nodes[0]) focus(nodes[0].id);
  };

  /* ── Pointer ── */
  const dragged = useRef(false);
  const ghost = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; to: ReturnType<typeof dropAt> } | null>(null);
  const live = useRef({ cam, index, boxes, current, list, move, setFold, select, startEdit, readOnly, folded: (id: string) => !!index.get(id)?.node.folded });
  useLayoutEffect(() => {
    live.current = { cam, index, boxes, current, list, move, setFold, select, startEdit, readOnly, folded: (id) => !!index.get(id)?.node.folded };
  });
  const endDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => endDrag.current?.(), []);
  const onNodeDown = (e: PointerEvent) => {
    const id = (e.target as Element).closest<HTMLElement>("[data-mind-node]")?.dataset.mindNode;
    if (!id || e.button !== 0 || edit?.id === id) return;
    working.current = true;
    dragged.current = false;
    // A finger moves the map, except on the idea that is already picked. The middle idea always moves the map.
    const pans = readOnly || id === tree.id || (e.pointerType === "touch" && id !== current) || !!adding;
    const start = { x: e.clientX, y: e.clientY };
    let last = start;
    let to: ReturnType<typeof dropAt> = null;
    let raf = 0;
    const follow = () => {
      const r = box.current!.getBoundingClientRect();
      const [x, y] = [last.x - r.left, last.y - r.top];
      if (ghost.current) ghost.current.style.transform = `translate(${x + 14}px, ${y + 10}px)`;
      // Near an edge the map comes along.
      const edge = (p: number, len: number) => (p < 36 ? 36 - p : p > len - 36 ? len - 36 - p : 0) * 0.25;
      const [dx, dy] = [edge(x, r.width), edge(y, r.height)];
      if (dx || dy) setCam((v) => ({ ...v, x: v.x + Math.max(-12, Math.min(12, dx)), y: v.y + Math.max(-12, Math.min(12, dy)) }));
      const w = screenToWorld(live.current.cam, x, y);
      const next = dropAt(live.current.index, live.current.boxes, id, w.x, w.y);
      if (next?.over !== to?.over || next?.where !== to?.where || next?.side !== to?.side) {
        to = next;
        setDrag({ id, to });
      }
      raf = requestAnimationFrame(follow);
    };
    const finish = (drop: boolean) => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onEscape, true);
      endDrag.current = null;
      setDrag(null);
      if (drop && to) live.current.move(id, to);
      // The click of this press comes first; one without a press, from a screen reader, must not be mistaken for its end.
      setTimeout(() => (dragged.current = false));
    };
    const onEscape = (k: globalThis.KeyboardEvent) => {
      if (k.key !== "Escape" || !raf) return;
      k.preventDefault();
      k.stopPropagation();
      untrack();
      finish(false);
    };
    const untrack = trackPointer(
      e,
      (x, y) => {
        if (!dragged.current && Math.hypot(x - start.x, y - start.y) < 5) return;
        if (!dragged.current) {
          dragged.current = true;
          setGliding(false);
          if (!pans) {
            select(id);
            setDrag({ id, to: null });
            raf = requestAnimationFrame(follow);
          }
        }
        const [dx, dy] = [x - last.x, y - last.y];
        last = { x, y };
        if (pans) setCam((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
      },
      (_x, _y, _ev, cancelled) => finish(!cancelled),
    );
    window.addEventListener("keydown", onEscape, true);
    endDrag.current = () => {
      untrack();
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onEscape, true);
    };
  };
  /** The idea that was picked when the press began. Focus moves before the click, so by then it is too late to ask. */
  const picked = useRef<string | null>(null);
  const [press] = useState(() => (id: string, what: "fold" | "pick" | "edit") => {
    if (dragged.current) return;
    const a = live.current;
    const again = a.list && picked.current === id;
    picked.current = null;
    if (what === "fold") a.setFold(id, !a.folded(id));
    else if (what === "edit" || again) a.startEdit(id);
    else a.select(id);
  });
  const [write] = useState(() => (text: string) => setEdit((e) => e && { ...e, text }));
  const finishEdit = useRef(endEdit);
  useLayoutEffect(() => {
    finishEdit.current = endEdit;
  });
  const [done] = useState(() => (how: "enter" | "tab" | "blur" | "escape") => finishEdit.current(how));

  const entry = index.get(current)!;
  const total = index.size - 1 - (adding ? 1 : 0);
  const bin = <Button variant="ghost" size={list ? "lg" : "md"} icon={<Icon of="remove" />} aria-label="Remove idea" title="Remove idea" disabled={entry.depth === 0 || !!adding} onClick={() => remove(current)} />;
  const steps = { out: step(current, "out"), in: step(current, "in"), up: step(current, "up"), down: step(current, "down") };
  const moving = drag ? new Set([drag.id, ...visible.filter((id) => above(index, id).includes(drag.id))]) : null;
  const hueOf = (branch: number) => HUES[(hues.get(shown.children?.[branch]?.id ?? "") ?? branch) % HUES.length]!;
  const colours = (shown.children ?? []).map((_, i) => hueOf(i)).join(" ");
  const holder = (depth: number) => (depth === 0 ? (placeholders?.root ?? "Main idea") : (placeholders?.idea ?? "New idea"));

  const items = visible.map((id) => {
    const e = index.get(id)!;
    const b = boxes.get(id) ?? { x: 0, y: 0, ...FALLBACK };
    const p = e.parent ? boxes.get(e.parent) : undefined;
    return (
      <Idea
        key={`${list}-${id}`}
        id={id}
        text={edit?.id === id ? edit.text : e.node.text}
        placeholder={holder(e.depth)}
        editing={edit?.id === id}
        list={list}
        x={b.x}
        y={b.y}
        fromX={p ? (e.side === "right" ? p.x + p.w - b.w / 2 : p.x - b.w / 2) : b.x}
        fromY={p ? p.y + p.h / 2 - b.h / 2 : b.y}
        still={framed !== arrival}
        depth={e.depth}
        place={e.at + 1}
        siblings={e.parent ? index.get(e.parent)!.node.children!.length : 1}
        side={e.side}
        hue={e.branch < 0 ? undefined : hueOf(e.branch)}
        kids={e.node.children?.length ?? 0}
        below={e.below}
        folded={!!e.node.folded}
        current={current === id}
        faded={!!moving?.has(id) || (!!cut && (cut === id || above(index, id).includes(cut)))}
        drop={drag?.to?.over === id ? drag.to.where : undefined}
        describedBy={hintId}
        press={press}
        write={write}
        done={done}
      />
    );
  });

  return (
    <section data-slot="mind-map" aria-label={label} className={cn("@container flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <div className="flex flex-wrap items-center gap-1.5 border-b p-2.5">
        {!readOnly && (
          <>
            <Button variant="secondary" icon={<Icon of="under" />} onClick={() => startAdd(tree, current, "under")}>
              Under
            </Button>
            <Button variant="secondary" icon={<Icon of="beside" />} disabled={entry.depth === 0} onClick={() => startAdd(tree, current, "beside")}>
              Beside
            </Button>
            {!list && bin}
          </>
        )}
        <p className="ms-auto px-1.5 text-[12.5px] text-muted-foreground tabular-nums @max-md:hidden">{plural(total, "idea", "ideas")}</p>
        <div className="flex items-center gap-0.5 @max-md:ms-auto">
          {!readOnly && (
            <>
              <Button variant="ghost" icon={<Icon of="undo" />} aria-label="Undo" title="Undo" disabled={!history.past.length} onClick={() => travel(true)} />
              <Button variant="ghost" icon={<Icon of="redo" />} aria-label="Redo" title="Redo" disabled={!history.future.length} onClick={() => travel(false)} />
            </>
          )}
          {!list && !readOnly && (
            <Popover aria-label="Keys" align="end" className="w-72" trigger={<Button variant="ghost" icon={<Icon of="keys" />} aria-label="Keys" title="Keys" className="pointer-coarse:hidden" />}>
              <Keys />
            </Popover>
          )}
          <AsText
            tree={tree}
            small={list}
            readOnly={readOnly}
            onUse={(text) => {
              const nodes = fromOutline(text, freshIds(index));
              if (!nodes.length) return;
              const [first] = nodes;
              // Several lines at the left edge: the middle idea stays, and they become its branches.
              const next: MindNode = nodes.length === 1 && first ? { ...first, id: tree.id } : { id: tree.id, text: tree.text, children: nodes };
              apply(next);
              setArrival((n) => n + 1);
              setSaid(`The map now has ${plural(toOutline(next).split("\n").length - 1, "idea", "ideas")}`);
            }}
          />
        </div>
      </div>

      <div className="relative" style={{ height }}>
        <div
          ref={box}
          {...(list ? undefined : handlers)}
          onPointerDownCapture={list ? undefined : grab}
          onWheelCapture={list ? undefined : grab}
          className={cn("absolute inset-0", list ? cn("overflow-y-auto overscroll-contain", !readOnly && "bottom-13") : cn("touch-none overflow-clip rounded-b-[min(15px,calc(var(--radius,1rem)*99))] bg-muted/30 select-none", panning || drag ? "cursor-grabbing" : "cursor-grab"), (!size.w || (!list && framed !== arrival)) && "invisible")}
        >
          {!list && <CanvasGrid view={cam} gap={cam.k < 0.2 ? 160 : cam.k < 0.5 ? 60 : 20} />}
          <div
            ref={world}
            role="tree"
            aria-label={label}
            onKeyDown={onTreeKey}
            onCopy={(e) => onCopy(e, false)}
            onCut={(e) => onCopy(e, true)}
            onPaste={onPaste}
            onPointerDown={
              list
                ? () => {
                    working.current = true;
                    picked.current = current;
                  }
                : onNodeDown
            }
            onFocus={(e) => {
              const id = (e.target as HTMLElement).dataset.mindNode;
              if (!id) return;
              select(id);
              if (!focusId.current && e.target.matches(":focus-visible")) reveal(boxes.get(id));
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) working.current = false;
            }}
            onTransitionEnd={(e) => e.target === e.currentTarget && setGliding(false)}
            className={cn(list ? "p-2" : "absolute top-0 left-0 size-0 origin-top-left motion-reduce:!transition-none")}
            style={list ? undefined : { transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`, transition: gliding ? `transform ${glideCss}` : undefined }}
          >
            {!list && <Edges edges={edges} boxes={boxes} colours={colours} faded={moving} />}
            {items}
          </div>
          {drag && (
            <div ref={ghost} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-10 flex max-w-60 items-center gap-2 rounded-lg border bg-popover px-2.5 py-1.5 text-[13px] font-medium text-popover-foreground shadow-lg">
              <span className="truncate">{index.get(drag.id)?.node.text}</span>
              {!!index.get(drag.id)?.below && <span className="flex-none rounded-full bg-muted px-1.5 text-[11.5px] text-muted-foreground tabular-nums">+{index.get(drag.id)!.below}</span>}
            </div>
          )}
        </div>

        {!list && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-3">
            <ZoomControls view={cam} onZoom={(k) => moveTo(zoomAt(cam, k, size.w / 2, size.h / 2, MIN_K))} minK={MIN_K} onFit={() => moveTo(fit())} className="pointer-events-auto" />
            {total === 0 && !readOnly && !adding && !notice && <p className="rounded-[min(10px,calc(var(--radius,1rem)*99))] border bg-card/95 px-3 py-2 text-[12.5px] text-muted-foreground shadow-sm">Pick the middle idea and press Tab, or use Under.</p>}
          </div>
        )}
        {list && !readOnly && (
          <div role="group" aria-label="Move the idea" className="absolute inset-x-0 bottom-0 flex h-13 items-center gap-1 border-t bg-card px-2">
            <Button variant="ghost" size="lg" icon={<Icon of="out" />} aria-label="One level up" className="rtl:[&_svg]:-scale-x-100" disabled={!steps.out} onClick={() => go(current, "out")} />
            <Button variant="ghost" size="lg" icon={<Icon of="in" />} aria-label="Under the one above" className="rtl:[&_svg]:-scale-x-100" disabled={!steps.in} onClick={() => go(current, "in")} />
            <Button variant="ghost" size="lg" icon={<Icon of="up" />} aria-label="Move up" disabled={!steps.up} onClick={() => go(current, "up")} />
            <Button variant="ghost" size="lg" icon={<Icon of="down" />} aria-label="Move down" disabled={!steps.down} onClick={() => go(current, "down")} />
            {bin}
            <Button variant="ghost" className="ms-auto" disabled={!!edit} onClick={() => startEdit(current)}>
              Rename
            </Button>
          </div>
        )}
        {notice && (
          <div className={cn("pointer-events-none absolute inset-x-3 flex justify-center", list && !readOnly ? "bottom-16" : "bottom-3 @max-xl:bottom-14")}>
            <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-xl border bg-popover py-1.5 pr-1.5 pl-3 text-[13px] text-popover-foreground shadow-lg animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
              <span className="truncate">{notice}</span>
              <Button variant="secondary" size="sm" onClick={() => travel(true, true)}>
                Undo
              </Button>
            </div>
          </div>
        )}
        <p role="status" className="sr-only">
          {said}
        </p>
        <p id={hintId} className="sr-only">
          {readOnly ? "Arrow keys move, Space folds." : "Enter adds an idea beside, Tab under, type to rename, Space folds, Delete removes, Escape lets Tab leave."}
        </p>
      </div>
    </section>
  );
}

/* ── One idea ── */

interface IdeaProps {
  id: string;
  text: string;
  placeholder: string;
  editing: boolean;
  list: boolean;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  /** Not framed yet: nothing moves. */
  still: boolean;
  depth: number;
  place: number;
  siblings: number;
  side: MindSide;
  hue?: string;
  kids: number;
  below: number;
  folded: boolean;
  current: boolean;
  faded: boolean;
  drop?: "in" | "before" | "after";
  describedBy: string;
  press: (id: string, what: "fold" | "pick" | "edit") => void;
  write: (text: string) => void;
  done: (how: "enter" | "tab" | "blur" | "escape") => void;
}

const Idea = memo(function Idea({ id, text, placeholder, editing, list, x, y, fromX, fromY, still, depth, place, siblings, side, hue, kids, below, folded, current, faded, drop, describedBy, press, write, done }: IdeaProps) {
  const el = useRef<HTMLDivElement>(null);
  const start = useRef({ x: fromX, y: fromY, still, depth });
  // An idea that is new or has been unfolded comes out of its parent.
  useLayoutEffect(() => {
    const s = start.current;
    if (list || s.still || s.depth === 0 || prefersReducedMotion()) return;
    const run = el.current?.animate([{ transform: `translate(${s.x}px, ${s.y}px) scale(.9)`, opacity: 0 }, {}], { duration: MOTION.glide, easing: EASE.glide });
    return () => run?.cancel();
  }, [list]);

  const shut = folded && kids > 0;
  const item = {
    ref: el,
    role: "treeitem",
    "data-mind-node": id,
    "aria-level": depth + 1,
    "aria-posinset": place,
    "aria-setsize": siblings,
    "aria-expanded": kids ? !folded : undefined,
    "aria-selected": current,
    "aria-label": text || placeholder,
    "aria-describedby": shut ? `${describedBy} ${describedBy}-${id}` : describedBy,
    tabIndex: current ? 0 : -1,
    onClick: (e: { target: EventTarget }) => !editing && press(id, (e.target as Element).closest("[data-mind-fold]") ? "fold" : "pick"),
    onDoubleClick: (e: { target: EventTarget }) => !list && !editing && !(e.target as Element).closest("[data-mind-fold]") && press(id, "edit"),
  } as const;
  const away = shut && (
    <span id={`${describedBy}-${id}`} className="sr-only">
      {plural(below, "idea", "ideas")} folded away
    </span>
  );
  // The field lies over a copy of its text, which gives both the same size.
  const words = (
    <span className={cn("relative block min-w-0 break-words whitespace-pre-wrap", list ? "flex-1" : "min-w-4")}>
      <span className={cn("block", editing && "invisible", !text && !editing && "text-current opacity-70")}>{(editing ? text || placeholder : text || placeholder) + (editing ? "\u200b" : "")}</span>
      {editing && <Writer text={text} placeholder={placeholder} write={write} done={done} />}
    </span>
  );
  if (list)
    return (
      <div {...item} className={cn("relative flex min-h-10 cursor-pointer items-center rounded-[min(10px,calc(var(--radius,1rem)*99))] py-2 pe-2.5 text-[14px] leading-5 pointer-coarse:text-[16px]", depth === 0 && "text-[15px] font-semibold", depth === 1 && "font-medium", current ? "bg-muted" : "hover:bg-muted/50", faded && "opacity-45", focusRing, "focus-visible:-outline-offset-2")} style={{ paddingInlineStart: Math.max(0, depth - 1) * 20 + (depth ? 34 : 12) }}>
        {Array.from({ length: Math.max(0, depth - 1) }, (_, i) => (
          <span key={i} aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ insetInlineStart: i * 20 + 17 }} />
        ))}
        {depth > 0 && (
          <span data-mind-fold={kids ? "" : undefined} aria-hidden="true" className="absolute inset-y-0 grid w-[34px] place-items-center text-muted-foreground" style={{ insetInlineStart: (depth - 1) * 20 }}>
            {kids ? (
              <svg {...S} className={cn("size-3.5 transition-transform duration-(--su-dur) motion-reduce:transition-none", folded ? "rtl:rotate-180" : "rotate-90")}>
                <path d="m6 3.5 4.5 4.5L6 12.5" />
              </svg>
            ) : (
              <span className="size-1.5 rounded-full" style={{ background: hue }} />
            )}
          </span>
        )}
        {words}
        {shut && <span aria-hidden="true" className="ms-2 text-[12px] text-muted-foreground tabular-nums">{below}</span>}
        {away}
      </div>
    );
  return (
    <div
      {...item}
      className={cn(
        "group/idea absolute top-0 left-0 w-max max-w-60 cursor-pointer border text-left transition-[box-shadow,border-color,opacity] motion-reduce:!transition-none",
        depth === 0 ? "rounded-xl border-transparent bg-foreground px-4 py-2.5 text-[15px] leading-5 font-semibold text-background shadow-sm" : depth === 1 ? "rounded-[min(10px,calc(var(--radius,1rem)*99))] px-3 py-1.5 text-[13.5px] leading-5 font-medium" : "rounded-lg border-border bg-card px-2.5 py-1 text-[13px] leading-5",
        faded && "opacity-40",
        (current || drop === "in") && "ring-2 ring-ring ring-offset-1 ring-offset-background",
        drop === "in" && "ring-[color:var(--su-accent,var(--primary))] ring-offset-2",
        focusRing,
        editing && "cursor-text",
      )}
      style={
        {
          transform: `translate(${x}px, ${y}px)`,
          transition: still ? "none" : `transform ${glideCss}, box-shadow var(--su-dur-fast), opacity var(--su-dur-fast)`,
          ...(depth === 1 ? { background: `color-mix(in oklab, ${hue} 12%, var(--card))`, borderColor: `color-mix(in oklab, ${hue} 45%, var(--card))` } : {}),
        } as CSSProperties
      }
    >
      {words}
      {(drop === "before" || drop === "after") && <span aria-hidden="true" className={cn("absolute inset-x-0 h-0.5 rounded-full bg-[color:var(--su-accent,var(--primary))]", drop === "before" ? "-top-1.5" : "-bottom-1.5")} />}
      {kids > 0 && depth > 0 && (
        <span
          data-mind-fold=""
          aria-hidden="true"
          title={folded ? `Show ${below}` : "Fold"}
          className={cn(
            "absolute top-1/2 grid h-5 min-w-5 -translate-y-1/2 place-items-center rounded-full border px-1 text-[11px] leading-none font-semibold tabular-nums transition-opacity after:absolute after:-inset-1.5 after:content-['']",
            side === "right" ? "left-full -ml-0.5" : "right-full -mr-0.5",
            folded ? "bg-foreground text-background" : cn("bg-card text-muted-foreground hover:text-foreground", current ? "opacity-100" : "opacity-0 group-hover/idea:opacity-100"),
          )}
        >
          {folded ? below : "−"}
        </span>
      )}
      {away}
    </div>
  );
});

function Writer({ text, placeholder, write, done }: { text: string; placeholder: string; write: (text: string) => void; done: IdeaProps["done"] }) {
  const el = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    el.current?.focus({ preventScroll: true });
    el.current?.select();
  }, []);
  return (
    <textarea
      ref={el}
      aria-label="Idea"
      rows={1}
      value={text}
      placeholder={placeholder}
      spellCheck
      enterKeyHint="enter"
      onChange={(e) => write(e.target.value.replace(/\s*[\r\n]+\s*/g, " "))}
      onPointerDown={(e) => e.stopPropagation()}
      onBlur={() => done("blur")}
      onKeyDown={(e) => {
        e.stopPropagation();
        // An input method uses Enter and Escape for its own suggestions first.
        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
        const how = e.key === "Enter" ? "enter" : e.key === "Tab" && !e.shiftKey ? "tab" : e.key === "Escape" ? "escape" : null;
        if (!how) return;
        e.preventDefault();
        done(how);
      }}
      className="absolute inset-0 block size-full resize-none overflow-hidden bg-transparent p-0 text-inherit [font:inherit] outline-none placeholder:text-current placeholder:opacity-60"
    />
  );
}

const Edges = memo(function Edges({ edges, boxes, colours, faded }: { edges: MindEdge[]; boxes: ReadonlyMap<string, Box>; /** One per main branch, in one string so it compares by value. */ colours: string; faded: ReadonlySet<string> | null }) {
  const hues = colours.split(" ");
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute top-0 left-0 size-px overflow-visible">
      {edges.map((e) => {
        const d = mindPath(boxes.get(e.from)!, boxes.get(e.to)!, e.side, e.depth === 0);
        // Where CSS can animate `d` the line moves with its idea; elsewhere it is simply redrawn.
        return (
          <path
            key={e.to}
            d={d}
            fill="none"
            stroke={`color-mix(in oklab, ${hues[e.branch]} ${e.depth === 0 ? 70 : 50}%, var(--card))`}
            strokeWidth={e.depth === 0 ? 2.25 : 1.5}
            strokeLinecap="round"
            opacity={faded?.has(e.to) ? 0.35 : undefined}
            className="animate-in fade-in motion-reduce:!transition-none"
            style={{ d: `path("${d}")`, transition: `d ${glideCss}` } as CSSProperties}
          />
        );
      })}
    </svg>
  );
});

/* ── Popovers ── */

/** MOD and ALT stand for the keys of the machine. */
const KEYS: [string[], string][] = [
  [["Tab"], "Idea under"],
  [["Enter"], "Idea beside"],
  [["a", "b", "c"], "Rename"],
  [["Space"], "Fold or open"],
  [["Delete"], "Remove"],
  [["↑", "↓", "←", "→"], "Move around"],
  [["ALT", "↑"], "Move the idea"],
  [["MOD", "X"], "Cut, then paste elsewhere"],
  [["MOD", "Z"], "Undo"],
  [["Esc"], "Let Tab leave the map"],
];
function Keys() {
  // Cut and paste are the browser's own, so on a Mac only Command does them. This is only drawn once it is opened.
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const name = (k: string) => (k === "MOD" ? (mac ? "⌘" : "Ctrl") : k === "ALT" ? (mac ? "⌥" : "Alt") : k);
  return (
    <dl className="grid gap-2 text-[12.5px]">
      {KEYS.map(([keys, what]) => (
        <div key={what} className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">{what}</dt>
          <dd className="flex gap-1">
            {keys.map((k) => (
              <Kbd key={k}>{name(k)}</Kbd>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function AsText({ tree, small, readOnly, onUse }: { tree: MindNode; small: boolean; readOnly: boolean; onUse: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const id = useId();
  /** Nothing yet is an empty field, not a dash. */
  const written = (n: MindNode) => (n.text || n.children?.length ? toOutline(n) : "");
  const mapText = open ? written(tree) : "";
  return (
    <Popover
      aria-label="The map as text"
      align="end"
      className="w-[min(380px,calc(100vw-24px))]"
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        setCopied(null);
        if (o) setText(written(tree));
      }}
      trigger={
        <Button variant="ghost" icon={<Icon of="text" />} aria-label={small ? "Text" : undefined} title={small ? "Text" : undefined}>
          {small ? undefined : "Text"}
        </Button>
      }
    >
      <label htmlFor={id} className="text-[13px] font-medium">
        The map as text
      </label>
      <p className="mt-0.5 mb-2.5 text-[12.5px] leading-snug text-muted-foreground">{readOnly ? "One idea per line, indented under its parent." : "One idea per line, indented under its parent. Change it, or paste your own notes."}</p>
      <textarea id={id} value={text} readOnly={readOnly} spellCheck={false} rows={12} wrap="off" onChange={(e) => setText(e.target.value)} className={cn(fieldClass, "block resize-y overflow-auto px-3 py-2.5 font-mono text-[12.5px]! leading-5 pointer-coarse:text-[16px]!")} />
      <div className="mt-3 flex items-center justify-between gap-2">
        <Button
          variant="secondary"
          onClick={() =>
            writeClipboard(text).then(
              () => setCopied("yes"),
              () => setCopied("no"),
            )
          }
        >
          {copied === "yes" ? "Copied" : copied === "no" ? "Couldn’t copy" : "Copy"}
        </Button>
        {!readOnly && (
          <Button
            disabled={!text.trim() || text === mapText}
            onClick={() => {
              onUse(text);
              setOpen(false);
            }}
          >
            Use this text
          </Button>
        )}
      </div>
      <span role="status" className="sr-only">
        {copied === "yes" ? "Copied" : copied === "no" ? "Couldn’t copy" : ""}
      </span>
    </Popover>
  );
}

export default MindMap;
