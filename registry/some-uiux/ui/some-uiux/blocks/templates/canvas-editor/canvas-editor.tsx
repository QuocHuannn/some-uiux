"use client";
/** @registry name="template-canvas-editor" type="block" title="Canvas Editor" description="A layered artboard editor: a page that always fits its stage, layers you select, drag and resize with eight handles and snapping guides, a layer rail with show, lock and reorder, an inspector for position, size, text, fill, radius and opacity, keyboard nudging and undo and redo; panels become tabs under the artboard on a phone." */
// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/canvas-editor/page.tsx @ a934e92.
/**
 * CanvasEditorTemplate: a small design tool for one fixed-size page. The artboard is scaled to fit (no free zoom or
 * pan, so the whole page is always in view); objects sit at coordinates and never reflow. Select a layer on the
 * artboard or in the rail; drag it or its handles (snapping to edges, centres and other layers; Alt places freely);
 * nudge it with the arrow keys; edit it in the inspector. Every edit is a step in the undo history (consecutive
 * edits of one field merge into one step). Below 600px of width the rail and the inspector become tabs under the
 * artboard. `onDocumentChange` receives the layers after every committed change.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ARTBOARD, LAYERS, duplicate, historyOf, neighbourAfterRemoval, patchLayer, record, redo, restack, settle, undo, type Artboard, type Layer } from "./canvas-editor-data";
import { ArtboardView, Glyph, Inspector, LayerRail, type DragDraft } from "./canvas-editor-parts";

export interface CanvasEditorTemplateProps {
  /** The page size and name. Default: a 1080 × 1350 flyer. */
  artboard?: Artboard;
  /** The layers, back to front. Default: a made-up flyer for a lantern walk. */
  layers?: Layer[];
  /** The layer selected first. Default "title"; null for none. */
  defaultSelectedId?: string | null;
  /** The layers after every committed change (a drag ends, a field changes, undo, redo). */
  onDocumentChange?: (layers: Layer[]) => void;
  /** page: fills the window (100dvh). fill: fills its parent. */
  layout?: "page" | "fill";
  /** For an editor inside another page: no main landmark of its own. */
  embedded?: boolean;
  /** Prefixes landmark names so several editors on one page stay distinct. */
  labelPrefix?: string;
  className?: string;
}

const PHONE_MAX = 600;
const isField = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
const mod = (e: KeyboardEvent<HTMLElement>) => e.metaKey || e.ctrlKey;

const Undo = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d="M5.5 3 2.75 5.75 5.5 8.5" />
    <path d="M3 5.75h6.25a3.75 3.75 0 0 1 0 7.5H7" />
  </svg>
);
const Redo = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d="M10.5 3l2.75 2.75L10.5 8.5" />
    <path d="M13 5.75H6.75a3.75 3.75 0 0 0 0 7.5H9" />
  </svg>
);

