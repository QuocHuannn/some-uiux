"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-paste-dialog.tsx @95bb8b1.

import { type ReactTable, type RowData, Subscribe } from "@tanstack/react-table";
import { memo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import type { DataGridFeatures } from "./data-grid-features";
import type { PasteDialogState } from "./data-grid-types";

interface DataGridPasteDialogProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
}

/** Asks whether a paste that runs past the last row should add rows or stop at the edge. */
export function DataGridPasteDialog<TData extends RowData>({ table }: DataGridPasteDialogProps<TData>) {
  return <Subscribe source={table.atoms.pasteDialog}>{(pasteDialog) => (pasteDialog.open ? <PasteDialog table={table} pasteDialog={pasteDialog} /> : null)}</Subscribe>;
}

interface PasteDialogProps<TData extends RowData> extends DataGridPasteDialogProps<TData> {
  pasteDialog: PasteDialogState;
}

const PasteDialog = memo(PasteDialogImpl, (prev, next) => {
  if (prev.table !== next.table) return false;
  if (prev.pasteDialog.open !== next.pasteDialog.open) return false;
  if (!next.pasteDialog.open) return true;
  return prev.pasteDialog.rowsNeeded === next.pasteDialog.rowsNeeded;
}) as typeof PasteDialogImpl;

function PasteDialogImpl<TData extends RowData>({ table, pasteDialog }: PasteDialogProps<TData>) {
  const [choice, setChoice] = useState("expand");
  const n = pasteDialog.rowsNeeded;
  const rows = `${n} row${n === 1 ? "" : "s"}`;

  return (
    <Dialog
      open={pasteDialog.open}
      onOpenChange={(open) => {
        if (!open) table.resetPasteDialog(true);
      }}
      title="Add more rows?"
      description={
        <>
          The clipboard needs <strong className="font-medium text-foreground">{rows}</strong> more than the grid has.
        </>
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => table.resetPasteDialog(true)}>
            Cancel
          </Button>
          <Button data-autofocus onClick={() => void table.pasteCells({ expandRows: choice === "expand" })}>
            Paste
          </Button>
        </>
      }
    >
      <div data-grid-popover="">
        <RadioGroup
          legend="Paste mode"
          value={choice}
          onValueChange={setChoice}
          options={[
            { value: "expand", label: "Create new rows", description: `Add ${rows} and paste everything.` },
            { value: "no-expand", label: "Keep current rows", description: "Paste only what fits in the existing rows." },
          ]}
        />
      </div>
    </Dialog>
  );
}
