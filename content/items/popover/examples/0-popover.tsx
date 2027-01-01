"use client";

import { useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";

export const title = "Popover";

const ACCESS = [
  { id: "view", label: "Can view" },
  { id: "comment", label: "Can comment" },
  { id: "edit", label: "Can edit" },
];

export default function PopoverExample() {
  // Open from the start, to show what it is.
  const [open, setOpen] = useState(true);
  const [access, setAccess] = useState("view");
  const current = ACCESS.find((a) => a.id === access) ?? ACCESS[0]!;
  return (
    <div className="flex w-full justify-center py-6">
      <Popover open={open} onOpenChange={setOpen} aria-label="Share" trigger={<Button variant="secondary" iconRight={<ArrowRight />}>Share</Button>}>
        <div className="grid w-64 gap-2 p-3 text-[13px]">
          <span className="font-medium">Anyone with the link</span>
          {/* A menu inside the popover: picking a row closes the menu and leaves the popover open. */}
          <div className="flex items-center">
            <Menu
              aria-label="Link access"
              role="menu"
              items={ACCESS.map((a) => ({ ...a, kind: "radio" as const, checked: a.id === access }))}
              onSelect={(item) => setAccess(item.id)}
              trigger={
                <Button variant="ghost" size="sm" iconRight={<ChevronDown />} className="-ml-2 text-muted-foreground">
                  {current.label}
                </Button>
              }
            />
          </div>
        </div>
      </Popover>
    </div>
  );
}
