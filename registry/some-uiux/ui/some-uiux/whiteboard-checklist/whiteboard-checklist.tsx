"use client";
/** @registry name="whiteboard-checklist" type="ui" title="Whiteboard checklist" description="A checklist object kind for the AI whiteboard: its own type, tool and view, installed as one module and one entry in the kinds list." */

import { cn } from "@/lib/some-uiux/utils";
import { newId, type Sized } from "@/components/ui/some-uiux/ai-whiteboard/whiteboard-model";
import { TextEdit, svgText, wrapLines, type BoardKind, type KindRenderProps, type KindSpec } from "@/components/ui/some-uiux/ai-whiteboard/whiteboard-kinds";

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}
export interface Checklist extends Sized {
  type: "checklist";
  title: string;
  items: ChecklistItem[];
}

// One line adds the type to the document type. No core file is edited.
declare module "@/components/ui/some-uiux/ai-whiteboard/whiteboard-model" {
  interface BoardObjectMap {
    checklist: Checklist;
  }
}

const HEAD = 36;
const ROW = 28;
const FOOT = 12;
/** The height a checklist needs for `n` rows. */
export const checklistHeight = (n: number) => HEAD + n * ROW + FOOT;

/** The pure half: no screen. What applyOps, the export, `boardToContext` and the AI read. */
export const checklistSpec: KindSpec<Checklist> = {
  type: "checklist",
  textField: "title",
  // Its rows set the height.
  resize: "width",
  create: (i) => ({ type: "checklist", id: newId("cl"), title: "Checklist", items: [], ...i, h: checklistHeight(i.items?.length ?? 0), w: i.w ?? 270 }) as Checklist,
  svg: (o, at) => {
    const rows = o.items
      .map((it, n) => {
        const y = at.y + HEAD + n * ROW + ROW / 2;
        const box = `<rect x="${at.x + 12}" y="${y - 8}" width="16" height="16" rx="5" fill="${it.done ? "#18181b" : "none"}" stroke="#a1a1aa"/>`;
        return `${box}${svgText(it.text, { x: at.x + 36, y: y - 8, w: o.w - 48, h: 16 }, 13, it.done ? "#71717a" : "#111", "start").replace(/y="[\d.]+"/, `y="${y + 4}"`)}`;
      })
      .join("");
    const done = o.items.filter((i) => i.done).length;
    return `<rect x="${at.x}" y="${at.y}" width="${o.w}" height="${o.h}" rx="12" fill="#fff" stroke="#e4e4e7"/>${svgText(o.title, { x: at.x + 12, y: at.y + 8, w: o.w - 60, h: 20 }, 12.5, "#111", "start")}<text x="${at.x + o.w - 12}" y="${at.y + 22}" text-anchor="end" font-family="system-ui, sans-serif" font-size="11.5" fill="#71717a">${done}/${o.items.length}</text>${rows}`;
  },
  context: (o) => `checklist ${o.id} "${o.title}" ${o.items.filter((i) => i.done).length}/${o.items.length} done: ${o.items.map((i) => `[${i.done ? "x" : " "}] ${i.text}`).join("; ")}`,
};

function ChecklistView({ object, patch, editing, done }: KindRenderProps<Checklist>) {
  const count = object.items.filter((i) => i.done).length;
  const toggle = (id: string) => patch({ items: object.items.map((it) => (it.id === id ? { ...it, done: !it.done } : it)) });
  return (
    <div className="flex size-full flex-col rounded-xl border bg-card text-card-foreground shadow-xs">
      <div className="flex shrink-0 items-center justify-between px-3 text-[12.5px] font-medium" style={{ height: HEAD }}>
        {editing ? <TextEdit value={object.title} onCommit={(title) => (patch({ title }), done())} className="text-left" /> : <span className="truncate">{object.title}</span>}
        <span className="text-[11.5px] text-muted-foreground tabular-nums" aria-label={`${count} of ${object.items.length} done`}>
          {count}/{object.items.length}
        </span>
      </div>
      <ul className="min-h-0 flex-1">
        {object.items.map((it) => (
          <li key={it.id} className="flex items-center gap-2 px-3 text-[13px]" style={{ height: ROW }}>
            <button
              type="button"
              role="checkbox"
              aria-checked={it.done}
              aria-label={it.text}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => toggle(it.id)}
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-[5px] ring-1 ring-inset transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) disabled:opacity-60 pointer-coarse:size-5",
                it.done ? "bg-foreground text-background ring-transparent" : "ring-[color-mix(in_srgb,var(--foreground)_30%,transparent)]",
              )}
            >
              {it.done && (
                <svg viewBox="0 0 16 16" aria-hidden className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3.5 8.5l3 3 6-7" />
                </svg>
              )}
            </button>
            <span className={cn("min-w-0 truncate", it.done && "text-muted-foreground line-through")}>{it.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Add to the board with `kinds={[...builtinKinds, checklistKind]}`. */
export const checklistKind: BoardKind<Checklist> = {
  ...checklistSpec,
  label: "Checklist",
  render: ChecklistView,
  editable: true,
  tools: [
    {
      id: "checklist",
      label: "Checklist",
      key: "l",
      mode: "box",
      size: { w: 270, h: checklistHeight(3) },
      edit: true,
      order: 65,
      icon: <path d="M3.5 5.5l1.5 1.5 2.5-3M3.5 11.5l1.5 1.5 2.5-3M10.5 5.5h6M10.5 11.5h6M3.5 17h4M10.5 17h6" />,
      make: (b) => checklistSpec.create({ ...b, title: "Checklist", items: [1, 2, 3].map((n) => ({ id: newId("ci"), text: `Item ${n}`, done: false })) }),
    },
  ],
};

export { wrapLines };
