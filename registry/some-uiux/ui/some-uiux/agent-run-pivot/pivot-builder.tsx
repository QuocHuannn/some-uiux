"use client";

/**
 * The field list and the four wells (Filters, Columns, Rows, Values), with drag and drop (dnd-kit) and the keyboard:
 * Enter on a field opens "Add to", in a well the arrow keys reorder, Delete removes and Enter opens the options.
 * A drag shows a slot where the chip lands and reports the layout it would produce, so the table can preview it.
 */

import { DndContext, DragOverlay, PointerSensor, useDraggable, useSensor, useSensors, type DragMoveEvent, type DragStartEvent } from "@dnd-kit/core";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import { Popover } from "@/components/ui/some-uiux/popover";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CloseIcon, HashIcon, SigmaIcon } from "./pivot-icons";
import {
  AGG_LABEL,
  aggMenu,
  canDrop,
  fieldMap,
  isDimension,
  isMeasure,
  placeField,
  removeField,
  reorder,
  setAgg,
  setHeat,
  setInclude,
  valueLabel,
  wellIds,
  wellsOf,
  WELL_LABEL,
  type PivotAgg,
  type PivotField,
  type PivotLayout,
  type PivotMeasure,
  type PivotWell,
} from "./pivot-engine";

const WELLS: PivotWell[] = ["filters", "columns", "rows", "values"];

type Over = { kind: "none" } | { kind: "invalid"; well: PivotWell } | { kind: "well"; well: PivotWell; index: number };
function sameOver(a: Over, b: Over): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "none" || b.kind === "none") return true;
  if (a.well !== b.well) return false;
  return a.kind === "well" && b.kind === "well" ? a.index === b.index : true;
}
interface Drag {
  fieldId: string;
  from: PivotWell | null;
}

interface Ctx {
  layout: PivotLayout;
  fields: PivotField[];
  map: Map<string, PivotField>;
  dimValues: Record<string, string[]>;
  drag: Drag | null;
  over: Over;
  apply: (next: PivotLayout, message: string) => void;
  /** True for a moment after a drop, so the click that follows a drag does not open a menu. */
  dropped: { current: boolean };
  focusChip: (well: PivotWell, fieldId: string | null) => void;
}
const BuilderCtx = createContext<Ctx | null>(null);
const useBuilder = () => {
  const c = useContext(BuilderCtx);
  if (!c) throw new Error("PivotBuilder parts must sit inside <PivotBuilder>");
  return c;
};

export interface PivotBuilderProps {
  layout: PivotLayout;
  fields: PivotField[];
  dimValues: Record<string, string[]>;
  /** A change made here (a move, an aggregation, a filter). */
  onChange: (layout: PivotLayout, message: string) => void;
  /** While dragging: the layout the drop would give (or null). */
  onPreview: (layout: PivotLayout | null) => void;
  children: ReactNode;
}

