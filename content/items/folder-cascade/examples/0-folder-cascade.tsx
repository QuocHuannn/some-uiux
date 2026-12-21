"use client";

import { useEffect, useRef, useState } from "react";
import { FolderCascade, type CascadeFile, type CascadeFolder } from "@/components/ui/some-uiux/folder-cascade/folder-cascade";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Folder Cascade";
export const flush = true;

/** A choir's shared drive. Folder and file names are our own. */
const ROOT: CascadeFolder = {
  id: "choir",
  name: "Choir",
  folders: [
    {
      id: "scores",
      name: "Scores",
      folders: [
        { id: "spring", name: "Spring concert", files: ["Running order.pdf"] },
        { id: "carols", name: "Carols", files: ["Descants.pdf", "Key changes.txt"] },
      ],
    },
    {
      id: "admin",
      name: "Admin",
      folders: [
        { id: "venues", name: "Venues", files: ["Hall booking.pdf"] },
        { id: "fees", name: "Fees", folders: [{ id: "fees-2026", name: "2026" }] },
      ],
    },
    { id: "recordings", name: "Recordings", files: ["Warm-ups.m4a"] },
  ],
  files: ["Members.csv"],
};

const FILES: CascadeFile[] = [
  { id: "alto", name: "Alto part.pdf" },
  { id: "invoice", name: "Organ tuning.pdf" },
  { id: "rehearsal", name: "Rehearsal 12.m4a" },
];

export default function FolderCascadeExample() {
  const [round, setRound] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  // "Put the files back" disappears with the empty desktop: hand focus to the first file.
  useEffect(() => {
    if (round) box.current?.querySelector<HTMLElement>('button[aria-label^="Move "]')?.focus();
  }, [round]);
  return (
    <div ref={box} className="mx-auto grid w-full max-w-[600px] gap-2 px-4 py-10">
      <FolderCascade
        key={round}
        root={ROOT}
        files={FILES}
        label="Shared drive desktop"
        emptyState={
          <div className="grid justify-items-center gap-2 text-center">
            <p className="text-[13px] text-muted-foreground">All filed.</p>
            <Button size="sm" variant="secondary" onClick={() => setRound((r) => r + 1)}>
              Put the files back
            </Button>
          </div>
        }
      />
      <p className="px-1 text-[12px] text-muted-foreground">Drag a file onto Choir and hold over a folder to open it. Or press a file and use the arrow keys.</p>
    </div>
  );
}
