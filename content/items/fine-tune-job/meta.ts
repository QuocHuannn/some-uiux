import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "fine-tune-job",
  title: "Fine-tune Job",
  description: "Start and watch a fine-tune. A form picks the base model and training data, sets epochs, learning rate and batch size, and estimates tokens, cost and time as you change them; the job page shows its stages, progress, live training and validation loss, checkpoints with eval scores against the base model, and Deploy or Compare with base.",
  section: "Blocks",
  category: "Evals & data",
  variants: [
    { title: "Fine-tune form", description: "Base model, training data, validation split, epochs, learning rate, batch size, model name and a live estimate." },
    { title: "Fine-tune job", description: "Stages, progress, loss curves, checkpoints, Deploy, Compare with base, Stop and Retry." },
  ],
  usedFor: ["Model platforms", "Custom model training", "Training dashboards", "Choosing a checkpoint", "Cost estimates before training"],
  examples: [
    { title: "Fine-tune Job", controls: ["Fail during training", "Reset"], registry: ["fine-tune-job"] },
    { title: "Finished job", controls: [], registry: ["fine-tune-job"] },
    { title: "Failed job", controls: [], registry: ["fine-tune-job"] },
  ],
  registry: ["fine-tune-job"],
  props: [
    {
      title: "FineTuneForm",
      rows: [
        { name: "models", type: "BaseModel[]", description: "id, name, contextK, trainPricePerMTok (USD per million training tokens), mTokPerMinute (for the time estimate) and a note." },
        { name: "datasets", type: "TrainingDataset[]", description: "id, name, rows and tokens (one pass over every row)." },
        { name: "defaultConfig", type: "Partial<FineTuneConfig>", description: "Starting values. Defaults: the first model and dataset, 3 epochs, 1.0× learning rate, auto batch size, 10% validation." },
        { name: "onStart", type: "(config) => Promise | void", description: "Starts the job with baseModel, dataset, epochs, learningRate, batchSize, validationSplit and suffix. A rejection shows its message under the button." },
        { name: "maxEpochs", type: "number", default: "10", description: "Most epochs allowed." },
        { name: "title", type: "string", default: "\"New fine-tune\"", description: "The heading." },
      ],
    },
    {
      title: "FineTuneJob",
      rows: [
        { name: "job", type: "FineTuneJobData", description: "id, model (the id it produces), baseModel, dataset, status (validating, queued, running, evaluating, succeeded, failed, cancelled), createdAt, epochs, totalSteps, step, loss points (step, train, val), checkpoints (epoch, step, losses, evalScore), etaMinutes, estimatedCostUsd, costUsd, error, baseScore and deployedCheckpoint. Pass a new one as it changes." },
        { name: "onCancel", type: "() => Promise | void", description: "Adds Stop while the job is active, behind a confirm. A rejection shows its message." },
        { name: "onDeploy", type: "(checkpointId) => Promise | void", description: "Adds Deploy once it succeeded, with a checkpoint picker (the best is chosen first) and a confirm." },
        { name: "onCompare", type: "(checkpointId) => void", description: "Adds Compare with base once it succeeded." },
        { name: "onRetry", type: "() => void", description: "Adds Retry after a failure." },
        { name: "logEvery", type: "number", description: "Steps between loss points, to lay the chart out before the points arrive. Default: from the points." },
        { name: "estimate / bestCheckpoint / stageOf", type: "helpers", description: "The same estimate, default checkpoint and stage on your side." },
      ],
    },
  ],
  handles: [
    "Estimates training rows, validation rows, tokens, time and cost from the model's price and the data's size, and updates it on every change.",
    "Checks the model name before starting and shows the full id it will get; warns when the validation split leaves too few rows to train on.",
    "Shows the job's five stages and marks the one that failed, with the reason and what to try next.",
    "Draws training and validation loss as they arrive, filling the chart from the left instead of re-spacing every point, and says what a rising validation loss means.",
    "Lists a checkpoint per epoch with its losses and eval score against the base model, picks the best one, and deploys the one you choose after a confirm.",
    "Stops a running job behind a confirm that says what is kept and what is charged.",
    "Announces each status change once in a polite live region.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The form or the job is there as it is", timing: "none" },
    { state: "Change a setting", moves: "The estimate updates", timing: "none" },
    { state: "Training", moves: "The progress bar fills and the loss lines grow to the right; the end dot glides to the new point", timing: "280ms per point, none with reduced motion" },
    { state: "Failed", moves: "The stage turns red and a box says why", timing: "none" },
    { state: "Deploy", moves: "A confirm, then the row is marked Deployed", timing: "dialog 180ms" },
  ],
  worksWith: [
    { slug: "dataset-manager", title: "Dataset Manager", note: "Where the training data comes from." },
    { slug: "experiment-compare", title: "Experiment Compare", note: "Compare with base opens here." },
    { slug: "chart", title: "Chart", note: "Draws the loss curves." },
    { slug: "stepper", title: "Stepper", note: "The job stages." },
  ],
  notes: [],
  whenToUse: [
    "A model platform lets customers train their own models and needs a page to start and follow a job.",
    "Choosing which checkpoint to ship, by validation loss and eval score.",
  ],
  whenNotToUse: [
    "A generic background job or queue: use [Run Overview](/docs/run-overview).",
    "Comparing eval runs in general: use [Experiment Compare](/docs/experiment-compare).",
  ],
};

export default meta;
