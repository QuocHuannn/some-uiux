"use client";

import { useRef, useState } from "react";
import { Whiteboard, builtinKinds, newId, type BoardDoc, type BoardObject, type WhiteboardHandle } from "@/components/ui/some-uiux/ai-whiteboard/ai-whiteboard";
import { checklistKind, checklistHeight } from "@/components/ui/some-uiux/whiteboard-checklist/whiteboard-checklist";

export const title = "Your own object kinds";

const kinds = [...builtinKinds, checklistKind];

const item = (text: string, done = false) => ({ id: newId("ci"), text, done });

const START: BoardDoc = {
  objects: [
    {
      id: "cl1",
      type: "checklist",
      x: 40,
      y: 40,
      w: 270,
      h: checklistHeight(3),
      title: "Release checklist",
      items: [item("Write the changelog entry", true), item("Run the full test suite", true), item("Check 390 and dark mode")],
      author: "user",
    },
    { id: "n1", type: "note", x: 350, y: 52, w: 150, h: 130, text: "Ask design for a second look", color: "yellow", author: "user" },
  ] as BoardObject[],
};

export default function Example() {
  const [doc, setDoc] = useState<BoardDoc>(START);
  const [run, setRun] = useState<string | null>(null);
  const board = useRef<WhiteboardHandle>(null);

  const add = () => {
    const group = newId("run");
    const object = {
      id: newId("cl"),
      type: "checklist",
      x: 72,
      y: 240,
      w: 270,
      h: checklistHeight(4),
      title: "Launch day",
      items: ["Draft the announcement", "Update the docs page", "Tag the release", "Post the notes"].map((t) => item(t)),
    } as BoardObject;
    board.current?.apply([{ op: "add", object }], { author: "ai", groupId: group });
    board.current?.fit();
    setRun(group);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <button type="button" onClick={add} className="h-8 rounded-[9px] bg-foreground px-3 text-[12.5px] font-medium text-background">
          Add a checklist as AI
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
          Undo it
        </button>
      </div>
      <Whiteboard ref={board} doc={doc} onChange={setDoc} kinds={kinds} style={{ height: 420 }} />
    </div>
  );
}
