"use client";

import { StackTrace } from "@/components/ui/some-uiux/stack-trace/stack-trace";

export const title = "Long message, many frames";

const frames = Array.from({ length: 18 }, (_, i) => `    at step${i + 1} (src/pipeline/stage-${(i % 4) + 1}/a-rather-long-module-name-for-step-${i + 1}.ts:${10 + i * 3}:${5 + i})`);

const TRACE = [
  "Error [ERR_PIPELINE_ABORTED]: The import stopped after 3 retries because the upstream export kept returning HTTP 503 for the batch starting at row 48,201. Every retry waited longer (2 s, 4 s, 8 s) and the last response body was empty.",
  "Check that the export service is up, then resume from row 48,201.",
  ...frames.slice(0, 6),
  "    at Generator.next (<anonymous>)",
  "    at fulfilled (node_modules/tslib/tslib.js:166:62)",
  ...frames.slice(6),
].join("\n");

const GECKO = `TypeError: data.items is undefined
renderList@https://app.example.com/assets/list.js:12:9
loadPage/<@https://app.example.com/assets/page.js:40:14
promise callback*loadPage@https://app.example.com/assets/page.js:38:3
@https://app.example.com/assets/main.js:5:1`;

export default function LongMessageExample() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-4 py-4">
      <StackTrace trace={TRACE} maxHeight={280} />
      <StackTrace trace={GECKO} />
      <StackTrace trace="Error: Request timed out" />
    </div>
  );
}
