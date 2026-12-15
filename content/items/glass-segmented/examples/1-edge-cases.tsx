"use client";

import { useState, type ReactNode } from "react";
import { Braces, FileText, Image as ImageIcon, Sheet } from "lucide-react";
import { GlassSegmented } from "@/components/ui/some-uiux/glass-segmented/glass-segmented";

export const title = "Edge cases";
export const flush = true;

function Stage({ title, note, children, image }: { title: string; note: string; children: ReactNode; image?: string }) {
  return (
    <section className="grid gap-2">
      <div>
        <h3 className="text-[13px] font-semibold">{title}</h3>
        <p className="text-[12.5px] text-muted-foreground">{note}</p>
      </div>
      <div className="relative isolate flex min-h-32 items-center justify-center overflow-hidden rounded-[18px] px-2 py-8 shadow-[0_0_0_1px_var(--border)]">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{ background: "radial-gradient(50% 70% at 25% 35%, var(--chart-1), transparent 70%), radial-gradient(45% 65% at 80% 70%, var(--chart-3), transparent 70%), var(--muted)" }}
          />
        )}
        {children}
      </div>
    </section>
  );
}

export default function GlassSegmentedEdgeCases() {
  const [format, setFormat] = useState("png");
  const [range, setRange] = useState("custom");

  return (
    <div className="mx-auto grid w-full max-w-[600px] gap-8 px-3 py-8 sm:px-6">
      <Stage title="Icons, a disabled segment, small size" note="JSON export is not available for this board: the keys and a drag skip it." image="/demo/workspace/market-stalls.webp">
        <GlassSegmented
          label="Export format"
          size="sm"
          value={format}
          onValueChange={setFormat}
          options={[
            { value: "png", label: "PNG", icon: <ImageIcon /> },
            { value: "pdf", label: "PDF", icon: <FileText />, badge: 2 },
            { value: "json", label: "JSON", icon: <Braces />, disabled: true },
            { value: "csv", label: "CSV", icon: <Sheet /> },
          ]}
        />
      </Stage>
      <Stage title="No match, then five long labels" note="A value outside the options hides the drop until a segment is picked; long labels are cut with an ellipsis at full width.">
        <GlassSegmented
          label="Report range"
          fullWidth
          value={range}
          onValueChange={setRange}
          options={[
            { value: "today", label: "Today so far" },
            { value: "week", label: "This working week" },
            { value: "month", label: "Month to date" },
            { value: "quarter", label: "Quarter" },
            { value: "year", label: "Year" },
          ]}
        />
      </Stage>
      <Stage title="Two options, uncontrolled" note="The first option is chosen by default.">
        <GlassSegmented label="Layout" options={[{ value: "map", label: "Map" }, { value: "list", label: "List" }]} />
      </Stage>
    </div>
  );
}
