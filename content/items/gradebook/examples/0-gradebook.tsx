"use client";

import { useState } from "react";
import { Gradebook } from "@/components/ui/some-uiux/blocks/education/gradebook";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel } from "@/components/docs/example-kit";
import { ASSIGNMENTS, BOOK, STUDENTS } from "../data";

export const title = "Gradebook";

export default function GradebookExample() {
  const [book, setBook] = useState(BOOK);
  const [heat, setHeat] = useState(false);
  return (
    <>
      <Gradebook
        title="Year 8 Maths"
        students={STUDENTS}
        assignments={ASSIGNMENTS}
        book={book}
        heat={heat}
        onScoreChange={(s, a, v) => setBook((b) => ({ ...b, [s]: { ...b[s], [a]: v } }))}
      />
      <ExamplePanel>
        <label className="flex items-center gap-2 text-[13px]">
          <Switch aria-label="Heat" checked={heat} onCheckedChange={setHeat} /> Heat
        </label>
      </ExamplePanel>
    </>
  );
}
