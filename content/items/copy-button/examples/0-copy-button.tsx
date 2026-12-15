"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Copy Button";

const CLIPBOARD = [
  { value: "allowed", label: "Allowed" },
  { value: "blocked", label: "Blocked" },
];
const VARIANTS = [
  { value: "secondary", label: "Secondary" },
  { value: "ghost", label: "Ghost" },
];
const SIZES = [
  { value: "xs", label: "XS" },
  { value: "sm", label: "SM" },
  { value: "md", label: "MD" },
];

const LINK = "acme.dev/share/launch-review";
const CODE = "TEAM-4821";

export default function CopyButtonExample() {
  const [clipboard, setClipboard] = useState("allowed");
  const [variant, setVariant] = useState<"secondary" | "ghost">("secondary");
  const [size, setSize] = useState<"xs" | "sm" | "md">("sm");
  // "Blocked" stands in for a page where the browser refuses clipboard access.
  const value = (text: string) =>
    clipboard === "blocked"
      ? () => {
          throw new Error("Clipboard blocked");
        }
      : text;

  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-5 p-4 sm:p-6">
        <div className="grid gap-1.5">
          <span id="cb-link" className="text-[12.5px] text-muted-foreground">
            Share link
          </span>
          <div className="flex min-w-0 items-center gap-2 rounded-[10px] bg-card py-1 ps-3 pe-1 shadow-[0_0_0_1px_var(--border)]">
            <code aria-labelledby="cb-link" className="min-w-0 flex-1 truncate font-mono text-[13px]">
              {LINK}
            </code>
            <CopyButton value={value(`https://${LINK}`)} label="Copy link" variant={variant} size={size} />
          </div>
        </div>
        <div className="flex items-center gap-3 text-[13px]">
          <span className="text-muted-foreground">Invite code</span>
          <code className="font-mono">{CODE}</code>
          <span className="ms-auto">
            <CopyButton value={value(CODE)} label="Copy invite code" iconOnly variant="ghost" size={size} />
          </span>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Clipboard">
            <SegmentedControl aria-label="Clipboard" size="sm" value={clipboard} onValueChange={setClipboard} options={CLIPBOARD} />
          </PanelRow>
          <PanelRow label="Variant">
            <SegmentedControl aria-label="Variant" size="sm" value={variant} onValueChange={(v) => setVariant(v as "secondary" | "ghost")} options={VARIANTS} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "xs" | "sm" | "md")} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
