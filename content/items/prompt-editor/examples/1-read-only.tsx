"use client";

import { PromptEditor } from "@/components/ui/some-uiux/prompt-editor/prompt-editor";

export const title = "Read only";

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-2xl py-2">
      <PromptEditor
        label="Saved prompt"
        readOnly
        minHeight="5rem"
        variables={["customer", "product"]}
        contextLimit={8000}
        defaultValue={"Summarize {{customer}}'s last **three** tickets.\n\n- Group them by {{product}}\n- Flag anything older than 14 days"}
      />
    </div>
  );
}
