"use client";

import { useCallback, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Menu } from "@/components/ui/some-uiux/menu";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ChevronIcon } from "./pivot-icons";
import { HEAT_MAX, HEAT_MIN, type PivotModel, type PivotRow } from "./pivot-engine";

export const HEAT_HUE = "oklch(0.62 0.16 265";
export const heatColor = (t: number) => `${HEAT_HUE} / ${(HEAT_MIN + t * (HEAT_MAX - HEAT_MIN)).toFixed(3)})`;
export const HEAT_GRADIENT = `linear-gradient(to right, ${HEAT_HUE} / ${HEAT_MIN}), ${HEAT_HUE} / ${HEAT_MAX}))`;

const HEAD_H = 33;

export interface PivotTableProps {
  model: PivotModel;
  caption: string;
  /** Height in px before the table scrolls; omit to fill the parent (full screen). */
  maxHeight?: number;
  collapsed: ReadonlySet<string>;
  onToggle: (key: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  /** Without it the cell menu has no "Open runs". */
  canOpenRuns: boolean;
  onCellAction: (type: "filter" | "open-runs", rowPath: string[], columnPath: string[]) => void;
}

interface OpenCell {
  row: PivotRow;
  cell: number;
  rect: { left: number; top: number; width: number; height: number };
  el: HTMLElement;
}

export function PivotTable({ model, caption, maxHeight, collapsed, onToggle, onExpandAll, onCollapseAll, canOpenRuns, onCellAction }: PivotTableProps) {
  const nv = model.values.length;
  const hasGroups = model.rowFields.length > 1;
  const visible = useMemo(() => model.rows.filter((r) => !r.ancestors.some((a) => collapsed.has(a))), [model.rows, collapsed]);
  const headerCount = model.headerRows.length + (model.showMeasureRow ? 1 : 0);
  const corner = model.rowFields.map((f) => f.label).join(" / ");

  const [active, setActive] = useState({ r: 0, c: 0 });
  const [open, setOpen] = useState<OpenCell | null>(null);
  const tbody = useRef<HTMLTableSectionElement>(null);

  const colInfo = useCallback(
    (cell: number) => {
      const ci = Math.floor(cell / nv);
      const total = ci >= model.columns.length;
      const path = total ? [] : model.columns[ci].path;
      const measure = model.values[cell % nv];
      const name = total ? "Total" : path.join(" / ");
      return { total, path, name, measure, label: [name, nv > 1 ? measure.label : ""].filter(Boolean).join(" ") || measure.label };
    },
    [model.columns, model.values, nv],
  );

  const focusCell = (r: number, c: number) => {
    const el = tbody.current?.querySelector<HTMLElement>(`[data-r="${r}"][data-c="${c}"]`);
    if (!el) return false;
    setActive({ r, c });
    el.focus();
    return true;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTableSectionElement>) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>("[data-c]");
    if (!t) return;
    const r = Number(t.dataset.r);
    const c = Number(t.dataset.c);
    const last = model.cellsPerRow - 1;
    const moves: Record<string, [number, number]> = { ArrowUp: [r - 1, c], ArrowDown: [r + 1, c], ArrowLeft: [r, c - 1], ArrowRight: [r, c + 1], Home: [r, 0], End: [r, last] };
    const to = moves[e.key];
    if (!to) return;
    e.preventDefault();
    focusCell(to[0], Math.max(0, Math.min(last, to[1])));
  };

  const items = [
    { id: "filter", label: "Filter to this" },
    ...(canOpenRuns && open ? [{ id: "open-runs", label: `Open runs (${open.row.cells[open.cell].count.toLocaleString("en-US")})` }] : []),
  ];
  const openInfo = open ? colInfo(open.cell) : null;
  const menuLabel = open && openInfo ? `${[...open.row.path.slice(-1), openInfo.label].join(", ")}: ${open.row.cells[open.cell].text}` : "Cell actions";

