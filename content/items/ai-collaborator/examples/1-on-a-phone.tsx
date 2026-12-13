"use client";
/* eslint-disable react-hooks/refs -- the board handle is read lazily, from the planners, never while rendering */

import { useRef, useState } from "react";
import { AiCursor, AiPromptBar, AiRunBar, handleBoard, useAiCollaborator, Whiteboard, type BoardDoc, type WhiteboardHandle } from "@/components/ui/some-uiux/blocks/crm/ai-collaborator/index";
import { brainstormPlanners, ONBOARDING } from "@/content/items/ai-collaborator/demo";

export const title = "On a phone";

/** A narrow board: the tool rail moves to the bottom and the minimap goes. */
export default function Example() {
  const ref = useRef<WhiteboardHandle>(null);
  const [doc, setDoc] = useState<BoardDoc>(ONBOARDING);
  const [selected, setSelected] = useState<string[]>([]);
  const ai = useAiCollaborator({ board: handleBoard(() => ref.current, () => doc), planners: brainstormPlanners });
  const running = ai.state.status === "running";

  return (
    <div className="mx-auto flex w-full max-w-[390px] flex-col gap-3">
      <AiPromptBar selectedCount={selected.length} running={running} onRun={(action, prompt) => ai.run(action, { prompt })} />
      <Whiteboard
        ref={ref}
        doc={doc}
        onChange={setDoc}
        onSelectionChange={setSelected}
        fitOnMount
        style={{ height: 420 }}
        renderOverlay={({ viewport }) => <AiCursor cursor={ai.cursor} viewport={viewport} />}
      />
      <AiRunBar state={ai.state} onStop={ai.stop} onKeep={ai.keep} onUndo={ai.undo} onDismiss={ai.dismiss} />
    </div>
  );
}
