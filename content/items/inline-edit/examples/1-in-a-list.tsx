"use client";

import { useState } from "react";
import { InlineEdit } from "@/components/ui/some-uiux/inline-edit/inline-edit";

export const title = "In a list";

const START = [
  { id: "a", name: "Weekly revenue digest" },
  { id: "b", name: "Churn risk follow-ups for accounts that went quiet after their second invoice" },
  { id: "c", name: "Release notes drafter" },
];

export default function InAListExample() {
  const [rows, setRows] = useState(START);
  return (
    <div className="mx-auto w-full max-w-md p-5">
      <h3 className="mb-2 text-[12px] font-medium text-muted-foreground">Scheduled runs</h3>
      <ul className="divide-y rounded-[10px] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]">
        {rows.map((r) => (
          <li key={r.id} className="flex min-w-0 items-start gap-3 px-3 py-2">
            <span aria-hidden="true" className="mt-[9px] size-2 flex-none rounded-full bg-emerald-500" />
            <InlineEdit
              variant="body"
              label="Run name"
              value={r.name}
              className="min-w-0 flex-1"
              validate={(v) => (!v ? "A run needs a name." : rows.some((o) => o.id !== r.id && o.name.toLowerCase() === v.toLowerCase()) ? "Another run already has this name." : null)}
              onSave={(next) => {
                const { promise, resolve, reject } = Promise.withResolvers<void>();
                // The demo server refuses names with a slash, the way a real one might refuse a path.
                setTimeout(() => {
                  if (next.includes("/")) return reject(new Error("invalid"));
                  setRows((all) => all.map((o) => (o.id === r.id ? { ...o, name: next } : o)));
                  resolve();
                }, 700);
                return promise;
              }}
            />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-muted-foreground">Rename a run. A name with a slash is refused by the server and rolls back; a duplicate is caught before saving.</p>
    </div>
  );
}
