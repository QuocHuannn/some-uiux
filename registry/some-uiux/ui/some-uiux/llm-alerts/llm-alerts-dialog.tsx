"use client";
/** @registry part-of="llm-alerts" */
// Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/alerts/{createAlertModal.tsx,alertForm.tsx} @9254d10. Modified by some-uiux.

import { useId, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { Select } from "@/components/ui/some-uiux/select";
import { METRICS, WINDOWS, validateDraft, valueText, windowText, type AlertDraft, type AlertMetric, type AlertSeverity, type ChannelKind } from "./llm-alerts-utils";

const ERROR = "text-[12.5px] text-red-600 dark:text-red-400";
const CHANNELS: { value: ChannelKind; label: string; placeholder: string }[] = [
  { value: "email", label: "Email", placeholder: "oncall@company.com" },
  { value: "webhook", label: "Webhook", placeholder: "https://hooks.company.com/alerts" },
  { value: "chat", label: "Chat", placeholder: "#ai-ops" },
];
const trash = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
  </svg>
);

export const EMPTY_ALERT: AlertDraft = { name: "", metric: "error-rate", comparator: "above", threshold: 5, windowMinutes: 10, minRequests: 20, severity: "warning", channels: [{ kind: "email", target: "" }] };

export function AlertDialog({ open, onClose, initial, onSubmit }: { open: boolean; onClose: () => void; initial: AlertDraft; onSubmit: (d: AlertDraft) => Promise<void> }) {
  const uid = useId();
  const [d, setD] = useState(initial);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const v = validateDraft(d);
  const m = METRICS[d.metric];
  const editing = !!initial.id;
  return (
    <Dialog
      open={open}
      size="lg"
      sheet
      onOpenChange={(o) => !o && !busy && onClose()}
      title={editing ? `Edit ${initial.name}` : "New alert"}
      description="It fires when the condition holds over the window, and once more when it clears."
      footer={
        <>
          <Button size="sm" variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={`${uid}-f`} loading={busy}>
            {editing ? "Save alert" : "Create alert"}
          </Button>
        </>
      }
    >
      <form
        id={`${uid}-f`}
        noValidate
        className="flex flex-col gap-3.5 pb-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setTried(true);
          if (!v.ok) return;
          setBusy(true);
          setError(null);
          try {
            await onSubmit({ ...d, name: d.name.trim(), filter: d.filter?.trim() || undefined, channels: d.channels.map((c) => ({ ...c, target: c.target.trim() })) });
          } catch (err) {
            setError(err instanceof Error ? err.message : "The alert could not be saved.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Name" id={`${uid}-n`} error={tried ? v.name : null}>
          <Input id={`${uid}-n`} data-autofocus placeholder="Chat errors spiking" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
        </Field>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-[13px] font-medium">Condition</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <Select
              aria-label="Metric"
              value={d.metric}
              onChange={(e) => {
                const metric = e.target.value as AlertMetric;
                setD({ ...d, metric, comparator: metric === "eval-score" ? "below" : "above", threshold: metric === "eval-score" ? 80 : metric === "latency-p95" ? 4 : metric === "cost-hour" ? 50 : metric === "throttled" ? 100 : 5 });
              }}
              options={Object.entries(METRICS).map(([value, x]) => ({ value, label: x.label }))}
              className="col-span-2 sm:col-span-1"
            />
            <Select
              aria-label="Comparison"
              value={d.comparator}
              onChange={(e) => setD({ ...d, comparator: e.target.value as "above" | "below" })}
              options={[
                { value: "above", label: "above" },
                { value: "below", label: "below" },
              ]}
            />
            <NumberField
              aria-label="Threshold"
              locale="en-US"
              min={0}
              max={m.max}
              step={m.step}
              stepper="none"
              prefix={m.unit === "$" ? "$" : undefined}
              suffix={m.unit && m.unit !== "$" ? m.unit : undefined}
              value={d.threshold}
              onValueChange={(x) => setD({ ...d, threshold: x ?? Number.NaN })}
              invalid={tried && !!v.threshold}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select aria-label="Window" value={String(d.windowMinutes)} onChange={(e) => setD({ ...d, windowMinutes: Number(e.target.value) })} options={WINDOWS.map((w) => ({ value: String(w), label: `over ${windowText(w)}` }))} />
            <NumberField aria-label="Minimum requests in the window" locale="en-US" min={0} stepper="none" prefix="at least" suffix="requests" value={d.minRequests ?? 0} onValueChange={(x) => setD({ ...d, minRequests: x ?? 0 })} />
          </div>
          {tried && v.threshold && <p className={ERROR}>Threshold: {v.threshold}</p>}
          <p className="text-[12.5px] text-muted-foreground">{Number.isFinite(d.threshold) ? `Fires when the ${m.short} is ${d.comparator} ${valueText(d.metric, d.threshold)} over ${windowText(d.windowMinutes)}${d.minRequests ? `, with at least ${d.minRequests} requests` : ""}.` : "Set a threshold."}</p>
        </fieldset>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Only for" optional id={`${uid}-o`}>
            <Input id={`${uid}-o`} placeholder="model is Atlas 4" value={d.filter ?? ""} onChange={(e) => setD({ ...d, filter: e.target.value })} />
          </Field>
          <Field label="Severity" id={`${uid}-s`}>
            <Select
              id={`${uid}-s`}
              value={d.severity}
              onChange={(e) => setD({ ...d, severity: e.target.value as AlertSeverity })}
              options={[
                { value: "critical", label: "Critical: page someone" },
                { value: "warning", label: "Warning" },
                { value: "info", label: "Info" },
              ]}
            />
          </Field>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-medium">Send to</legend>
          {d.channels.map((c, i) => (
            <div key={i} className="flex flex-col gap-1">
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-2">
                <Select size="sm" aria-label={`Channel ${i + 1} kind`} value={c.kind} onChange={(e) => setD({ ...d, channels: d.channels.map((x, j) => (j === i ? { kind: e.target.value as ChannelKind, target: "" } : x)) })} options={CHANNELS} />
                <Input
                  size="sm"
                  aria-label={`Channel ${i + 1} ${CHANNELS.find((k) => k.value === c.kind)!.label.toLowerCase()}`}
                  placeholder={CHANNELS.find((k) => k.value === c.kind)!.placeholder}
                  value={c.target}
                  invalid={tried && !!v.targets[i]}
                  onChange={(e) => setD({ ...d, channels: d.channels.map((x, j) => (j === i ? { ...x, target: e.target.value } : x)) })}
                />
                <Button size="sm" variant="ghost" icon={trash} aria-label={`Remove channel ${i + 1}`} onClick={() => setD({ ...d, channels: d.channels.filter((_, j) => j !== i) })} />
              </div>
              {tried && v.targets[i] && <p className={ERROR}>{v.targets[i]}</p>}
            </div>
          ))}
          {tried && v.channels && <p className={ERROR}>{v.channels}</p>}
          {d.channels.length < 5 && (
            <Button size="xs" variant="secondary" className="self-start" onClick={() => setD({ ...d, channels: [...d.channels, { kind: d.channels.some((c) => c.kind === "chat") ? "webhook" : "chat", target: "" }] })}>
              Add channel
            </Button>
          )}
        </fieldset>
        {error && (
          <p role="alert" className={ERROR}>
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
