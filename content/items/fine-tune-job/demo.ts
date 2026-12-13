import type { BaseModel, Checkpoint, FineTuneConfig, FineTuneJobData, LossPoint, TrainingDataset } from "@/components/ui/some-uiux/fine-tune-job/fine-tune-job";

/** Base models, training data and a deterministic training run for the examples. */

export const MODELS: BaseModel[] = [
  { id: "atlas-4-mini", name: "Atlas 4 Mini", contextK: 128, trainPricePerMTok: 3, mTokPerMinute: 0.9, note: "fast and cheap" },
  { id: "atlas-4", name: "Atlas 4", contextK: 200, trainPricePerMTok: 25, mTokPerMinute: 0.35 },
  { id: "nimbus-8b", name: "Nimbus 8B", contextK: 32, trainPricePerMTok: 0.8, mTokPerMinute: 1.6, note: "open weights" },
];

export const DATASETS: TrainingDataset[] = [
  { id: "ds_support", name: "Support golden set (graded replies)", rows: 2_480, tokens: 1_240_000 },
  { id: "ds_refusals", name: "Refusals", rows: 640, tokens: 210_000 },
  { id: "ds_extract", name: "Invoice extraction", rows: 5_200, tokens: 3_900_000 },
];

const TOTAL = 600;
const EVERY = 20;
const EPOCHS = 3;

/** Training loss at a step: a falling curve with a small wobble. The same for every render. */
const train = (s: number) => 0.38 + 1.9 * Math.exp(-s / 140) + 0.035 * Math.sin(s / 9) * Math.exp(-s / 400);
/** Validation loss follows, then turns up a little in the last epoch (it starts to memorise). */
const val = (s: number) => 0.44 + 1.85 * Math.exp(-s / 150) + (s > 430 ? (s - 430) * 0.00028 : 0);

export function lossUpTo(step: number): LossPoint[] {
  const out: LossPoint[] = [];
  for (let s = EVERY; s <= step; s += EVERY) out.push({ step: s, train: Math.round(train(s) * 1000) / 1000, val: s % (EVERY * 3) === 0 ? Math.round(val(s) * 1000) / 1000 : undefined });
  return out;
}

const SCORES = [0.79, 0.88, 0.86];
export function checkpointsUpTo(step: number, scored: boolean): Checkpoint[] {
  const out: Checkpoint[] = [];
  for (let e = 1; e <= EPOCHS; e++) {
    const s = (TOTAL / EPOCHS) * e;
    if (s > step) break;
    out.push({ id: `ckpt-${e}`, epoch: e, step: s, trainLoss: Math.round(train(s) * 1000) / 1000, valLoss: Math.round(val(s) * 1000) / 1000, evalScore: scored ? SCORES[e - 1] : undefined });
  }
  return out;
}

export function jobFrom(config: FineTuneConfig): FineTuneJobData {
  return {
    id: "ftjob-7Qm2",
    model: `ft:${config.baseModel}:${config.suffix}`,
    baseModel: MODELS.find((m) => m.id === config.baseModel)?.name ?? config.baseModel,
    dataset: DATASETS.find((d) => d.id === config.dataset)?.name ?? config.dataset,
    status: "validating",
    createdAt: "2026-12-12T09:30:00Z",
    epochs: EPOCHS,
    totalSteps: TOTAL,
    step: 0,
    loss: [],
    checkpoints: [],
    estimatedCostUsd: 10.04,
    baseScore: 0.71,
  };
}

export const SIM = { TOTAL, EVERY };

/** A finished job, for the static examples. */
export const FINISHED: FineTuneJobData = {
  ...jobFrom({ baseModel: "atlas-4-mini", dataset: "ds_support", epochs: 3, learningRate: 1, batchSize: "auto", validationSplit: 0.1, suffix: "support-v2" }),
  id: "ftjob-6Kp9",
  status: "succeeded",
  createdAt: "2026-12-09T14:05:00Z",
  step: TOTAL,
  loss: lossUpTo(TOTAL),
  checkpoints: checkpointsUpTo(TOTAL, true),
  costUsd: 9.87,
};

export const FAILED: FineTuneJobData = {
  ...jobFrom({ baseModel: "atlas-4", dataset: "ds_extract", epochs: 3, learningRate: 2, batchSize: 16, validationSplit: 0.1, suffix: "invoices-v1" }),
  id: "ftjob-5Hd1",
  status: "failed",
  dataset: "Invoice extraction",
  createdAt: "2026-12-08T11:20:00Z",
  step: 260,
  loss: lossUpTo(260),
  checkpoints: checkpointsUpTo(260, false),
  costUsd: 41.3,
  error: "Training loss became NaN at step 260. The learning rate (2.0×) is likely too high for this dataset; try 1.0× or lower.",
};
