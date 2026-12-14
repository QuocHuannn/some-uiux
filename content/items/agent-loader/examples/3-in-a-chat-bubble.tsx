"use client";

import { useEffect, useState } from "react";
import { AgentLoader } from "@/components/ui/some-uiux/agent-loader/agent-loader";

export const title = "In a chat bubble";
export const flush = true;

export default function ChatBubbleExample() {
  const [startedAt, setStartedAt] = useState<number>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setStartedAt(Date.now() - 12_000), []);
  return (
    <div className="flex flex-col gap-4 px-9 pt-[41px] pb-[37px]">
      <div className="max-w-[80%] self-end rounded-[18px] bg-[#171717] px-3.5 py-[7px] text-[13px] text-white dark:bg-[#e8e8e8] dark:text-[#171717]">Which plan includes the audit log?</div>
      <div className="self-start rounded-[16px] bg-muted px-3.5 py-2.5">
        <AgentLoader phase="search" label="Searching the docs" startedAt={startedAt} />
      </div>
    </div>
  );
}
