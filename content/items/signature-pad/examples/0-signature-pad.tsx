"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SignaturePad, type SignatureMode, type SignaturePadHandle, type SignatureStroke } from "@/components/ui/some-uiux/signature-pad/signature-pad";

export const title = "Signature Pad";

function download(href: string, file: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = file;
  a.click();
}

export default function SignaturePadExample() {
  const pad = useRef<SignaturePadHandle>(null);
  const [strokes, setStrokes] = useState<SignatureStroke[]>([]);
  const [typed, setTyped] = useState("");
  const [mode, setMode] = useState<SignatureMode>("draw");
  const [preview, setPreview] = useState("");
  const [note, setNote] = useState("");
  const empty = mode === "draw" ? strokes.length === 0 : typed.trim() === "";

  const save = (kind: "preview" | "png" | "svg") => {
    const api = pad.current;
    if (!api || empty) {
      setNote("Sign first, then save.");
      return;
    }
    setNote("");
    if (kind === "preview") setPreview(api.toDataURL());
    else if (kind === "png") download(api.toDataURL(), "signature.png");
    else download(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(api.toSVG())}`, "signature.svg");
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h3 className="text-[13px] font-medium">Approve the monthly agent budget</h3>
        <p className="text-xs text-muted-foreground">Raises the support team&apos;s limit to $2,400. Sign below to approve.</p>
      </div>
      <SignaturePad apiRef={pad} label="Approver signature" value={strokes} onValueChange={setStrokes} typedName={typed} onTypedNameChange={setTyped} mode={mode} onModeChange={setMode} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => save("preview")}>
          Save signature
        </Button>
        <Button size="sm" variant="secondary" onClick={() => save("png")}>
          Download PNG
        </Button>
        <Button size="sm" variant="secondary" onClick={() => save("svg")}>
          Download SVG
        </Button>
      </div>
      <div role="status" className="flex min-h-16 items-center gap-3 rounded-[10px] border border-dashed border-border px-3 py-2">
        {preview && !note ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Saved signature" className="h-12 max-w-[60%] flex-none rounded-[6px] bg-white object-contain p-1" />
            <span className="text-xs text-muted-foreground">Saved as PNG: black ink, cropped to the signature.</span>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">{note || "Nothing saved yet."}</span>
        )}
      </div>
    </div>
  );
}
