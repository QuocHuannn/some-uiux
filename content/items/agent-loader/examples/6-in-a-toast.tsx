"use client";

import { useEffect, useState } from "react";
import { AgentLoader } from "@/components/ui/some-uiux/agent-loader/agent-loader";

export const title = "In a toast";
export const flush = true;

const TOAST = "w-fit rounded-[12px] border bg-card py-3 pr-[17px] pl-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]";

export default function ToastExample() {
  const [startedAt, setStartedAt] = useState<number>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setStartedAt(Date.now() - 12_000), []);
  return (
    <div className="flex flex-col gap-3 px-9 py-12">
      <div role="status" className={TOAST}>
        <AgentLoader phase="write" label="Drafting release notes" startedAt={startedAt} className="gap-2.5" />
      </div>
      <div role="alert" className={TOAST}>
        <AgentLoader phase="error" label="Could not reach the registry" className="gap-2.5" />
      </div>
    </div>
  );
}
