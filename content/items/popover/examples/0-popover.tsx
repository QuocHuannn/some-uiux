"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Popover";

export default function PopoverExample() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full justify-center py-6">
    <Popover
      open={open}
      onOpenChange={setOpen}
      aria-label="Share"
      trigger={<Button variant="secondary" iconRight={<ArrowRight />}>Share</Button>}
    >
      <div className="grid w-64 gap-2 p-3 text-[13px]">
        <span className="font-medium">Anyone with the link</span>
        <span className="text-muted-foreground">Can view · copy link</span>
      </div>
    </Popover>
    </div>
  );
}
