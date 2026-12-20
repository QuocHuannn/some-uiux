"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { LocalePicker, type LocaleInfo } from "@/components/ui/some-uiux/locale-picker/locale-picker";

export const title = "Only the shipped translations";

// The five languages this made-up help centre is translated into, in the order its team ranks them.
const SHIPPED = ["en_GB", "de", "he-IL", "ko", "pt-BR"];

export default function ShippedTranslationsExample() {
  const [picked, setPicked] = useState<LocaleInfo | null>(null);
  return (
    <div className="mx-auto grid w-full max-w-sm gap-3 p-4 sm:p-5">
      <FormField label="Help articles in" hint="Five translations, kept in the team’s order. Tags are tidied: en_GB is stored as en-GB.">
        <LocalePicker locales={SHIPPED} sort="given" showPreferred={false} placeholder="Pick a translation" onValueChange={(_, info) => setPicked(info)} />
      </FormField>
      <p className="text-[13px] text-muted-foreground" aria-live="polite">
        {picked ? (
          <>
            Pages get <code className="font-mono text-foreground">lang=&quot;{picked.tag}&quot; dir=&quot;{picked.dir}&quot;</code>
          </>
        ) : (
          "Nothing picked yet."
        )}
      </p>
    </div>
  );
}
