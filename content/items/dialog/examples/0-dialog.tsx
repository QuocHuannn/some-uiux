"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Dialog";
export const flush = true;

const Trash = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 4h11M6.5 4V2.75h3V4M4 4l.6 8.5a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9L12 4M6.75 6.75v4M9.25 6.75v4" />
  </svg>
);

export default function DialogExample() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex justify-center px-4 py-10">
      <Button variant="destructive" icon={<Trash />} onClick={() => setOpen(true)}>Stop all agents</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Stop all agents?"
        description="Every running agent stops after its current step. Unsaved output is kept in the run log."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" data-autofocus onClick={() => setOpen(false)}>Keep running</Button>
            <Button variant="destructive" onClick={() => setOpen(false)}>Stop all</Button>
          </div>
        }
      >
        <p className="text-[13.5px] text-muted-foreground">You can start them again from the runs page.</p>
      </Dialog>
    </div>
  );
}
