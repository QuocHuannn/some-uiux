"use client";

import { useEffect, useRef, useState } from "react";
import { FineTuneForm, FineTuneJob, estimate, type FineTuneConfig, type FineTuneJobData } from "@/components/ui/some-uiux/fine-tune-job/fine-tune-job";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";
import { DATASETS, MODELS, SIM, checkpointsUpTo, jobFrom, lossUpTo } from "../demo";

export const title = "Fine-tune Job";

/** Start a job, then watch a simulated run: validation, queue, training, evaluation. Pauses while the tab is hidden. */
export default function FineTuneJobExample() {
  const [run, setRun] = useState(0);
  const [job, setJob] = useState<FineTuneJobData | null>(null);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  useEffect(() => {
    if (!job || !["validating", "queued", "running", "evaluating"].includes(job.status)) return;
    let timer = 0;
    const tick = () => {
      if (document.hidden) {
        timer = window.setTimeout(tick, 500);
        return;
      }
      setJob((j) => {
        if (!j) return j;
        if (j.status === "validating") return { ...j, status: "queued" };
        if (j.status === "queued") return { ...j, status: "running", etaMinutes: 14 };
        if (j.status === "evaluating") return { ...j, status: "succeeded", checkpoints: checkpointsUpTo(SIM.TOTAL, true), costUsd: j.estimatedCostUsd };
        const step = Math.min(SIM.TOTAL, j.step + SIM.EVERY);
        if (failRef.current && step >= 260) return { ...j, step, status: "failed", loss: lossUpTo(step), checkpoints: checkpointsUpTo(step, false), costUsd: Math.round((j.estimatedCostUsd ?? 0) * (step / SIM.TOTAL) * 100) / 100, error: "Training loss became NaN at step 260. The learning rate is likely too high for this dataset; try a lower one." };
        return { ...j, step, loss: lossUpTo(step), checkpoints: checkpointsUpTo(step, false), etaMinutes: Math.max(1, Math.round(14 * (1 - step / SIM.TOTAL))), status: step >= SIM.TOTAL ? "evaluating" : "running" };
      });
    };
    timer = window.setTimeout(tick, job.status === "running" ? 350 : 1300);
    return () => window.clearTimeout(timer);
  }, [job]);

  const start = async (config: FineTuneConfig) => {
    await new Promise((r) => setTimeout(r, 600));
    const est = estimate(config, MODELS.find((m) => m.id === config.baseModel), DATASETS.find((d) => d.id === config.dataset));
    setJob({ ...jobFrom(config), estimatedCostUsd: est ? Math.round(est.costUsd * 100) / 100 : undefined });
  };

  return (
    <>
      {job ? (
        <FineTuneJob
          key={run}
          job={job}
          onCancel={async () => {
            await new Promise((r) => setTimeout(r, 500));
            setJob((j) => (j ? { ...j, status: "cancelled", costUsd: Math.round((j.estimatedCostUsd ?? 0) * (j.step / SIM.TOTAL) * 100) / 100 } : j));
          }}
          onRetry={() => setJob((j) => (j ? { ...j, status: "validating", step: 0, loss: [], checkpoints: [], error: undefined, costUsd: undefined } : j))}
          onDeploy={() => new Promise((r) => setTimeout(r, 800))}
          onCompare={() => undefined}
        />
      ) : (
        <FineTuneForm key={run} models={MODELS} datasets={DATASETS} defaultConfig={{ suffix: "support-v2" }} onStart={start} />
      )}
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
            Fail during training
          </Toggle>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setJob(null);
              setRun((n) => n + 1);
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
