"use client";

import { useState } from "react";
import { Sortable } from "@/components/ui/some-uiux/sortable/sortable";

export const title = "Horizontal";
export const flush = true;

export default function SortableHorizontalExample() {
  const [items, setItems] = useState(["search", "read", "write", "run"]);
  return (
    <div className="flex justify-center px-4 py-10">
      <Sortable value={items} onValueChange={setItems} getItemValue={(s) => s} getItemLabel={(s) => s} orientation="horizontal" aria-label="Tool order">
        {(item) => <div className="rounded-full border bg-card px-4 py-1.5 font-mono text-[13px]">{item}</div>}
      </Sortable>
    </div>
  );
}
