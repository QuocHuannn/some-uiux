"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ButtonGroup } from "@/components/ui/some-uiux/button-group/button-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Narrow and vertical";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Reply = () => (
  <svg {...S}>
    <path d="M6.5 4 3 7.5 6.5 11M3 7.5h6a4 4 0 0 1 4 4v1" />
  </svg>
);
const Forward = () => (
  <svg {...S}>
    <path d="M9.5 4 13 7.5 9.5 11M13 7.5H7a4 4 0 0 0-4 4v1" />
  </svg>
);
const Flag = () => (
  <svg {...S}>
    <path d="M3.5 14V2.5M3.5 3h8l-1.5 3 1.5 3h-8" />
  </svg>
);
const Clock = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3l2 1.5" />
  </svg>
);
const Bold = () => (
  <svg {...S} strokeWidth={1.75}>
    <path d="M4.5 3h4a2.5 2.5 0 0 1 0 5h-4zM4.5 8h5a2.5 2.5 0 0 1 0 5h-5z" />
  </svg>
);
const Italic = () => (
  <svg {...S}>
    <path d="M10 3H6.5M9.5 13H6M9 3 7 13" />
  </svg>
);
const Code = () => (
  <svg {...S}>
    <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" />
  </svg>
);

const WIDTHS = [
  { value: "wide", label: "Wide" },
  { value: "narrow", label: "Narrow" },
];

export default function NarrowAndVerticalExample() {
  const [width, setWidth] = useState("narrow");
  return (
    <>
      <div className="mx-auto flex w-full max-w-lg flex-wrap items-start justify-center gap-6 p-4 sm:p-6">
        {/* Labels fold into their icons when the row runs out of room, and come back when it has room again. */}
        <div className="grid min-w-0 gap-2" style={{ width: width === "wide" ? 360 : 200, maxWidth: "100%" }}>
          <span className="text-[12px] text-muted-foreground tabular-nums">In a {width === "wide" ? 360 : 200}px column</span>
          <ButtonGroup
            label="Message actions"
            items={[
              { id: "reply", label: "Reply", icon: <Reply /> },
              { id: "forward", label: "Forward", icon: <Forward /> },
              { id: "flag", label: "Flag for follow-up", icon: <Flag /> },
              { id: "snooze", label: "Snooze until tomorrow", icon: <Clock />, disabled: true },
            ]}
          />
        </div>
        <ButtonGroup
          label="Text style"
          orientation="vertical"
          size="sm"
          items={[
            { id: "bold", label: "Bold", icon: <Bold /> },
            { id: "italic", label: "Italic", icon: <Italic /> },
            { id: "code", label: "Inline code", icon: <Code /> },
          ]}
          menu={{
            label: "More styles",
            items: [
              { id: "strike", label: "Strikethrough" },
              { id: "clear", label: "Clear formatting" },
            ],
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Container">
            <SegmentedControl aria-label="Container" size="sm" value={width} onValueChange={setWidth} options={WIDTHS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
