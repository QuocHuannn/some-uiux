"use client";

import { TypeToDelete } from "@/components/ui/some-uiux/type-to-delete/type-to-delete";

export const title = "Type to Delete";
export const flush = true;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function TypeToDeleteExample() {
  return (
    <div className="mx-auto flex min-h-[420px] w-full max-w-md items-center px-3 py-8">
      <TypeToDelete
        name="lantern-api"
        defaultValue="lantern"
        title="Delete this project for good?"
        description="Three environments, 214 builds and the domain go with it. Invoices stay in your account."
        onDelete={() => wait(1100)}
        onUndo={() => wait(500)}
      />
    </div>
  );
}
