/**
 * Original some-uiux design.
 *
 * Pure helpers for FineTuneForm and FineTuneJob: the config, the cost and time estimate, job stages and the best
 * checkpoint. No React, safe on a server.
 */

import { dateText } from "@/lib/some-uiux/utils";

export interface BaseModel {
  id: string;
  name: string;
  /** Context window in thousands of tokens. */
  contextK: number;
  /** Price of training, USD per million tokens. */
  trainPricePerMTok: number;
  /** Training throughput, million tokens per minute, for the time estimate. Default 0.6. */
  mTokPerMinute?: number;
  note?: string;
}

export interface TrainingDataset {
  id: string;
  name: string;
  rows: number;
  /** Tokens in one pass over every row. */
  tokens: number;
}

export interface FineTuneConfig {
  baseModel: string;
  dataset: string;
  epochs: number;
  /** A multiplier on the base model's learning rate. */
  learningRate: number;
  batchSize: "auto" | number;
  /** Share of rows held out to measure validation loss, 0 to 0.3. */
  validationSplit: number;
  /** Ends the new model's name. */
  suffix: string;
}

export interface Estimate {
  trainRows: number;
  validationRows: number;
  /** Tokens trained on, every epoch together. */
  trainTokens: number;
  costUsd: number;
  minutes: number;
}

export function estimate(config: Pick<FineTuneConfig, "epochs" | "validationSplit">, model: BaseModel | undefined, dataset: TrainingDataset | undefined): Estimate | null {
  if (!model || !dataset) return null;
  const validationRows = Math.round(dataset.rows * config.validationSplit);
  const trainRows = dataset.rows - validationRows;
  const share = dataset.rows ? trainRows / dataset.rows : 0;
  const trainTokens = Math.round(dataset.tokens * share * config.epochs);
  return { trainRows, validationRows, trainTokens, costUsd: (trainTokens / 1e6) * model.trainPricePerMTok, minutes: Math.max(1, Math.round(trainTokens / 1e6 / (model.mTokPerMinute ?? 0.6))) };
}

/** Why the suffix cannot be used, or null. */
export function suffixProblem(s: string): string | null {
  const t = s.trim();
  if (!t) return "Name the model, for example support-v2.";
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(t)) return "Use lower case letters, digits and -, up to 40.";
  return null;
}

/** The new model's id: ft:<base>:<suffix>. */
export const modelId = (base: string, suffix: string) => `ft:${base}:${suffix.trim() || "…"}`;

export type JobStatus = "validating" | "queued" | "running" | "evaluating" | "succeeded" | "failed" | "cancelled";

export interface LossPoint {
  step: number;
  train: number;
  /** Validation loss, logged less often than training loss. */
  val?: number;
}

export interface Checkpoint {
  id: string;
  epoch: number;
  step: number;
  trainLoss: number;
  valLoss?: number;
  /** Score on the eval set, 0 to 1. */
  evalScore?: number;
}

export interface FineTuneJobData {
  id: string;
  /** The model it produces, e.g. ft:atlas-4-mini:support-v2. */
  model: string;
  baseModel: string;
  dataset: string;
  status: JobStatus;
  /** ISO time. */
  createdAt: string;
  epochs: number;
  totalSteps: number;
  /** Steps done. */
  step: number;
  loss: LossPoint[];
  checkpoints: Checkpoint[];
  /** Minutes left while training. */
  etaMinutes?: number;
  estimatedCostUsd?: number;
  /** What it cost so far, or in the end. */
  costUsd?: number;
  /** Why it failed. */
  error?: string;
  /** The base model's score on the same eval set, to compare checkpoints with. */
  baseScore?: number;
  /** The checkpoint that serves requests, once deployed. */
  deployedCheckpoint?: string;
}

export const STAGES = ["Validating files", "Queued", "Training", "Evaluating", "Ready"] as const;

/** Which stage a status is at, and whether that stage failed. */
export function stageOf(job: Pick<FineTuneJobData, "status" | "step">): { index: number; failed: boolean } {
  switch (job.status) {
    case "validating":
      return { index: 0, failed: false };
    case "queued":
      return { index: 1, failed: false };
    case "running":
      return { index: 2, failed: false };
    case "evaluating":
      return { index: 3, failed: false };
    case "succeeded":
      return { index: 5, failed: false };
    default:
      // Failed or cancelled: on training once a step ran, else on file validation.
      return { index: job.step > 0 ? 2 : 0, failed: true };
  }
}

/** The checkpoint to deploy by default: the best eval score, else the lowest validation loss, else the last. */
export function bestCheckpoint(cps: Checkpoint[]): Checkpoint | undefined {
  if (!cps.length) return undefined;
  if (cps.some((c) => c.evalScore !== undefined)) return cps.reduce((a, b) => ((b.evalScore ?? -1) > (a.evalScore ?? -1) ? b : a));
  if (cps.some((c) => c.valLoss !== undefined)) return cps.reduce((a, b) => ((b.valLoss ?? Infinity) < (a.valLoss ?? Infinity) ? b : a));
  return cps[cps.length - 1];
}

export const usd = (n: number) => (n < 10 ? `$${n.toFixed(2)}` : `$${Math.round(n).toLocaleString("en-US")}`);
export const tokens = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
export const minutes = (m: number) => (m < 60 ? `${Math.max(1, Math.round(m))} min` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`);

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
/** "Dec 9, 14:05 UTC", the same on the server and in every browser. */
export const formatWhen = (iso: string) => `${dateText(DATE, new Date(iso))} UTC`;