export function PivotBuilder({ layout, fields, dimValues, onChange, onPreview, children }: PivotBuilderProps) {
  const root = useRef<HTMLDivElement>(null);
  const map = useMemo(() => fieldMap(fields), [fields]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<Over>({ kind: "none" });
  const dropped = useRef(false);
  /** Where every chip sat when the drag began: the slot shifts chips, and measuring them live would make it jump back and forth. */
  const rests = useRef(new Map<string, DOMRect>());
  /** Each request is a new object; `focused` is the last one carried out, so one request moves the focus once. */
  const [focusReq, setFocusReq] = useState<{ well: PivotWell; id: string | null } | null>(null);
  const focused = useRef(focusReq);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const preview = useMemo(() => {
    if (!drag) return null;
    if (over.kind === "well") return placeField(layout, fields, drag.fieldId, over.well, over.index, dimValues);
    if (over.kind === "none" && drag.from) return removeField(layout, drag.fieldId, drag.from);
    return null;
  }, [drag, over, layout, fields, dimValues]);
  useEffect(() => onPreview(preview), [preview, onPreview]);

  useEffect(() => {
    if (!focusReq || focused.current === focusReq) return;
    focused.current = focusReq;
    const el = root.current;
    const chip = focusReq.id ? el?.querySelector<HTMLElement>(`[data-chip-key="${focusReq.well}:${focusReq.id}"] [data-main]`) : null;
    (chip ?? el?.querySelector<HTMLElement>(`[data-well="${focusReq.well}"]`))?.focus();
  }, [focusReq]);

  const point = (e: DragMoveEvent) => {
    const a = e.activatorEvent as PointerEvent;
    return { x: a.clientX + e.delta.x, y: a.clientY + e.delta.y };
  };
  const hit = (e: DragMoveEvent, d: Drag): Over => {
    const { x, y } = point(e);
    const pad = 6;
    for (const well of root.current?.querySelectorAll<HTMLElement>("[data-well]") ?? []) {
      const r = well.getBoundingClientRect();
      if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) continue;
      const id = well.dataset.well as PivotWell;
      if (!canDrop(map.get(d.fieldId), id)) return { kind: "invalid", well: id };
      let index = 0;
      for (const chip of well.querySelectorAll<HTMLElement>("[data-chip-key]")) {
        if (chip.dataset.fieldId === d.fieldId && chip.dataset.well === d.from) continue;
        const c = rests.current.get(chip.dataset.chipKey ?? "") ?? chip.getBoundingClientRect();
        if (y > c.bottom || (y >= c.top && x > c.left + c.width / 2)) index++;
      }
      return { kind: "well", well: id, index };
    }
    return { kind: "none" };
  };

  const onDragStart = (e: DragStartEvent) => {
    const d = e.active.data.current as Drag;
    rests.current = new Map([...(root.current?.querySelectorAll<HTMLElement>("[data-chip-key]") ?? [])].map((c) => [c.dataset.chipKey ?? "", c.getBoundingClientRect()]));
    setDrag(d);
    setOver({ kind: "none" });
  };
  const onDragMove = (e: DragMoveEvent) => {
    const d = e.active.data.current as Drag;
    const next = hit(e, d);
    setOver((prev) => (sameOver(prev, next) ? prev : next));
  };
  const end = (ok: boolean) => {
    dropped.current = true;
    setTimeout(() => (dropped.current = false), 80);
    const label = drag ? (map.get(drag.fieldId)?.label ?? "") : "";
    if (ok && preview && drag) {
      const to = over.kind === "well" ? WELL_LABEL[over.well] : null;
      onChange(preview, to ? `${label} moved to ${to}.` : `${label} removed.`);
    } else if (!ok) onChange(layout, "Cancelled.");
    setDrag(null);
    setOver({ kind: "none" });
  };

  const ctx: Ctx = {
    layout,
    fields,
    map,
    dimValues,
    drag,
    over,
    apply: onChange,
    dropped,
    focusChip: useCallback((well, id) => setFocusReq({ well, id }), []),
  };
  const dragged = drag ? map.get(drag.fieldId) : undefined;

  return (
    <BuilderCtx.Provider value={ctx}>
      <DndContext
        sensors={sensors}
        autoScroll={false}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `Picked up ${map.get(String(active.data.current?.fieldId))?.label ?? "field"}.`,
            onDragOver: () => undefined,
            onDragMove: () => undefined,
            onDragEnd: () => undefined,
            onDragCancel: () => undefined,
          },
          screenReaderInstructions: { draggable: "Drag with the pointer, or press Enter to choose a well." },
        }} onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={() => end(true)} onDragCancel={() => end(false)}>
        <div ref={root} className="contents">
          {children}
        </div>
        <DragOverlay dropAnimation={null} zIndex={80}>
          {dragged && (
            <div className="inline-flex min-h-8 max-w-full cursor-grabbing items-center gap-1.5 rounded-md border border-primary bg-card px-2 py-1 text-[13px] text-card-foreground shadow-lg">
              <FieldGlyph field={dragged} />
              <span className="truncate">{drag?.from === "values" && isMeasure(dragged) ? valueLabel(dragged, layout.values.find((v) => v.field === dragged.id)?.agg ?? "sum") : dragged.label}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </BuilderCtx.Provider>
  );
}

function FieldGlyph({ field }: { field: PivotField }) {
  const Icon = isDimension(field) ? HashIcon : SigmaIcon;
  return <Icon className="size-3.5 shrink-0" />;
}

const chipShell = "inline-flex min-h-8 max-w-full touch-none select-none items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-[13px] text-card-foreground cursor-grab active:cursor-grabbing";

