"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-keyboard-shortcuts.tsx @6254143.

import type { ReactTable, RowData } from "@tanstack/react-table";

import * as React from "react";

import type { DataGridFeatures } from "./data-grid-features";

import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { SearchIcon } from "lucide-react";
import { platform, useIsHydrated } from "./data-grid-dom";
import { getIsInGridScope } from "./data-grid-scope";

const SHORTCUT_KEY = "/";

interface ShortcutGroup {
  title: string;
  shortcuts: {
    keys: string[];
    description: string;
  }[];
}

interface DataGridKeyboardShortcutsProps<TData extends RowData> {
  table?: ReactTable<DataGridFeatures, TData, unknown>;
  enableSearch?: boolean;
  enableUndoRedo?: boolean;
  enableCut?: boolean;
  enablePaste?: boolean;
  enableRowCreation?: boolean;
  enableRowDeletion?: boolean;
  /** Controlled open state (Ctrl/⌘ + / always opens it). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const DataGridKeyboardShortcuts = React.memo(
  DataGridKeyboardShortcutsImpl,
) as typeof DataGridKeyboardShortcutsImpl;

function DataGridKeyboardShortcutsImpl<TData extends RowData>({
  table,
  enableSearch,
  enableUndoRedo,
  enableCut,
  enablePaste,
  enableRowCreation,
  enableRowDeletion,
  open: openProp,
  onOpenChange: onOpenChangeProp,
}: DataGridKeyboardShortcutsProps<TData>) {
  const canSearch = enableSearch ?? !!table?.options.enableSearch;
  const canUndoRedo = enableUndoRedo ?? !!table?.getIsUndoRedoEnabled();
  const canCut = enableCut ?? (!table || table.getCanCut());
  const canPaste = enablePaste ?? !!table?.getCanPaste();
  const canAddRows = enableRowCreation ?? !!table?.getCanAddRows();
  const canDeleteRows = enableRowDeletion ?? !!table?.getCanDeleteRows();
  const canEditCells = !table || table.getCanEditCells();
  const [ownOpen, setOwnOpen] = React.useState(false);
  const open = openProp ?? ownOpen;
  const [input, setInput] = React.useState("");
  const onOpenChangeRef = React.useRef(onOpenChangeProp);
  React.useEffect(() => {
    onOpenChangeRef.current = onOpenChangeProp;
  });
  const setOpen = React.useCallback((next: boolean) => {
    setOwnOpen(next);
    onOpenChangeRef.current?.(next);
  }, []);

  // The platform is only known on the client; the server renders the non-Mac labels.
  const isMac = useIsHydrated() && platform.isMac;

  const modKey = isMac ? "⌘" : "Ctrl";
  const altKey = isMac ? "⌥" : "Alt";

  const onOpenChange = React.useCallback(
    (isOpen: boolean) => {
      setOpen(isOpen);
      if (!isOpen) setInput("");
    },
    [setOpen],
  );

  const onInputChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setInput(event.target.value);
    },
    [],
  );

  const shortcutGroups: ShortcutGroup[] = React.useMemo(
    () => [
      {
        title: "Navigation",
        shortcuts: [
          {
            keys: ["↑", "↓", "←", "→"],
            description: "Navigate between cells",
          },
          {
            keys: ["Tab"],
            description: "Leave the grid (next control after it)",
          },
          {
            keys: ["Shift", "Tab"],
            description: "Leave the grid (control before it)",
          },
          {
            keys: ["Home"],
            description: "Move to first column",
          },
          {
            keys: ["End"],
            description: "Move to last column",
          },
          {
            keys: [modKey, "↑"],
            description: "Move to first row (same column)",
          },
          {
            keys: [modKey, "↓"],
            description: "Move to last row (same column)",
          },
          {
            keys: [modKey, "←"],
            description: "Move to first column (same row)",
          },
          {
            keys: [modKey, "→"],
            description: "Move to last column (same row)",
          },
          {
            keys: [modKey, "Home"],
            description: "Move to first cell",
          },
          {
            keys: [modKey, "End"],
            description: "Move to last cell",
          },
          {
            keys: ["PgUp"],
            description: "Move up one page",
          },
          {
            keys: ["PgDn"],
            description: "Move down one page",
          },
          {
            keys: [altKey, "↑"],
            description: "Scroll up one page",
          },
          {
            keys: [altKey, "↓"],
            description: "Scroll down one page",
          },
          {
            keys: [altKey, "PgUp"],
            description: "Scroll left one page of columns",
          },
          {
            keys: [altKey, "PgDn"],
            description: "Scroll right one page of columns",
          },
        ],
      },
      {
        title: "Columns",
        shortcuts: [
          {
            keys: [altKey, "→"],
            description: "Widen column (when header focused)",
          },
          {
            keys: [altKey, "←"],
            description: "Narrow column (when header focused)",
          },
          {
            keys: ["Shift", "→"],
            description: "Move column right (when header focused)",
          },
          {
            keys: ["Shift", "←"],
            description: "Move column left (when header focused)",
          },
        ],
      },
      {
        title: "Selection",
        shortcuts: [
          {
            keys: ["Space"],
            description: "Toggle row selection (in select column)",
          },
          {
            keys: ["Shift", "↑↓←→"],
            description: "Extend selection",
          },
          {
            keys: [modKey, "Shift", "↑"],
            description: "Select to top of table",
          },
          {
            keys: [modKey, "Shift", "↓"],
            description: "Select to bottom of table",
          },
          {
            keys: [modKey, "Shift", "←"],
            description: "Select to first column",
          },
          {
            keys: [modKey, "Shift", "→"],
            description: "Select to last column",
          },
          {
            keys: [modKey, "A"],
            description: "Select all cells",
          },
          {
            keys: [modKey, "Click"],
            description: "Toggle cell selection",
          },
          {
            keys: ["Shift", "Click"],
            description: "Select range",
          },
          {
            keys: ["Esc"],
            description: "Clear selection",
          },
        ],
      },
      {
        title: "Editing",
        shortcuts: [
          {
            keys: ["Enter"],
            description: "Start editing cell",
          },
          {
            keys: ["F2"],
            description: "Start editing cell",
          },
          {
            keys: ["Double Click"],
            description: "Start editing cell",
          },
          {
            keys: ["Tab"],
            description: "While editing: save and move to the next cell",
          },
          {
            keys: [modKey, "Enter"],
            description: "Open link (in URL cell)",
          },
          ...(canAddRows
            ? [
                {
                  keys: ["Shift", "Enter"],
                  description: "Insert row below",
                },
              ]
            : []),
          {
            keys: [modKey, "C"],
            description: "Copy selected cells",
          },
          ...(canCut
            ? [
                {
                  keys: [modKey, "X"],
                  description: "Cut selected cells",
                },
              ]
            : []),
          ...(canPaste
            ? [
                {
                  keys: [modKey, "V"],
                  description: "Paste cells",
                },
              ]
            : []),
          ...(canEditCells
            ? [
                {
                  keys: ["Delete"],
                  description: "Clear selected cells",
                },
                {
                  keys: ["Backspace"],
                  description: "Clear selected cells",
                },
              ]
            : []),
          ...(canDeleteRows
            ? [
                {
                  keys: [modKey, "Backspace"],
                  description: "Delete selected rows",
                },
                {
                  keys: [modKey, "Delete"],
                  description: "Delete selected rows",
                },
              ]
            : []),
          ...(canUndoRedo
            ? [
                {
                  keys: [modKey, "Z"],
                  description: "Undo last action",
                },
                {
                  keys: [modKey, "Shift", "Z"],
                  description: "Redo last action",
                },
              ]
            : []),
        ],
      },
      ...(canSearch
        ? [
            {
              title: "Search",
              shortcuts: [
                {
                  keys: [modKey, "F"],
                  description: "Open search",
                },
                {
                  keys: ["Enter"],
                  description: "Next match",
                },
                {
                  keys: ["Shift", "Enter"],
                  description: "Previous match",
                },
                {
                  keys: ["Esc"],
                  description: "Close search",
                },
              ],
            },
          ]
        : []),
      {
        title: "Filtering",
        shortcuts: [
          {
            keys: [modKey, "Shift", "F"],
            description: "Toggle the filter menu",
          },
          {
            keys: ["Backspace"],
            description: "Remove filter (when focused)",
          },
          {
            keys: ["Delete"],
            description: "Remove filter (when focused)",
          },
        ],
      },
      {
        title: "Sorting",
        shortcuts: [
          {
            keys: [modKey, "Shift", "S"],
            description: "Toggle the sort menu",
          },
          {
            keys: ["Backspace"],
            description: "Remove sort (when focused)",
          },
          {
            keys: ["Delete"],
            description: "Remove sort (when focused)",
          },
        ],
      },
      {
        title: "General",
        shortcuts: [
          {
            keys: [modKey, "/"],
            description: "Show keyboard shortcuts",
          },
        ],
      },
    ],
    [
      modKey,
      altKey,
      canSearch,
      canUndoRedo,
      canCut,
      canPaste,
      canAddRows,
      canDeleteRows,
      canEditCells,
    ],
  );

  const filteredGroups = React.useMemo(() => {
    if (!input.trim()) return shortcutGroups;

    const query = input.toLowerCase();
    return shortcutGroups
      .map((group) => ({
        ...group,
        shortcuts: group.shortcuts.filter(
          (shortcut) =>
            shortcut.description.toLowerCase().includes(query) ||
            shortcut.keys.some((key) => key.toLowerCase().includes(query)),
        ),
      }))
      .filter((group) => group.shortcuts.length > 0);
  }, [shortcutGroups, input]);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // With a table, only that grid's area opens its dialog (a page can hold several grids).
      if (table && !getIsInGridScope(table, event.target)) return;
      if ((event.ctrlKey || event.metaKey) && event.key === SHORTCUT_KEY) {
        event.preventDefault();
        setOpen(true);
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setOpen, table]);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      sheet
      title="Keyboard shortcuts"
      description="Move, select, edit and search the grid without a mouse."
      bodyClassName="flex flex-col gap-3 px-5 pb-5 pt-2"
    >
      <div data-grid-popover="" className="contents">
        <Input
          aria-label="Search shortcuts"
          data-autofocus
          size="sm"
          icon={<SearchIcon />}
          placeholder="Search shortcuts…"
          value={input}
          onChange={onInputChange}
        />
        <div className="h-[min(48vh,420px)] overflow-y-auto overscroll-contain rounded-[10px]">
          {filteredGroups.length === 0 ? (
            <div role="status" className="flex h-full flex-col items-center justify-center gap-1 text-center">
              <div className="font-medium">No shortcuts found</div>
              <p className="text-muted-foreground">Try another word, like “copy” or “row”.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {filteredGroups.map((shortcutGroup) => (
                <section key={shortcutGroup.title} className="flex flex-col gap-2">
                  <h3 className="text-[12.5px] font-medium text-muted-foreground">{shortcutGroup.title}</h3>
                  <div className="divide-y rounded-[10px] border">
                    {shortcutGroup.shortcuts.map((shortcut, index) => (
                      <ShortcutCard key={index} keys={shortcut.keys} description={shortcut.description} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}

function ShortcutCard({ keys, description }: ShortcutGroup["shortcuts"][number]) {
  return (
    <div className="flex items-center gap-4 px-3 py-2">
      <span className="min-w-0 flex-1">{description}</span>
      <span className="flex flex-none items-center gap-1">
        {keys.map((key, index) => (
          <React.Fragment key={key}>
            {index > 0 && <span className="text-[11px] text-muted-foreground" aria-hidden="true">+</span>}
            <Kbd>{key}</Kbd>
          </React.Fragment>
        ))}
      </span>
    </div>
  );
}
