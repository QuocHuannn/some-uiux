"use client";

import { MessageEdit } from "@/components/ui/some-uiux/message-edit/message-edit";

export const title = "Editing, with replies below";
export const flush = true;

export default function MessageEditOpenExample() {
  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-5 rounded-2xl border bg-card px-5 py-5">
        <MessageEdit
          defaultEditing
          discards={2}
          value={"Summarise the incident review for the leadership update.\nKeep it under 120 words and leave out customer names."}
          onSave={() => new Promise((r) => setTimeout(r, 900))}
        />
      </div>
    </div>
  );
}
