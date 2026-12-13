"use client";
/* eslint-disable react-hooks/refs, react-hooks/preserve-manual-memoization -- the board handle is read lazily, from the planners, never while rendering */

import { useMemo, useRef, useState } from "react";
import { AiCursor, AiRunBar, AskBar, askPlanners, handleBoard, useAiCollaborator, Whiteboard, type AskAction, type BoardDoc, type WhiteboardHandle } from "@/components/ui/some-uiux/blocks/crm/ai-collaborator/index";
import type { Box } from "@/components/ui/some-uiux/blocks/crm/ai-collaborator/whiteboard/whiteboard-model";
import { askContent } from "@/content/items/ai-collaborator/demo";

export const title = "Ask on the board";

const START: BoardDoc = {
  objects: [
    { type: "text", id: "q-ladder", x: 0, y: 0, w: 280, h: 48, text: "How high does the ladder reach?", size: 16, ask: true, author: "human" },
    { type: "note", id: "n-given", x: 0, y: 121, w: 219, h: 96, text: "A 5 m ladder leans on a wall. Its foot is 3 m from the wall.", color: "yellow", author: "human" },
  ],
};

export default function Example() {
  const ref = useRef<WhiteboardHandle>(null);
  const [doc, setDoc] = useState<BoardDoc>(START);
  const [selected, setSelected] = useState<string[]>([]);
  const askBox = useRef<Box | null>(null);
  // What each question has no more of: one-off actions once built, Hint after the last one.
  const [spent, setSpent] = useState<Record<string, Partial<Record<AskAction, boolean | string>>>>({});
  const planners = useMemo(
    () =>
      askPlanners(askContent, {
        avoid: () => (askBox.current ? [askBox.current] : []),
        onBuilt: (action, q, panels) => {
          const done = action === "hint" ? (panels.length === 0 ? "No more hints" : undefined) : "Already on the board";
          if (done) setSpent((s) => ({ ...s, [q.id]: { ...s[q.id], [action]: done } }));
        },
      }),
    [],
  );
  const ai = useAiCollaborator({ board: handleBoard(() => ref.current, () => doc), planners, choreography: "tools" });
  const running = ai.state.status === "running";

  return (
    <div className="flex flex-col gap-3">
      <Whiteboard
        ref={ref}
        doc={doc}
        onChange={setDoc}
        onSelectionChange={setSelected}
        defaultViewport={{ x: 160, y: 139, k: 0.85 }}
        style={{ height: 660 }}
        renderOverlay={({ viewport, size }) => (
          <>
            <AskBar
              doc={doc}
              selection={selected}
              viewport={viewport}
              size={size}
              running={running}
              noMore={spent[selected[0]]}
              onPlace={(box) => (askBox.current = box)}
              onAction={(action, question) => ai.run(action, { selection: [question.id] })}
            />
            <AiCursor cursor={ai.cursor} viewport={viewport} />
          </>
        )}
      />
      <AiRunBar state={ai.state} onStop={ai.stop} onKeep={ai.keep} onUndo={ai.undo} onDismiss={ai.dismiss} />
    </div>
  );
}
