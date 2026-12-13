"use client";

import { useState } from "react";
import {
  MorphingDialog,
  MorphingDialogClose,
  MorphingDialogContent,
  MorphingDialogDescription,
  MorphingDialogImage,
  MorphingDialogSubtitle,
  MorphingDialogTitle,
  MorphingDialogTrigger,
} from "@/components/ui/some-uiux/morphing-dialog/morphing-dialog";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Controlled";
export const flush = true;

export default function ControlledExample() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col items-center gap-5 px-4 py-12">
      <div className="flex items-center gap-3">
        <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
          Open from outside
        </Button>
        <p role="status" className="text-[12.5px] tabular-nums text-muted-foreground">
          open = {String(open)}
        </p>
      </div>
      <MorphingDialog open={open} onOpenChange={setOpen}>
        <MorphingDialogTrigger className="flex w-full max-w-[320px] flex-col">
          <MorphingDialogImage src="/demo/workspace/window-light.webp" alt="Morning light falling through a window onto a desk" className="aspect-[16/9] w-full" />
          <span className="px-4 py-3">
            <MorphingDialogTitle className="text-[14px]">Window light</MorphingDialogTitle>
            <MorphingDialogSubtitle className="mt-0.5 text-[12.5px]">Studio notes · 6 photos</MorphingDialogSubtitle>
          </span>
        </MorphingDialogTrigger>
        <MorphingDialogContent>
          <MorphingDialogImage src="/demo/workspace/window-light.webp" alt="Morning light falling through a window onto a desk" className="aspect-[3/2] w-full" />
          <div className="p-6">
            <MorphingDialogTitle className="text-[22px]">Window light</MorphingDialogTitle>
            <MorphingDialogSubtitle className="mt-1 text-[13.5px]">Studio notes · 6 photos</MorphingDialogSubtitle>
            <MorphingDialogDescription className="mt-4">
              <p>The open state lives in the parent: the button above opens the dialog, and Escape, the backdrop and the buttons below close it, so the label always matches.</p>
            </MorphingDialogDescription>
            <div className="mt-6 flex gap-2">
              <Button size="sm" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          </div>
          <MorphingDialogClose />
        </MorphingDialogContent>
      </MorphingDialog>
    </div>
  );
}
