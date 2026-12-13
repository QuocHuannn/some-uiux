"use client";
/** @registry part-of="node-graph-editor" */

import { useId } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { optionValue, type ParamValue, type PreviewData, type WidgetDef } from "./graph-utils";

const Dice = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
    <path d="M5.8 5.8v.01M10.2 5.8v.01M8 8v.01M5.8 10.2v.01M10.2 10.2v.01" />
  </svg>
);

const lab = "text-[11px] text-muted-foreground";

/** One parameter control. Disabled while a run is going, read only, or on a view-only canvas. */
export function WidgetField({ w, value, onChange, disabled, nodeTitle }: { w: WidgetDef; value: ParamValue | undefined; onChange: (v: ParamValue) => void; disabled?: boolean; nodeTitle: string }) {
  const id = useId();
  const name = `${w.label} of ${nodeTitle}`;
  if (w.kind === "toggle") {
    return (
      <div className="flex h-full items-center justify-between gap-2 px-3">
        <label htmlFor={id} className="text-[11.5px] text-muted-foreground">
          {w.label}
        </label>
        <Switch id={id} aria-label={name} checked={!!value} disabled={disabled} onCheckedChange={onChange} />
      </div>
    );
  }
  return (
    <div className="px-3 pt-1.5">
      {w.kind === "number" && w.slider ? (
        <>
          <div className="flex items-baseline justify-between">
            <label htmlFor={id} className={lab}>
              {w.label}
            </label>
            <span className="font-mono text-[11px] tabular-nums text-foreground">{Number(value ?? w.default ?? 0)}</span>
          </div>
          <Slider id={id} aria-label={name} size="sm" hideValue min={w.min ?? 0} max={w.max ?? 100} step={w.step ?? 1} value={Number(value ?? w.default ?? 0)} disabled={disabled} onValueChange={(v) => onChange(v)} className="mt-0" />
        </>
      ) : (
        <>
          <label htmlFor={id} className={cn(lab, "mb-1.5 block")}>
            {w.label}
          </label>
          {w.kind === "text" &&
            (w.multiline === false ? (
              <Input id={id} size="sm" value={String(value ?? "")} placeholder={w.placeholder} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
            ) : (
              <textarea id={id} value={String(value ?? "")} placeholder={w.placeholder} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="block h-[72px] w-full resize-none rounded-lg border border-border bg-card px-2.5 py-1.5 text-[12px] leading-snug outline-none focus-visible:border-ring disabled:opacity-60" />
            ))}
          {w.kind === "number" && !w.slider && <Input id={id} size="sm" type="number" min={w.min} max={w.max} step={w.step} value={Number(value ?? w.default ?? 0)} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />}
          {w.kind === "select" && (
            <Select id={id} size="sm" value={String(value ?? optionValue(w.options[0]))} disabled={disabled} options={w.options} onChange={(e) => onChange(e.target.value)} />
          )}
          {w.kind === "seed" && (
            <div className="flex gap-2">
              <Input id={id} size="sm" className="min-w-0 flex-1 font-mono" type="number" value={Number(value ?? 0)} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />
              <Button variant="secondary" size="sm" icon={<Dice />} aria-label={`Randomize ${w.label}`} disabled={disabled} onClick={() => onChange(Math.floor(Math.random() * 99999))}>
                Random
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** The preview area of a node: a placeholder before a run, the result after. */
export function PreviewBox({ data }: { data?: PreviewData; kind: "text" | "image" | "audio" }) {
  const box = "relative h-[95px] overflow-hidden rounded-lg";
  if (!data) {
    return (
      <div className={cn(box, "grid place-items-center bg-muted/70 text-[11px] text-muted-foreground")}>
        <span>Preview appears after a run</span>
      </div>
    );
  }
  if (data.kind === "text")
    return (
      <div className={cn(box, "bg-muted/70 p-2 text-[11px] leading-snug text-foreground")}>
        <p className="line-clamp-5">{data.text}</p>
      </div>
    );
  if (data.kind === "audio")
    return (
      <div className={cn(box, "flex items-center justify-center gap-[2.5px] bg-muted/70 px-3")} role="img" aria-label="Audio levels">
        {data.levels.map((l, i) => (
          <span key={i} className="w-[2.5px] rounded-full bg-emerald-500" style={{ height: `${Math.max(6, Math.min(1, l) * 78)}%` }} />
        ))}
      </div>
    );
  const h = data.hue ?? 330;
  return (
    <div className={box} role="img" aria-label={data.caption ?? "Image"}>
      {data.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={data.src} alt="" className="size-full object-cover" />
      ) : (
        <div className="size-full" style={{ background: `radial-gradient(120% 90% at 18% 18%, hsl(${h} 78% 58%) 0%, transparent 62%), radial-gradient(90% 80% at 85% 95%, hsl(${(h + 55) % 360} 92% 52%) 0%, transparent 65%), linear-gradient(135deg, hsl(${h} 55% 28%), hsl(${(h + 20) % 360} 60% 16%))` }} />
      )}
      {data.caption && <span className="absolute bottom-1.5 left-1.5 right-1.5 truncate rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] text-white">{data.caption}</span>}
    </div>
  );
}
