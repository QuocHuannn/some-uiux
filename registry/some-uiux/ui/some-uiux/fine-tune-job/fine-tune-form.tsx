"use client";
/**
 * Original some-uiux design.
 *
 * FineTuneForm: start a fine-tune. A base model, a dataset with a validation split, epochs, learning rate and batch
 * size, the new model's name, and an estimate of tokens, cost and time that follows every change.
 */
import { useId, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { cn } from "@/lib/some-uiux/utils";
import { estimate, minutes, modelId, suffixProblem, tokens, usd, type BaseModel, type FineTuneConfig, type TrainingDataset } from "./fine-tune-job-utils";

export interface FineTuneFormProps {
  models: BaseModel[];
  datasets: TrainingDataset[];
  /** Starting values; the rest have defaults (3 epochs, 1×, auto batch, 10% validation). */
  defaultConfig?: Partial<FineTuneConfig>;
  /** Starts the job. A rejection shows its message under the button. */
  onStart: (config: FineTuneConfig) => Promise<unknown> | void;
  /** Most epochs allowed. Default 10. */
  maxEpochs?: number;
  /** The heading. Default "New fine-tune". */
  title?: string;
  className?: string;
}

const BATCH = [
  { value: "auto", label: "Auto" },
  { value: "4", label: "4" },
  { value: "8", label: "8" },
  { value: "16", label: "16" },
  { value: "32", label: "32" },
];

export function FineTuneForm({ models, datasets, defaultConfig, onStart, maxEpochs = 10, title = "New fine-tune", className }: FineTuneFormProps) {
  const uid = useId();
  // The first model and dataset are picked once they are there, which can be after mount, and stay when others come before them.
  const [edits, setConfig] = useState<Partial<FineTuneConfig>>(defaultConfig ?? {});
  const config: FineTuneConfig = {
    baseModel: models[0]?.id ?? "",
    dataset: datasets[0]?.id ?? "",
    epochs: 3,
    learningRate: 1,
    batchSize: "auto",
    validationSplit: 0.1,
    suffix: "",
    ...edits,
  };
  if ((!edits.baseModel && models[0]) || (!edits.dataset && datasets[0])) setConfig({ ...edits, baseModel: edits.baseModel || (models[0]?.id ?? ""), dataset: edits.dataset || (datasets[0]?.id ?? "") });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof FineTuneConfig>(k: K, v: FineTuneConfig[K]) => setConfig((c) => ({ ...c, [k]: v }));

  const model = models.find((m) => m.id === config.baseModel);
  const dataset = datasets.find((d) => d.id === config.dataset);
  const est = estimate(config, model, dataset);
  const nameProblem = suffixProblem(config.suffix);
  const tooSmall = !!est && est.trainRows < 10;

  const start = async () => {
    setTried(true);
    if (nameProblem || !est || tooSmall || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onStart({ ...config, suffix: config.suffix.trim() });
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "The job did not start. Nothing was charged; try again.");
    } finally {
      setBusy(false);
    }
  };

  const label = "text-[12.5px] font-medium";
  return (
    <form
      noValidate
      aria-labelledby={`${uid}-t`}
      onSubmit={(e) => {
        e.preventDefault();
        void start();
      }}
      className={cn("@container/ft relative flex min-w-0 flex-col overflow-hidden rounded-[14px] border bg-card text-foreground", className)}
    >
      <div className="flex min-h-12 items-center border-b px-3.5 py-2.5">
        <h2 id={`${uid}-t`} className="m-0 text-[14px] font-semibold tracking-tight">
          {title}
        </h2>
      </div>
      <div className="grid grid-cols-1 @3xl/ft:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-5 px-4 py-4">
          <RadioGroup
            legend="Base model"
            variant="card"
            value={config.baseModel}
            onValueChange={(v) => set("baseModel", v)}
            options={models.map((m) => ({ value: m.id, label: m.name, description: `${m.contextK}K context · ${usd(m.trainPricePerMTok)} per 1M training tokens${m.note ? ` · ${m.note}` : ""}` }))}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-ds`} className={label}>
              Training data
            </label>
            <Select id={`${uid}-ds`} value={config.dataset} onChange={(e) => set("dataset", e.target.value)} options={datasets.map((d) => ({ value: d.id, label: d.name }))} />
            {dataset ? (
              <p className="m-0 text-[12.5px] text-muted-foreground tabular-nums">
                {dataset.rows.toLocaleString("en-US")} rows · {tokens(dataset.tokens)} tokens per epoch
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <span id={`${uid}-val`} className={label}>
              Held out for validation
            </span>
            <SegmentedControl
              aria-label="Held out for validation"
              size="sm"
              className="self-start"
              value={String(config.validationSplit)}
              onValueChange={(v) => set("validationSplit", Number(v))}
              options={[
                { value: "0", label: "None" },
                { value: "0.1", label: "10%" },
                { value: "0.2", label: "20%" },
              ]}
            />
            <p className="m-0 text-[12.5px] text-muted-foreground">{config.validationSplit ? "Validation loss shows when the model starts to memorise instead of learn." : "Without a validation set there is no validation loss to watch."}</p>
          </div>
          <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
            <legend className={cn(label, "mb-1.5 p-0")}>Training settings</legend>
            <div className="grid grid-cols-1 gap-3 @md/ft:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${uid}-ep`} className="text-[12.5px] text-muted-foreground">
                  Epochs
                </label>
                <NumberField id={`${uid}-ep`} value={config.epochs} min={1} max={maxEpochs} onValueChange={(v) => set("epochs", v ?? 1)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${uid}-lr`} className="text-[12.5px] text-muted-foreground">
                  Learning rate
                </label>
                <NumberField id={`${uid}-lr`} value={config.learningRate} min={0.1} max={4} step={0.1} formatOptions={{ maximumFractionDigits: 1, minimumFractionDigits: 1 }} aria-describedby={`${uid}-lr-h`} onValueChange={(v) => set("learningRate", v ?? 1)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${uid}-bs`} className="text-[12.5px] text-muted-foreground">
                  Batch size
                </label>
                <Select id={`${uid}-bs`} value={String(config.batchSize)} onChange={(e) => set("batchSize", e.target.value === "auto" ? "auto" : Number(e.target.value))} options={BATCH} />
              </div>
            </div>
            <p id={`${uid}-lr-h`} className="m-0 text-[12.5px] text-muted-foreground">
              The learning rate multiplies the base model&rsquo;s default: 1.0 keeps it, lower is safer on small or noisy data.
            </p>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-sfx`} className={label}>
              Model name
            </label>
            <Input id={`${uid}-sfx`} value={config.suffix} placeholder="support-v2" invalid={tried && !!nameProblem} aria-describedby={`${uid}-sfx-h`} onChange={(e) => set("suffix", e.target.value)} />
            <p id={`${uid}-sfx-h`} className={cn("m-0 text-[12.5px]", tried && nameProblem ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
              {tried && nameProblem ? nameProblem : <span className="font-mono break-all">{modelId(config.baseModel, config.suffix)}</span>}
            </p>
          </div>
        </div>

        <aside aria-label="Estimate" className="flex flex-col gap-3 border-t bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))] px-4 py-4 @3xl/ft:border-t-0 @3xl/ft:border-l">
          <h3 className="m-0 text-[13px] font-semibold">Estimate</h3>
          {est ? (
            <dl aria-live="polite" className="m-0 grid grid-cols-[minmax(0,1fr)_auto] gap-y-1.5 text-[12.5px] [&_dd]:pl-3">
              <dt className="text-muted-foreground">Training rows</dt>
              <dd className="m-0 text-right tabular-nums">{est.trainRows.toLocaleString("en-US")}</dd>
              <dt className="text-muted-foreground">Validation rows</dt>
              <dd className="m-0 text-right tabular-nums">{est.validationRows.toLocaleString("en-US")}</dd>
              <dt className="text-muted-foreground">Tokens trained</dt>
              <dd className="m-0 text-right tabular-nums">{tokens(est.trainTokens)}</dd>
              <dt className="text-muted-foreground">Time</dt>
              <dd className="m-0 text-right tabular-nums">about {minutes(est.minutes)}</dd>
              <dt className="border-t pt-2 font-medium">Cost</dt>
              <dd className="m-0 border-t pt-2 text-right text-[15px] font-semibold tabular-nums">{usd(est.costUsd)}</dd>
            </dl>
          ) : (
            <p className="m-0 text-[12.5px] text-muted-foreground">Pick a model and training data.</p>
          )}
          {tooSmall ? <p className="m-0 text-[12.5px] text-amber-700 dark:text-amber-300">Fewer than 10 rows are left to train on. Hold out less, or add rows.</p> : null}
          <p className="m-0 text-[12px] text-muted-foreground">You pay for tokens trained. Stopping early keeps the checkpoints made so far.</p>
          <span className="flex-1" />
          <Button type="submit" loading={busy} disabled={!est || tooSmall}>
            Start fine-tune
          </Button>
          {error ? (
            <p role="alert" className="m-0 text-[12.5px] text-red-700 dark:text-red-300">
              {error}
            </p>
          ) : null}
        </aside>
      </div>
    </form>
  );
}
