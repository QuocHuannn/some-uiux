"use client";

import { useState, type ReactNode } from "react";
import { Toggle, ToggleGroup } from "@/components/ui/some-uiux/toggle-group";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Toggle Group";
export const flush = true;

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Bold = () => (
  <svg {...svg} strokeWidth={1.8}>
    <path d="M5 3h3.8a2.4 2.4 0 0 1 0 4.8H5zM5 7.8h4.4a2.6 2.6 0 0 1 0 5.2H5z" />
  </svg>
);
const Italic = () => (
  <svg {...svg}>
    <path d="M7 3h5M4 13h5M9.5 3l-3 10" />
  </svg>
);
const Underline = () => (
  <svg {...svg}>
    <path d="M4.5 3v4.5a3.5 3.5 0 0 0 7 0V3M3.5 13.5h9" />
  </svg>
);
const Strike = () => (
  <svg {...svg}>
    <path d="M11 4.5C10.4 3.6 9.3 3 8 3 6.3 3 5 4 5 5.4c0 .9.5 1.6 1.6 2.1M2.5 8h11M10.4 9.5c.4.4.6.9.6 1.5 0 1.4-1.3 2.5-3 2.5-1.5 0-2.7-.7-3.2-1.8" />
  </svg>
);
const Align = ({ lines }: { lines: [number, number][] }) => (
  <svg {...svg}>
    {lines.map(([a, b], i) => (
      <path key={i} d={`M${a} ${4 + i * 2.7}H${b}`} />
    ))}
  </svg>
);
const ALIGN_ICONS: Record<string, ReactNode> = {
  left: <Align lines={[[3, 13], [3, 10], [3, 13], [3, 9]]} />,
  center: <Align lines={[[3, 13], [4.5, 11.5], [3, 13], [5, 11]]} />,
  right: <Align lines={[[3, 13], [6, 13], [3, 13], [7, 13]]} />,
};
const ListIcon = () => (
  <svg {...svg}>
    <path d="M6 4h7.5M6 8h7.5M6 12h7.5M3 4h.01M3 8h.01M3 12h.01" />
  </svg>
);
const BoardIcon = () => (
  <svg {...svg}>
    <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
    <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
    <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
    <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
  </svg>
);
const GraphIcon = () => (
  <svg {...svg}>
    <circle cx="4" cy="4.5" r="1.7" />
    <circle cx="4" cy="11.5" r="1.7" />
    <circle cx="12" cy="8" r="1.7" />
    <path d="M5.6 5.2l4.8 2.1M5.6 10.8l4.8-2.1" />
  </svg>
);
const Pin = () => (
  <svg {...svg}>
    <path d="M9.5 2.5l4 4-2 .8-2.3 2.3.3 2.9-1 1-2.6-2.6-3.4 3.4M5.9 10.4L3.3 7.8l1-1 2.9.3 2.3-2.3z" />
  </svg>
);
const Bell = () => (
  <svg {...svg}>
    <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1H3zM6.5 13.5a1.6 1.6 0 0 0 3 0" />
  </svg>
);

function Group({ label, children, gap = "gap-6" }: { label: string; children: ReactNode; gap?: string }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`flex flex-wrap items-center justify-center ${gap}`}>{children}</div>
    </div>
  );
}

export default function ToggleGroupExample() {
  const [marks, setMarks] = useState<string[]>(["bold"]);
  const [align, setAlign] = useState<string | null>("left");

  return (
    <div className="flex flex-col items-center gap-8 px-4 py-10">
      <Group label="Formatting (multiple) and alignment (single, required)">
        <div className="flex items-center gap-4">
          <ToggleGroup
            type="multiple"
            aria-label="Formatting"
            value={marks}
            onValueChange={setMarks}
            options={[
              { value: "bold", icon: <Bold />, tooltip: "Bold" },
              { value: "italic", icon: <Italic />, tooltip: "Italic" },
              { value: "underline", icon: <Underline />, tooltip: "Underline" },
              { value: "strike", icon: <Strike />, tooltip: "Strikethrough" },
            ]}
          />
          <div className="rounded-[10px] p-0.5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]">
            <ToggleGroup
              type="single"
              required
              variant="ghost"
              attached={false}
              className="gap-0.5"
              aria-label="Alignment"
              value={align}
              onValueChange={setAlign}
              options={(["left", "center", "right"] as const).map((v) => ({ value: v, icon: ALIGN_ICONS[v], tooltip: `Align ${v}` }))}
            />
          </div>
        </div>
      </Group>
      <p
        className={cn(
          "w-full max-w-[384px] rounded-[12px] border bg-card px-4 py-3 text-[14px] leading-relaxed",
          marks.includes("bold") && "font-semibold",
          marks.includes("italic") && "italic",
          marks.includes("underline") && "underline",
          marks.includes("strike") && "line-through",
          align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left",
        )}
      >
        The agent drafted three pricing tiers and is waiting for your review.
      </p>
      <Group label="View switch: icon + label, small">
        <ToggleGroup
          type="single"
          required
          size="sm"
          aria-label="View"
          defaultValue="list"
          options={[
            { value: "list", label: "List", icon: <ListIcon /> },
            { value: "board", label: "Board", icon: <BoardIcon /> },
            { value: "graph", label: "Graph", icon: <GraphIcon /> },
            { value: "timeline", label: "Timeline", disabled: true },
          ]}
        />
      </Group>
      <Group label="Spaced, ghost, and vertical" gap="gap-4">
        <ToggleGroup
          type="single"
          variant="ghost"
          size="sm"
          attached={false}
          aria-label="Trace detail"
          defaultValue="steps"
          options={[
            { value: "steps", label: "Steps" },
            { value: "tools", label: "Tools" },
            { value: "cost", label: "Cost" },
          ]}
        />
        <ToggleGroup
          type="single"
          required
          orientation="vertical"
          aria-label="Density"
          defaultValue="comfortable"
          options={[
            { value: "compact", label: "Compact" },
            { value: "comfortable", label: "Comfortable" },
            { value: "spacious", label: "Spacious" },
          ]}
        />
      </Group>
      <Group label="Standalone Toggle">
        <div className="flex items-center gap-4">
          <Toggle variant="ghost" defaultPressed icon={<Pin />} aria-label="Pin" tooltip="Pin" />
          <Toggle size="sm" variant="outline" defaultPressed icon={<Bell />}>
            Notify me
          </Toggle>
          <Toggle variant="outline" disabled>
            Disabled
          </Toggle>
        </div>
      </Group>
    </div>
  );
}
