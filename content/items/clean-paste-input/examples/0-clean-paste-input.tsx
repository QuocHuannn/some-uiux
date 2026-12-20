"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CleanPasteInput } from "@/components/ui/some-uiux/clean-paste-input/clean-paste-input";
import { writeClipboard } from "@/lib/some-uiux/utils";

export const title = "Clean Paste Input";

/** What a copy from a bank PDF or a chat app tends to carry: they look identical to the plain one. */
const SAMPLES = [
  { id: "pdf", label: "From a PDF", text: "\u00A0DE44\u200B 5001 0517 5407 3249 31\u00A0" },
  { id: "chat", label: "From a chat", text: "\u200FDE44 5001 0517\u00AD 5407 3249 31\u2060" },
  { id: "plain", label: "Plain", text: "DE44 5001 0517 5407 3249 31" },
];

export default function CleanPasteInputExample() {
  const [iban, setIban] = useState("");
  const [copied, setCopied] = useState("");
  return (
    <div className="mx-auto grid w-full max-w-[440px] gap-4 px-4 py-10">
      <CleanPasteInput label="Payout account (IBAN)" hint="Paste it from your bank statement." value={iban} onValueChange={setIban} placeholder="DE00 0000 0000 0000 0000 00" spellCheck={false} autoComplete="off" />
      <div className="grid gap-1.5">
        <p className="text-[12.5px] text-muted-foreground">Copy a sample, then paste it into the field:</p>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLES.map((s) => (
            <Button key={s.id} variant="secondary" size="xs" onClick={() => void writeClipboard(s.text).then(() => setCopied(s.label), () => setCopied(""))}>
              {s.label}
            </Button>
          ))}
        </div>
        <p role="status" className="min-h-5 text-[12.5px] text-muted-foreground">
          {copied && `Copied "${copied}".`}
        </p>
      </div>
    </div>
  );
}
