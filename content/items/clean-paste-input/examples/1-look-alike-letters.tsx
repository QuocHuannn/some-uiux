"use client";

import { CleanPasteInput } from "@/components/ui/some-uiux/clean-paste-input/clean-paste-input";

export const title = "Look-alike letters";

/** Values restored from a draft or filled in by a script: each one reads as plain Latin but is not. */
export default function LookAlikeLettersExample() {
  return (
    <div className="mx-auto grid w-full max-w-[440px] gap-5 px-4 py-10">
      <CleanPasteInput label="Workspace handle" defaultValue={"n\u043E\u0440\u0430l-bikes"} spellCheck={false} />
      <CleanPasteInput label="Coupon code" defaultValue={"\uFF33\uFF30\uFF32\uFF29\uFF2E\uFF27\uFF12\uFF16"} spellCheck={false} />
      <CleanPasteInput label="Order reference" defaultValue={"WH-20931\u200B"} spellCheck={false} />
      <CleanPasteInput label="Contact name" defaultValue="Ελένη Παπαδοπούλου" hint="Names in one script are left alone." />
    </div>
  );
}
