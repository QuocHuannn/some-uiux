"use client";

import { useState } from "react";
import { RevisionHistory } from "@/components/ui/some-uiux/blocks/content/revision-history";
import { NOW, REVISIONS, sleep } from "../demo";

export const title = "On a phone";

export default function RevisionHistoryPhone() {
  const [currentId, setCurrentId] = useState("r5");
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <RevisionHistory
        className="h-[40rem]"
        revisions={REVISIONS}
        now={NOW}
        currentId={currentId}
        onRestore={async (id) => {
          await sleep(800);
          setCurrentId(id);
        }}
      />
    </div>
  );
}