  return (
    <>
      {hasGroups && (
        <div className="flex items-center justify-end gap-1 text-[12.5px] text-muted-foreground">
          <button type="button" onClick={onExpandAll} className={cn("rounded-[4px] px-1 underline underline-offset-2 hover:text-foreground", focusRing)}>
            Expand all
          </button>
          <button type="button" onClick={onCollapseAll} className={cn("rounded-[4px] px-1 underline underline-offset-2 hover:text-foreground", focusRing)}>
            Collapse all
          </button>
        </div>
      )}
      <div className={cn("relative", maxHeight === undefined && "min-h-0 flex-1")}>
        <div
          role="region"
          aria-label="Pivot table"
          tabIndex={0}
          className={cn("overflow-auto rounded-lg border border-border @max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%-20px),transparent)]", maxHeight === undefined && "h-full", focusRing)}
          style={maxHeight === undefined ? undefined : { maxHeight }}
        >
          <table className="w-max min-w-full border-separate border-spacing-0 text-[13px] tabular-nums">
            <caption className="sr-only">{caption}</caption>
            <thead>
              {model.headerRows.map((cells, level) => (
                <tr key={level}>
                  {level === 0 && (
                    <th scope="col" rowSpan={headerCount} className="sticky left-0 top-0 z-30 min-w-40 border-b border-r bg-muted px-3 py-2 text-left align-bottom text-[12.5px] font-medium text-muted-foreground">
                      {corner}
                    </th>
                  )}
                  {cells.map((c, i) => (
                    <th
                      key={c.key}
                      scope="col"
                      colSpan={c.span}
                      rowSpan={c.rowSpan}
                      style={{ top: level * HEAD_H }}
                      className={cn("sticky z-20 h-[33px] border-b bg-muted px-3 py-2 text-center text-[12.5px] font-medium text-muted-foreground", i > 0 && "border-l")}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              ))}
              {model.showMeasureRow && (
                <tr>
                  {model.headerRows.length === 0 && (
                    <th scope="col" className="sticky left-0 top-0 z-30 min-w-40 border-b border-r bg-muted px-3 py-2 text-left align-bottom text-[12.5px] font-medium text-muted-foreground">
                      {corner}
                    </th>
                  )}
                  {Array.from({ length: model.cellsPerRow }, (_, i) => (
                    <th key={i} scope="col" style={{ top: model.headerRows.length * HEAD_H }} className="sticky z-20 h-[33px] border-b bg-muted px-3 py-2 text-right text-[12.5px] font-medium text-muted-foreground">
                      {model.values[i % nv].label}
                    </th>
                  ))}
                </tr>
              )}
            </thead>
            <tbody ref={tbody} onKeyDown={onKeyDown}>
              {visible.map((row, vr) => {
                const group = !row.leaf;
                const isCollapsed = collapsed.has(row.key);
                return (
                  <tr key={row.key} className={group ? "bg-muted/40 font-medium" : ""}>
                    <th
                      scope="row"
                      style={{ paddingLeft: 12 + row.depth * 16 }}
                      className={cn("sticky left-0 z-10 border-b border-r px-3 py-1.5 text-left", group ? "bg-muted font-medium" : "bg-background font-normal")}
                    >
                      {group ? (
                        <button type="button" aria-expanded={!isCollapsed} onClick={() => onToggle(row.key)} className={cn("-ml-1 inline-flex items-center gap-1 rounded-sm pr-1", focusRing)}>
                          <ChevronIcon className={cn("size-3.5 shrink-0 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", !isCollapsed && "rotate-90")} />
                          <span>{row.label}</span>
                          <span className="sr-only">{isCollapsed ? "collapsed" : "expanded"}</span>
                        </button>
                      ) : (
                        row.label
                      )}
                    </th>
                    {row.cells.map((cell, ci) => {
                      const info = colInfo(ci);
                      const style: CSSProperties | undefined = cell.heat === null ? undefined : { backgroundColor: heatColor(cell.heat) };
                      return (
                        <td key={ci} className={cn("border-b p-0.5 text-right", info.total && "border-l bg-muted/30 font-medium")}>
                          {cell.count ? (
                            <button
                              type="button"
                              data-r={vr}
                              data-c={ci}
                              tabIndex={active.r === vr && active.c === ci ? 0 : -1}
                              aria-label={`${cell.text}. ${row.label}, ${info.label}. Press Enter for actions.`}
                              aria-haspopup="menu"
                              aria-expanded={open?.row.key === row.key && open.cell === ci}
                              style={style}
                              onFocus={() => setActive({ r: vr, c: ci })}
                              onClick={(e) => {
                                const el = e.currentTarget;
                                const b = el.getBoundingClientRect();
                                setOpen({ row, cell: ci, el, rect: { left: b.left, top: b.top, width: b.width, height: b.height } });
                              }}
                              className={cn("block w-full rounded-md px-2.5 py-1 text-right hover:bg-foreground/5", focusRing)}
                            >
                              {cell.text}
                            </button>
                          ) : (
                            <span aria-hidden="true" className="block px-2.5 py-1 text-muted-foreground/50">
                              –
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="font-semibold">
                <th scope="row" className="sticky bottom-0 left-0 z-20 border-r border-t bg-muted px-3 py-2 text-left">
                  Grand total
                </th>
                {model.grand.cells.map((cell, i) => (
                  <td key={i} className="sticky bottom-0 z-10 border-t bg-muted px-3 py-2 text-right">
                    {cell.text}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      {/* One menu for every cell, anchored to the cell that opened it. */}
      <Menu
        aria-label={menuLabel}
        open={open !== null}
        onOpenChange={(v) => {
          if (v) return;
          const el = open?.el;
          setOpen(null);
          // The menu returns focus to its anchor; give it back to the cell.
          requestAnimationFrame(() => {
            if (el?.isConnected && (document.activeElement === document.body || !document.activeElement)) el.focus();
          });
        }}
        trigger={<span aria-hidden="true" className="pointer-events-none fixed" style={open ? { ...open.rect } : { left: 0, top: 0, width: 0, height: 0 }} />}
        items={items}
        align="start"
        side="bottom"
        onSelect={(item) => {
          if (!open || !openInfo) return;
          onCellAction(item.id === "filter" ? "filter" : "open-runs", open.row.path, openInfo.path);
        }}
      />
    </>
  );
}