export function CanvasEditorTemplate({ artboard = ARTBOARD, layers: initial = LAYERS, defaultSelectedId = "title", onDocumentChange, layout = "page", embedded = false, labelPrefix, className }: CanvasEditorTemplateProps) {
  const [hist, setHist] = useState(() => historyOf(initial));
  // A drag in progress is drawn over the current document, so an undo or a delete made mid-drag is never lost.
  const [draft, setDraft] = useState<DragDraft | null>(null);
  const layers = draft && hist.present.some((l) => l.id === draft.id) ? patchLayer(hist.present, draft.id, draft.box) : hist.present;
  const [selectedId, setSelectedId] = useState<string | null>(initial.some((l) => l.id === defaultSelectedId) ? defaultSelectedId : null);
  const [status, setStatus] = useState("");
  const [phone, setPhone] = useState(false);
  const [tab, setTab] = useState<"layers" | "properties">("layers");
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const railFocus = useRef<string | null>(null);
  const focusBox = useRef(false);
  const created = useRef(0);
  const uid = useId();
  /** A layer id not used by the document (a consumer's layers may already hold `text-1`). */
  const freshId = (base: string) => {
    let id: string;
    do {
      created.current += 1;
      id = `${base}-${created.current}`;
    } while (hist.present.some((l) => l.id === id));
    return { id, n: created.current };
  };
  const reported = useRef(hist.present);

  // A selection that no longer exists (an undo took its layer away) falls to the layer now in its place.
  const [lastPresent, setLastPresent] = useState(hist.present);
  if (lastPresent !== hist.present) {
    setLastPresent(hist.present);
    if (selectedId && !hist.present.some((l) => l.id === selectedId)) {
      const i = lastPresent.findIndex((l) => l.id === selectedId);
      setSelectedId(hist.present[Math.min(Math.max(0, i - 1), hist.present.length - 1)]?.id ?? null);
    }
  }
  const selected = layers.find((l) => l.id === selectedId) ?? null;
  const index = selected ? layers.indexOf(selected) : -1;

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setPhone((entry?.contentRect.width ?? 1000) < PHONE_MAX));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (reported.current === hist.present) return;
    reported.current = hist.present;
    onDocumentChange?.(hist.present);
  }, [hist.present, onDocumentChange]);

  // Focus requests that need the next render: the selection box after a pick on the artboard or a new layer.
  useLayoutEffect(() => {
    if (focusBox.current && box.current) {
      focusBox.current = false;
      box.current.focus({ preventScroll: true });
    }
  });

  const edit = (fn: (l: Layer[]) => Layer[], label: string, key: string | null = null) => setHist((h) => record(h, fn(h.present), label, key));
  const announce = (s: string) => setStatus(s);

  const select = (id: string | null, focus = false) => {
    setSelectedId(id);
    setHist(settle);
    if (focus && id) focusBox.current = true;
  };

  const doUndo = () => {
    const label = hist.labels[hist.labels.length - 1];
    if (!label) return announce("Nothing to undo");
    setHist(undo);
    announce(`Undid ${label.toLowerCase()}`);
  };
  const doRedo = () => {
    const label = hist.futureLabels[0];
    if (!label) return announce("Nothing to redo");
    setHist(redo);
    announce(`Redid ${label.toLowerCase()}`);
  };

  /** Removes a layer and selects its neighbour; `from` says where focus should land. */
  const remove = (id: string, from: "box" | "rail" | "inspector") => {
    const l = hist.present.find((x) => x.id === id);
    if (!l) return;
    const next = neighbourAfterRemoval(hist.present, id);
    edit((ls) => ls.filter((x) => x.id !== id), `Delete ${l.name}`);
    setSelectedId(next);
    announce(`Deleted ${l.name}. Undo brings it back.`);
    if (!next) stage.current?.focus();
    else if (from === "rail") railFocus.current = next;
    else if (from === "box") focusBox.current = true;
  };

  const add = (kind: "text" | "shape") => {
    const { id, n } = freshId(kind);
    const w = kind === "text" ? 560 : 320;
    const h = kind === "text" ? 96 : 320;
    const layer: Layer =
      kind === "text"
        ? { id, name: `Text ${n}`, kind, x: Math.round((artboard.w - w) / 2), y: Math.round((artboard.h - h) / 2), w, h, fill: "none", radius: 0, opacity: 100, hidden: false, locked: false, text: "New text", size: 64, weight: 600, color: "foreground", align: "center" }
        : { id, name: `Shape ${n}`, kind, x: Math.round((artboard.w - w) / 2), y: Math.round((artboard.h - h) / 2), w, h, fill: "chart-1", radius: 32, opacity: 100, hidden: false, locked: false };
    edit((ls) => [...ls, layer], `Add ${layer.name}`);
    select(id, true);
    announce(kind === "text" ? `Added ${layer.name}. Press Enter to edit its words.` : `Added ${layer.name}.`);
  };

  const dup = (id: string) => {
    const l = hist.present.find((x) => x.id === id);
    if (!l) return;
    const nid = freshId(`${id}-copy`).id;
    edit((ls) => duplicate(ls, id, nid), `Duplicate ${l.name}`);
    select(nid, true);
    announce(`Duplicated ${l.name}.`);
  };

  const move = (id: string, step: 1 | -1) => {
    const l = hist.present.find((x) => x.id === id);
    const i = hist.present.findIndex((x) => x.id === id);
    if (!l || i + step < 0 || i + step >= hist.present.length) return announce(step === 1 ? `${l?.name ?? "Layer"} is already at the front` : `${l?.name ?? "Layer"} is already at the back`);
    edit((ls) => restack(ls, id, step), step === 1 ? `Bring ${l.name} forward` : `Send ${l.name} backward`);
    announce(step === 1 ? `${l.name} moved forward` : `${l.name} moved backward`);
  };

  const editText = () => {
    if (selected?.kind !== "text") return;
    if (phone) setTab("properties");
    requestAnimationFrame(() => {
      const t = text.current;
      if (!t) return;
      t.focus();
      t.setSelectionRange(t.value.length, t.value.length);
    });
  };

  const onBoxKey = (e: KeyboardEvent<HTMLElement>) => {
    if (!selected) return;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const a = arrows[e.key];
    if (a && !mod(e)) {
      e.preventDefault();
      if (selected.locked || selected.hidden) return announce(`${selected.name} is ${selected.locked ? "locked" : "hidden"}`);
      const step = e.shiftKey ? 10 : 1;
      if (e.altKey) {
        const w = Math.max(16, selected.w + a[0] * step);
        const h = Math.max(16, selected.h + a[1] * step);
        edit((ls) => patchLayer(ls, selected.id, { w, h }), `Resize ${selected.name}`, `size:${selected.id}`);
      } else {
        edit((ls) => patchLayer(ls, selected.id, { x: selected.x + a[0] * step, y: selected.y + a[1] * step }), `Move ${selected.name}`, `nudge:${selected.id}`);
      }
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove(selected.id, "box");
    } else if (e.key === "Escape") {
      e.preventDefault();
      select(null);
      stage.current?.focus();
    } else if (e.key === "Enter" && selected.kind === "text") {
      e.preventDefault();
      editText();
    } else if (mod(e) && e.key.toLowerCase() === "d") {
      e.preventDefault();
      dup(selected.id);
    } else if (e.key === "]" || e.key === "[") {
      e.preventDefault();
      move(selected.id, e.key === "]" ? 1 : -1);
    }
  };

  const onStageKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget || selected) return;
    if (e.key === "Enter" || e.key === " ") {
      const front = [...layers].reverse().find((l) => !l.locked && !l.hidden);
      if (!front) return;
      e.preventDefault();
      select(front.id, true);
    }
  };

  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (isField(e.target) || !mod(e)) return;
    const k = e.key.toLowerCase();
    if ((k === "z" || k === "y") && draft) {
      // Mid-drag: the drag lands first, as one step; undo it afterwards.
      e.preventDefault();
    } else if (k === "z") {
      e.preventDefault();
      if (e.shiftKey) doRedo();
      else doUndo();
    } else if (k === "y") {
      e.preventDefault();
      doRedo();
    }
  };

  const canUndo = hist.past.length > 0;
  const canRedo = hist.future.length > 0;
  const name = (s: string) => (labelPrefix ? `${labelPrefix} ${s.toLowerCase()}` : s);
  const Main = embedded ? "div" : "main";

  const rail = (
    <LayerRail
      layers={layers}
      selectedId={selectedId}
      focusIdRef={railFocus}
      onSelect={(id) => select(id)}
      onToggle={(id, what) => {
        const l = hist.present.find((x) => x.id === id);
        if (!l) return;
        const on = !l[what];
        edit((ls) => patchLayer(ls, id, { [what]: on }), `${what === "hidden" ? (on ? "Hide" : "Show") : on ? "Lock" : "Unlock"} ${l.name}`);
        announce(`${l.name} ${what === "hidden" ? (on ? "hidden" : "shown") : on ? "locked" : "unlocked"}`);
      }}
      onRestack={move}
      onRemove={(id) => remove(id, "rail")}
    />
  );
  const inspector = (
    <Inspector
      layer={selected}
      board={artboard}
      count={layers.length}
      index={index}
      textRef={text}
      onPatch={(patch, label, key) => selected && edit((ls) => patchLayer(ls, selected.id, patch), label, key)}
      onSettle={() => setHist(settle)}
      onRestack={(step) => selected && move(selected.id, step)}
      onDuplicate={() => selected && dup(selected.id)}
      onRemove={() => selected && remove(selected.id, "inspector")}
    />
  );
  const tabsId = `ce${uid.replace(/[^\w-]/g, "")}`;

  return (
    <div ref={root} onKeyDown={onRootKey} className={cn("flex min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background text-foreground", layout === "page" ? "h-dvh" : "h-full", className)}>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">{Glyph.shape}</span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[13.5px] leading-tight font-semibold">{artboard.name}</h2>
          {!phone && (
            <p className="truncate text-[11.5px] leading-tight text-muted-foreground tabular-nums">
              <bdi>
                {artboard.w} × {artboard.h} px
              </bdi>
            </p>
          )}
        </div>
        <div role="toolbar" aria-label={name("Editor")} className="flex shrink-0 items-center gap-1">
          <Button size="sm" variant="secondary" icon={Glyph.text} aria-label={phone ? "Add text" : undefined} onClick={() => add("text")}>
            {phone ? undefined : "Text"}
          </Button>
          <Button size="sm" variant="secondary" icon={Glyph.shape} aria-label={phone ? "Add shape" : undefined} onClick={() => add("shape")}>
            {phone ? undefined : "Shape"}
          </Button>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          <Button size="sm" variant="ghost" icon={Undo} aria-label="Undo" title="Undo (Ctrl/⌘ Z)" aria-keyshortcuts="Control+Z Meta+Z" aria-disabled={!canUndo || undefined} onClick={doUndo} className="aria-disabled:opacity-45" />
          <Button size="sm" variant="ghost" icon={Redo} aria-label="Redo" title="Redo (Ctrl/⌘ Shift Z)" aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" aria-disabled={!canRedo || undefined} onClick={doRedo} className="aria-disabled:opacity-45" />
        </div>
      </header>
      <Main aria-label={embedded ? undefined : name("Canvas editor")} className={cn("flex min-h-0 flex-1", phone ? "flex-col" : "flex-row")}>
        {!phone && (
          <nav aria-label={name("Layers")} className="flex w-44 shrink-0 flex-col border-e border-border">
            <h2 className="flex h-9 shrink-0 items-center justify-between border-b border-border px-3 text-[12.5px] font-medium">
              Layers <span className="font-normal text-muted-foreground tabular-nums">{layers.length}</span>
            </h2>
            <div className="min-h-0 flex-1 overflow-y-auto">{rail}</div>
          </nav>
        )}
        <div className={cn("flex min-h-0 min-w-0", phone ? "h-[46%] min-h-52 shrink-0 border-b border-border" : "flex-1")}>
          <ArtboardView
            board={artboard}
            layers={layers}
            selected={selected}
            onSelect={(id, focus) => select(id, focus)}
            onDraft={setDraft}
            onCommit={(id, next, label) => {
              setHist((h) => (h.present.some((l) => l.id === id) ? record(h, patchLayer(h.present, id, next), label) : h));
              setDraft(null);
            }}
            onBoxKey={onBoxKey}
            onStageKey={onStageKey}
            onEditText={editText}
            boxRef={box}
            stageRef={stage}
            compact={phone}
            labelPrefix={labelPrefix}
          />
        </div>
        {phone ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 px-3 pt-2.5 pb-1">
              <SegmentedControl
                role="tablist"
                size="sm"
                aria-label="Panels"
                value={tab}
                onValueChange={(v) => setTab(v as "layers" | "properties")}
                className="w-full"
                options={[
                  { value: "layers", label: `Layers · ${layers.length}`, id: `${tabsId}-tab-layers`, controls: `${tabsId}-panel` },
                  { value: "properties", label: "Properties", id: `${tabsId}-tab-properties`, controls: `${tabsId}-panel` },
                ]}
              />
            </div>
            <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto">
              {tab === "layers" ? rail : inspector}
            </div>
          </div>
        ) : (
          <aside aria-label={name("Properties")} className="flex w-60 shrink-0 flex-col border-s border-border">
            <h2 className="flex h-9 shrink-0 items-center border-b border-border px-3 text-[12.5px] font-medium">Properties</h2>
            <div className="min-h-0 flex-1 overflow-y-auto">{inspector}</div>
          </aside>
        )}
      </Main>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}
