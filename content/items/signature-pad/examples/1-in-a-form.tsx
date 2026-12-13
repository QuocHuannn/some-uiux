"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SignaturePad, type SignatureStroke } from "@/components/ui/some-uiux/signature-pad/signature-pad";

export const title = "In a form";

export default function InAFormExample() {
  const [strokes, setStrokes] = useState<SignatureStroke[]>([]);
  const [typed, setTyped] = useState("");
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState("");
  const empty = mode === "draw" ? strokes.length === 0 : typed.trim() === "";

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (empty) {
      setSent("");
      return;
    }
    const value = String(new FormData(e.currentTarget).get("signature") ?? "");
    setSent(`Submitted an SVG signature (${Math.round(value.length / 1024)} KB as a data URL).`);
  };

  return (
    <form onSubmit={submit} noValidate className="mx-auto flex w-full max-w-md flex-col gap-3 p-5">
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-medium">
          Signature
          <span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">
            *
          </span>
        </span>
        <p className="text-xs text-muted-foreground">By signing you accept the data processing terms.</p>
      </div>
      <SignaturePad
        name="signature"
        value={strokes}
        onValueChange={setStrokes}
        typedName={typed}
        onTypedNameChange={setTyped}
        mode={mode}
        onModeChange={setMode}
        invalid={tried && empty}
        height={140}
      />
      {tried && empty && <p className="text-xs text-red-600 dark:text-red-400">Add your signature to continue.</p>}
      <div className="flex items-center gap-3">
        <Button type="submit">Accept and continue</Button>
      </div>
      <p role="status" className="min-h-4 text-xs text-muted-foreground">
        {sent}
      </p>
    </form>
  );
}
