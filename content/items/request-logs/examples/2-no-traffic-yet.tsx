"use client";

import { RequestLogs } from "@/components/ui/some-uiux/blocks/logs/request-logs";

export const title = "No traffic yet";
export const flush = true;

export default function RequestLogsEmptyExample() {
  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[1100px]">
        <RequestLogs title="Request logs, no traffic" logs={[]} />
      </div>
    </div>
  );
}
