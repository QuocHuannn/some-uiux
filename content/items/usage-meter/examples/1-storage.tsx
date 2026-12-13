"use client";

import { useState } from "react";
import { UsageMeter } from "@/components/ui/some-uiux/usage-meter/usage-meter";

export const title = "Storage";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const gb = (n: number) => n.toFixed(1);

export default function UsageMeterStorageExample() {
  const [cache, setCache] = useState(3.8);
  const [artifacts, setArtifacts] = useState(6.1);
  const vectors = 1.9;

  return (
    <div className="mx-auto w-full max-w-[460px] py-2">
      <UsageMeter
        title="Storage"
        plan="Team"
        total={20}
        unit="GB"
        formatValue={gb}
        segments={[
          { id: "artifacts", label: "Run artifacts", value: artifacts },
          { id: "cache", label: "Prompt cache", value: cache },
          { id: "vectors", label: "Vector index", value: vectors },
        ]}
        limits={[
          {
            id: "cache",
            label: "Prompt cache",
            used: cache,
            total: 5,
            unit: "GB",
            formatValue: gb,
            detail: "1.2M tokens are cached prompts from runs older than 7 days. Clearing them frees 1.2 GB; new runs cache again.",
            action: {
              label: "Clear 1.2M cached tokens",
              workingLabel: "Clearing",
              doneLabel: "Freed 1.2 GB",
              onAction: async () => {
                await sleep(1100);
                setCache((v) => Math.max(0, +(v - 1.2).toFixed(1)));
              },
            },
          },
          {
            id: "artifacts",
            label: "Run artifacts",
            used: artifacts,
            total: 10,
            unit: "GB",
            formatValue: gb,
            detail: "Screenshots and files from 214 runs. 38 runs are older than 30 days and nobody opened them.",
            action: {
              label: "Delete 38 old runs' files",
              workingLabel: "Deleting",
              doneLabel: "Freed 1.4 GB",
              onAction: async () => {
                await sleep(1100);
                setArtifacts((v) => Math.max(0, +(v - 1.4).toFixed(1)));
              },
            },
          },
          {
            id: "vectors",
            label: "Vector index",
            used: vectors,
            total: 2,
            unit: "GB",
            formatValue: gb,
            detail: "Rebuilt nightly from 3 knowledge sources. Near its limit: the next source will need a bigger plan.",
          },
        ]}
      />
    </div>
  );
}
