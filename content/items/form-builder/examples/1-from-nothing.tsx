"use client";

import { FormBuilder } from "@/components/ui/some-uiux/form-builder/form-builder";

export const title = "From nothing";
export const flush = true;

export default function FromNothingExample() {
  return (
    <div className="mx-auto w-full max-w-2xl p-3 sm:p-6">
      <FormBuilder label="New form" kinds={["text", "long", "one", "many", "yesno"]} />
    </div>
  );
}
