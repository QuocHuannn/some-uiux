"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { TransferList, type TransferItem } from "@/components/ui/some-uiux/transfer-list/transfer-list";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Limit and custom rows";

interface Column extends TransferItem {
  kind: "text" | "number" | "date" | "tag";
}

const COLUMNS: Column[] = [
  { id: "sku", label: "SKU", kind: "text" },
  { id: "name", label: "Product name", kind: "text" },
  { id: "stock", label: "On hand", kind: "number" },
  { id: "reorder", label: "Reorder point", kind: "number" },
  { id: "bin", label: "Bin location", kind: "text" },
  { id: "supplier", label: "Supplier", kind: "tag" },
  { id: "received", label: "Last received", kind: "date" },
  { id: "cost", label: "Unit cost", kind: "number" },
  { id: "category", label: "Category", kind: "tag" },
  { id: "expires", label: "Expiry date", kind: "date" },
  { id: "weight", label: "Shipping weight", kind: "number" },
  { id: "notes", label: "Picker notes with a very long column title that has to truncate", kind: "text" },
];
const KIND = { text: "Aa", number: "12", date: "Day", tag: "Tag" } as const;

export default function LimitExample() {
  const [state, setState] = useState("default");
  const [search, setSearch] = useState("on");
  const [shown, setShown] = useState(["sku", "name", "stock"]);
  return (
    <>
      <div className="mx-auto grid w-full max-w-2xl gap-3 p-4 sm:p-5">
        <FormField label="Columns on the stock table" hint="Up to five fit on a handheld scanner." disabled={state === "disabled"}>
          <TransferList
            items={COLUMNS}
            value={shown}
            onValueChange={setShown}
            titles={["Hidden", "Shown"]}
            max={5}
            searchable={search === "on"}
            height={208}
            renderItem={(c) => (
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="w-7 flex-none rounded-[4px] bg-muted py-px text-center font-mono text-[10.5px] text-muted-foreground">
                  {KIND[c.kind]}
                </span>
                <span className="min-w-0 truncate">{c.label}</span>
              </span>
            )}
          />
        </FormField>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Search">
            <SegmentedControl aria-label="Search" size="sm" value={search} onValueChange={setSearch} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={[{ value: "default", label: "Default" }, { value: "disabled", label: "Disabled" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