/* ── Field list ── */

function ListChip({ field }: { field: PivotField }) {
  const ctx = useBuilder();
  const used = wellsOf(ctx.layout, field.id);
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: `field:${field.id}`, data: { fieldId: field.id, from: null } satisfies Drag });
  const targets: PivotWell[] = isDimension(field) ? ["filters", "columns", "rows"] : ["values"];
  const items: MenuItem[] = targets.map((w) => (used.includes(w) ? { id: `remove:${w}`, label: `Remove from ${WELL_LABEL[w]}` } : { id: `add:${w}`, label: `Add to ${WELL_LABEL[w]}` }));
  const kind = isDimension(field) ? "dimension" : "measure";

  return (
    <div ref={setNodeRef} data-chip="true" className={cn("@3xl:w-full", isDragging && "opacity-40")} {...listeners}>
      <Menu
        aria-label={`${field.label}: add to a well`}
        items={items}
        onSelect={(item) => {
          const [op, well] = item.id.split(":") as [string, PivotWell];
          if (op === "add") ctx.apply(placeField(ctx.layout, ctx.fields, field.id, well, undefined, ctx.dimValues), `${field.label} added to ${WELL_LABEL[well]}.`);
          else ctx.apply(removeField(ctx.layout, field.id, well), `${field.label} removed from ${WELL_LABEL[well]}.`);
        }}
        trigger={
          <button
            type="button"
            data-main="true"
            aria-label={`${field.label}, ${kind}${used.length ? `, in ${used.map((w) => WELL_LABEL[w]).join(", ")}` : ""}`}
            onClick={(e) => {
              if (ctx.dropped.current) e.preventDefault();
            }}
            className={cn(chipShell, "hover:bg-muted @3xl:w-full", used.length ? "border-primary/40" : "border-border", focusRing)}
          >
            <FieldGlyph field={field} />
            <span className="truncate">{field.label}</span>
            {used.length > 0 && (
              <span aria-hidden="true" className="rounded bg-muted px-1.5 text-[12.5px] text-muted-foreground @3xl:ml-auto">
                {used.map((w) => WELL_LABEL[w]).join(", ")}
              </span>
            )}
          </button>
        }
      />
    </div>
  );
}

/** Dimensions, measures and the hint: the left column on a wide block, chips above the wells on a narrow one. */
export function PivotFields() {
  const { fields } = useBuilder();
  const group = (kind: "dimension" | "measure", label: string) => (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5 @3xl:flex-col @3xl:items-stretch @3xl:gap-1">
      <span className="mr-0.5 text-[12.5px] font-medium text-muted-foreground @3xl:mb-0.5">{label}</span>
      {fields
        .filter((f) => f.kind === kind)
        .map((f) => (
          <ListChip key={f.id} field={f} />
        ))}
    </div>
  );
  return (
    <section aria-label="Fields" className="flex flex-col gap-2 @3xl:rounded-lg @3xl:border @3xl:bg-muted/30 @3xl:p-2.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 @3xl:flex-col @3xl:items-stretch @3xl:gap-3">
        {group("dimension", "Dimensions")}
        {group("measure", "Measures")}
      </div>
      <p className="text-[12.5px] text-muted-foreground">Drag a field into a well, or press Enter on it and choose where it goes. In a well, the arrow keys reorder and Delete removes.</p>
    </section>
  );
}

/* ── Wells ── */

function filterSummary(include: string[], all: string[]) {
  if (!include.length || include.length >= all.length) return "all";
  return include.length === 1 ? include[0] : `${include.length} of ${all.length}`;
}

