"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ExpressiveSlider } from "@/components/ui/some-uiux/expressive-slider/expressive-slider";

export const title = "In a form";

const LARGE_RUN = 20;

export default function ExpressiveSliderFormExample() {
  const [copies, setCopies] = useState(12);
  const [status, setStatus] = useState("");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setStatus(`Queued ${data.get("copies")} copies at ${data.get("scale")}% scale, ink at ${data.get("ink")}%.`);
  };

  return (
    <form onSubmit={submit} className="mx-auto grid w-full max-w-[420px] gap-5 px-5 py-10">
      <fieldset className="grid min-w-0 gap-6 rounded-xl border border-border p-4 pt-3">
        <legend className="px-1 text-[13px] font-medium">Print job</legend>
        <ExpressiveSlider
          variant="bubble"
          label="Copies"
          name="copies"
          value={copies}
          onValueChange={(v) => {
            setCopies(v);
            setStatus("");
          }}
          min={1}
          max={50}
          formatValue={(v) => (v === 1 ? "1 copy" : `${v} copies`)}
        />
        {copies > LARGE_RUN && (
          <p className="-mt-3 text-[12.5px] text-muted-foreground">Runs over {LARGE_RUN} copies go to the back-office printer.</p>
        )}
        <ExpressiveSlider variant="wave" label="Scale" name="scale" defaultValue={100} min={50} max={200} step={5} largeStep={25} bars={24} formatValue={(v) => `${v}%`} />
        <ExpressiveSlider variant="fluid" label="Ink density" name="ink" defaultValue={70} min={20} max={100} step={5} formatValue={(v) => `${v}%`} />
      </fieldset>
      <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit">Send to printer</Button>
        <p role="status" className="min-w-0 text-[12.5px] text-muted-foreground">
          {status}
        </p>
      </div>
    </form>
  );
}
