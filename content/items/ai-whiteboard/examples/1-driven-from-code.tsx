"use client";

import { useRef, useState } from "react";
import { Whiteboard, newId, type BoardDoc, type Op, type WhiteboardHandle } from "@/components/ui/some-uiux/ai-whiteboard/ai-whiteboard";
import { demoDoc } from "@/components/ui/some-uiux/ai-whiteboard/whiteboard-demo-data";

export const title = "Driven from code";

const NOTES = [
  { text: "Offline mode", x: 216, y: 456 },
  { text: "Share a board link", x: 48, y: 624 },
  { text: "Import from a file", x: 240, y: 624 },
];

export default function Example() {
  const [doc, setDoc] = useState<BoardDoc>(demoDoc);
  const [run, setRun] = useState<string | null>(null);
  const board = useRef<WhiteboardHandle>(null);

  const add = () => {
    const group = newId("run");
    const ops: Op[] = NOTES.map((n) => ({ op: "add", object: { id: newId("n"), type: "note", x: n.x, y: n.y, w: 150, h: 130, text: n.text, color: "violet" } }));
    board.current?.apply(ops, { author: "ai", groupId: group });
    setRun(group);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <button type="button" onClick={add} className="h-8 rounded-[9px] bg-foreground px-3 text-[12.5px] font-medium text-background">
          Add 3 notes as AI
        </button>
        <button
          type="button"
          disabled={!run}
          onClick={() => {
            if (run) board.current?.undoGroup(run);
            setRun(null);
          }}
          className="h-8 rounded-[9px] px-3 text-[12.5px] font-medium shadow-[0_0_0_1px_var(--border)] disabled:opacity-40"
        >
          Undo the last run
        </button>
      </div>
      <Whiteboard ref={board} doc={doc} onChange={setDoc} style={{ height: 420 }} />
    </div>
  );
}
