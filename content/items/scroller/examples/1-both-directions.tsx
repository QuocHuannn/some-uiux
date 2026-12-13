"use client";

import { Scroller } from "@/components/ui/some-uiux/scroller/scroller";

export const title = "Both directions";

const MODELS = ["Model A", "Model B", "Model C", "Model D", "Model E", "Model F"];
const HOURS = Array.from({ length: 12 }, (_, i) => `${String(i * 2).padStart(2, "0")}:00`);
/* Tokens (thousands) per model and two-hour window. */
const DATA = MODELS.map((_, m) => HOURS.map((__, h) => Math.round(40 + ((m * 37 + h * 53) % 160) + (h > 3 && h < 9 ? 120 : 0) - m * 9)));

export default function BothDirectionsExample() {
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-2">
      <p className="text-[13px] font-medium">
        Tokens by model and hour <span className="font-normal text-muted-foreground">(thousands)</span>
      </p>
      <Scroller orientation="both" label="Tokens by model and hour" buttons className="h-60 rounded-xl border bg-card">
        <table className="w-max border-separate border-spacing-0 text-[12.5px] tabular-nums">
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-[2] bg-card px-3 py-2 text-left font-medium">
                Model
              </th>
              {HOURS.map((h) => (
                <th key={h} scope="col" className="sticky top-0 z-[1] bg-card px-3 py-2 text-right font-medium text-muted-foreground">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MODELS.map((m, i) => (
              <tr key={m}>
                <th scope="row" className="sticky left-0 z-[1] border-t bg-card px-3 py-2 text-left font-medium whitespace-nowrap">
                  {m}
                </th>
                {DATA[i]!.map((v, j) => (
                  <td key={j} className="border-t px-3 py-2 text-right">
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Scroller>
    </div>
  );
}