function WellChip({ well, id, index, count }: { well: PivotWell; id: string; index: number; count: number }) {
  const ctx = useBuilder();
  const field = ctx.map.get(id);
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: `chip:${well}:${id}`, data: { fieldId: id, from: well } satisfies Drag });
  if (!field) return null;
  const layout = ctx.layout;
  const value = well === "values" ? layout.values.find((v) => v.field === id) : undefined;
  const label = value && isMeasure(field) ? valueLabel(field, value.agg) : field.label;
  const all = ctx.dimValues[id] ?? [];
  const filter = well === "filters" ? layout.filters.find((f) => f.field === id) : undefined;
  const summary = filter ? filterSummary(filter.include, all) : "";

  const remove = () => {
    const next = removeField(layout, id, well);
    const ids = wellIds(next, well);
    ctx.apply(next, `${label} removed from ${WELL_LABEL[well]}.`);
    ctx.focusChip(well, ids[Math.min(index, ids.length - 1)] ?? null);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0;
    if (step) {
      e.preventDefault();
      const to = index + step;
      if (to < 0 || to >= count) return;
      ctx.apply(reorder(layout, well, index, to), `${label} moved to position ${to + 1} of ${count} in ${WELL_LABEL[well]}.`);
      ctx.focusChip(well, id);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove();
    }
  };
  const swallow = (e: { preventDefault(): void }) => {
    if (ctx.dropped.current) e.preventDefault();
  };

  const mainProps = {
    type: "button" as const,
    "data-main": "true",
    onKeyDown,
    onClick: swallow,
    className: cn("inline-flex min-w-0 items-center gap-1.5 rounded-sm", focusRing),
  };
  const inner = (
    <>
      <FieldGlyph field={field} />
      <span className="truncate">{label}</span>
      {filter && <span className="text-muted-foreground">{summary}</span>}
    </>
  );

  let main: ReactNode;
  if (well === "filters" && isDimension(field)) {
    const include = filter?.include.length ? filter.include : all;
    const allOn = include.length >= all.length;
    const toggle = (v: string) => {
      const next = include.includes(v) ? include.filter((x) => x !== v) : all.filter((x) => include.includes(x) || x === v);
      if (!next.length) return;
      ctx.apply(setInclude(layout, id, next), `${field.label} filter: ${filterSummary(next, all)}.`);
    };
    const move = (to: "rows" | "columns") => ctx.apply(placeField(removeField(layout, id, "filters"), ctx.fields, id, to), `${field.label} moved to ${WELL_LABEL[to]}.`);
    main = (
      <Popover
        aria-label={`${field.label} values`}
        className="w-64 p-3"
        trigger={<button {...mainProps} aria-label={`${field.label} filter, ${summary}. Arrow keys reorder, Delete removes, Enter chooses values.`}>{inner}</button>}
      >
        <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 border-border p-0">
          <legend className="mb-0.5 p-0 text-[13px] font-medium">Keep {field.label.toLowerCase()} values</legend>
          <Checkbox
            size="sm"
            label="Show all"
            checked={allOn}
            indeterminate={!allOn}
            onChange={() => ctx.apply(setInclude(layout, id, allOn ? all.slice(0, 1) : all), `${field.label} filter: ${allOn ? filterSummary(all.slice(0, 1), all) : "all"}.`)}
          />
          <div className="flex flex-col gap-2.5 pl-5.5">
            {all.map((v) => (
              <Checkbox key={v} size="sm" label={v} value={v} checked={include.includes(v)} onChange={() => toggle(v)} />
            ))}
          </div>
        </fieldset>
        <div className="mt-2 flex flex-wrap gap-1 border-t pt-2">
          <Button variant="ghost" size="sm" onClick={() => move("rows")}>
            Move to rows
          </Button>
          <Button variant="ghost" size="sm" onClick={() => move("columns")}>
            Move to columns
          </Button>
          <Button variant="ghost" size="sm" onClick={remove}>
            Remove
          </Button>
        </div>
      </Popover>
    );
  } else {
    let items: MenuItem[] | MenuSection[];
    if (well === "values" && isMeasure(field) && value) {
      const aggs = aggMenu(field);
      const sections: MenuSection[] = [];
      if (aggs.length)
        sections.push({ id: "agg", label: "Summarize by", items: aggs.map((a) => ({ id: `agg:${a}`, label: AGG_LABEL[a], kind: "radio" as const, checked: value.agg === a })) });
      sections.push({ id: "more", items: [{ id: "heat", label: "Heat shading", kind: "switch", checked: value.heat !== false }, { id: "remove", label: "Remove", danger: true }] });
      items = sections;
    } else {
      const to: "rows" | "columns" = well === "rows" ? "columns" : "rows";
      items = [
        { id: "move", label: `Move to ${WELL_LABEL[to]}` },
        ...(layout.filters.some((f) => f.field === id) ? [] : [{ id: "filter", label: "Filter by this field" }]),
        { id: "remove", label: "Remove" },
      ];
    }
    main = (
      <Menu
        aria-label={`${label}: options`}
        items={items}
        onSelect={(item) => {
          if (item.id === "remove") return remove();
          if (item.id === "heat") return ctx.apply(setHeat(layout, id, value?.heat === false), `${label} heat shading ${value?.heat === false ? "on" : "off"}.`);
          if (item.id.startsWith("agg:")) {
            const agg = item.id.slice(4) as PivotAgg;
            return ctx.apply(setAgg(layout, id, agg), `${valueLabel(field as PivotMeasure, agg)} summarized.`);
          }
          if (item.id === "move") {
            const to = well === "rows" ? "columns" : "rows";
            return ctx.apply(placeField(layout, ctx.fields, id, to), `${field.label} moved to ${WELL_LABEL[to]}.`);
          }
          if (item.id === "filter") ctx.apply(placeField(layout, ctx.fields, id, "filters", undefined, ctx.dimValues), `${field.label} added to Filters.`);
        }}
        trigger={<button {...mainProps} aria-label={`${label}. Arrow keys reorder, Delete removes, Enter for options.`}>{inner}</button>}
      />
    );
  }

  return (
    <li ref={setNodeRef} data-chip="true" data-chip-index={index} data-chip-key={`${well}:${id}`} data-field-id={id} data-well={well} className={cn("max-w-full", isDragging && "opacity-40")}>
      <div className={cn(chipShell, "pr-1", well === "filters" ? "border-primary/40" : "border-border")} {...listeners}>
        {main}
        <button
          type="button"
          data-no-drag="true"
          aria-label={well === "filters" ? `Remove ${field.label} filter` : `Remove ${label}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={remove}
          className={cn("grid size-5 shrink-0 place-items-center rounded-[5px] text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
        >
          <CloseIcon className="size-3" />
        </button>
      </div>
    </li>
  );
}

function Well({ well }: { well: PivotWell }) {
  const ctx = useBuilder();
  const ids = wellIds(ctx.layout, well);
  const { drag, over } = ctx;
  const dragField = drag ? ctx.map.get(drag.fieldId) : undefined;
  const valid = !drag || canDrop(dragField, well);
  const target = over.kind === "well" && over.well === well;
  const slot = target ? over.index : -1;

  const rows: ReactNode[] = [];
  let before = 0;
  const slotEl = (
    <li key="slot" aria-hidden="true" data-slot="true" className="h-8 w-20 rounded-[9px] border border-dashed border-primary/60 bg-primary/5" />
  );
  ids.forEach((id, i) => {
    const isDragged = drag?.fieldId === id && drag.from === well;
    if (!isDragged && before === slot) rows.push(slotEl);
    rows.push(<WellChip key={id} well={well} id={id} index={i} count={ids.length} />);
    if (!isDragged) before++;
  });
  if (slot >= before && slot !== -1 && !rows.includes(slotEl)) rows.push(slotEl);

  return (
    <section
      data-well={well}
      tabIndex={-1}
      role="group"
      aria-label={`${WELL_LABEL[well]}, ${ids.length} ${ids.length === 1 ? "field" : "fields"}`}
      className={cn(
        "flex min-h-[72px] flex-col gap-1.5 rounded-lg border p-2 outline-none transition-[background-color,box-shadow,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
        !drag && "border-dashed",
        drag && valid && !target && "border-dashed border-primary/40",
        target && "border-solid border-primary bg-muted/60 ring-2 ring-primary/30",
        drag && !valid && "cursor-not-allowed border-dashed border-muted opacity-40",
      )}
    >
      <h4 className="text-[12.5px] font-medium text-muted-foreground">{WELL_LABEL[well]}</h4>
      <ul className="flex flex-wrap gap-1.5">{rows}</ul>
      {!ids.length && slot === -1 && <p className="text-[12.5px] text-muted-foreground">Drop a {well === "values" ? "measure" : "dimension"} here</p>}
    </section>
  );
}

export function PivotWells() {
  return (
    <div className="grid grid-cols-1 gap-2 @xl:grid-cols-2">
      {WELLS.map((w) => (
        <Well key={w} well={w} />
      ))}
    </div>
  );
}
