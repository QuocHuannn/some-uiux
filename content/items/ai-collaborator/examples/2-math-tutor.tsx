"use client";
/* eslint-disable react-hooks/refs -- the board handle is read lazily, from the planners, never while rendering */

import { useRef, useState } from "react";
import { AiCursor, AiPromptBar, AiRunBar, handleBoard, useAiCollaborator, Whiteboard, type BoardDoc, type WhiteboardHandle } from "@/components/ui/some-uiux/blocks/crm/ai-collaborator/index";
import { tutorPlanners } from "@/content/items/ai-collaborator/demo";

export const title = "Math tutor";

const EMPTY: BoardDoc = { objects: [] };

export default function Example() {
  const ref = useRef<WhiteboardHandle>(null);
  const [doc, setDoc] = useState<BoardDoc>(EMPTY);
  const [selected, setSelected] = useState<string[]>([]);
  const ai = useAiCollaborator({ board: handleBoard(() => ref.current, () => doc), planners: tutorPlanners });
  const running = ai.state.status === "running";

  return (
    <div className="flex flex-col gap-3">
      <AiPromptBar
        actions={["ask", "explain", "reveal"]}
        placeholder="Ask for a problem, for example: a ladder against a wall"
        selectedCount={selected.length}
        running={running}
        onRun={(action, prompt) => ai.run(action, { prompt })}
      />
      <Whiteboard
        ref={ref}
        doc={doc}
        onChange={setDoc}
        onSelectionChange={setSelected}
        defaultViewport={{ x: 337, y: 279, k: 0.62 }}
        style={{ height: 560 }}
        renderOverlay={({ viewport }) => <AiCursor cursor={ai.cursor} viewport={viewport} />}
      />
      <AiRunBar state={ai.state} onStop={ai.stop} onKeep={ai.keep} onUndo={ai.undo} onDismiss={ai.dismiss} />
    </div>
  );
}
