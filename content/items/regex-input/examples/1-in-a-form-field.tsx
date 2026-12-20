"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { RegexInput, validateRegex } from "@/components/ui/some-uiux/regex-input/regex-input";

export const title = "In a form field";

/** A moderation rule: the pattern is required and must compile before the form can save. */
export default function InAFormFieldExample() {
  const [pattern, setPattern] = useState("");
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState("");
  const check = validateRegex(pattern, "i");
  const error = tried && !pattern ? "Enter a pattern." : tried && !check.valid ? "Fix the pattern before saving." : undefined;

  return (
    <form
      className="mx-auto grid w-full max-w-[520px] gap-3 px-4 py-10"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        setSaved(pattern && check.valid ? `Rule saved: /${pattern}/i` : "");
      }}
    >
      <FormField label="Hold comments that match" hint="Case is ignored. Try it on a few real comments first." error={error} required>
        <RegexInput value={pattern} onValueChange={setPattern} defaultFlags="i" availableFlags={[]} showSample={false} placeholder="free\s+(crypto|gift card)" name="rule" />
      </FormField>
      <div className="flex items-center gap-3">
        <Button type="submit">Save rule</Button>
        <p role="status" className="text-[12.5px] text-muted-foreground">
          {saved}
        </p>
      </div>
    </form>
  );
}
