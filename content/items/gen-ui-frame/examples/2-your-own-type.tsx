"use client";

import { GenUiFrame, genUiChecks, type GenUiRegistry } from "@/components/ui/some-uiux/gen-ui-frame/gen-ui-frame";

export const title = "Your own type";
export const flush = true;

const SPEC = {
  type: "card",
  title: "Storage",
  children: [
    { type: "meter", label: "Used of 50 GB", value: 72 },
    { type: "button", label: "Upgrade", action: "upgrade", variant: "primary" },
  ],
};

const registry: GenUiRegistry = {
  meter: {
    spec: { props: { label: genUiChecks.string(80), value: genUiChecks.number } },
    render: ({ node }) => {
      const label = String(node.props.label ?? "");
      const value = Math.min(100, Math.max(0, Number(node.props.value) || 0));
      return (
        <div className="flex flex-col gap-1">
          <span className="text-[12px] text-muted-foreground">{label}</span>
          <div role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-[color:var(--su-accent,var(--primary))]" style={{ width: `${value}%` }} />
          </div>
        </div>
      );
    },
  },
};

export default function Example() {
  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[860px]">
        <GenUiFrame title="A type of your own" spec={SPEC} registry={registry} defaultShowSpec />
      </div>
    </div>
  );
}
