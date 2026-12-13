"use client";

import { useState } from "react";
import { KeyboardShortcuts, type ShortcutGroup } from "@/components/ui/some-uiux/keyboard-shortcuts/keyboard-shortcuts";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";

export const title = "Keyboard Shortcuts";

const GROUPS: ShortcutGroup[] = [
  {
    title: "General",
    shortcuts: [
      { keys: "?", description: "Show keyboard shortcuts" },
      { keys: "mod+k", description: "Open the command menu" },
      { keys: "/", description: "Search" },
      { keys: "mod+b", description: "Show or hide the sidebar" },
    ],
  },
  {
    title: "Go to",
    shortcuts: [
      { keys: "g i", description: "Inbox" },
      { keys: "g p", description: "Projects" },
      { keys: "g c", description: "Calendar" },
      { keys: "g s", description: "Settings" },
    ],
  },
  {
    title: "Items",
    shortcuts: [
      { keys: "c", description: "Create an item" },
      { keys: "e", description: "Edit the selected item" },
      { keys: "j", description: "Next item" },
      { keys: "k", description: "Previous item" },
      { keys: "mod+enter", description: "Save and close" },
      { keys: "mod+z", description: "Undo" },
      { keys: "mod+shift+z", description: "Redo" },
    ],
  },
];

export default function KeyboardShortcutsExample() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 py-8 text-center">
      <Button variant="secondary" aria-keyshortcuts="?" onClick={() => setOpen(true)} iconRight={<Kbd size="sm">?</Kbd>}>
        Keyboard shortcuts
      </Button>
      <p className="max-w-[320px] text-[13px] leading-5 text-muted-foreground">
        Or press <Kbd>?</Kbd> anywhere outside a text field.
      </p>
      <KeyboardShortcuts groups={GROUPS} open={open} onOpenChange={setOpen} />
    </div>
  );
}
