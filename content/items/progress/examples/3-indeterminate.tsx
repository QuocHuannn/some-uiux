import { ProgressCircle } from "@/components/ui/some-uiux/progress";

export const title = "Ring";

export default function ProgressIndeterminateExample() {
  return (
    <div className="pt-[22px] pb-[25px] flex w-full flex-col items-center gap-[11px] text-[12px] text-muted-foreground">
      <p>Ring: 16, 24, 32 px, then lg with the value, then indeterminate</p>
      <div className="flex items-center gap-6">
        <ProgressCircle aria-label="16 px" value={41} size={16} />
        <ProgressCircle aria-label="24 px" value={41} size={24} />
        <ProgressCircle aria-label="32 px" value={41} size={32} />
        <ProgressCircle aria-label="Large with value" value={41} size="lg" showValue tone="success" />
        <ProgressCircle aria-label="Loading" indeterminate size={24} />
        <ProgressCircle aria-label="Loading small" indeterminate size={24} className="[&_circle:last-child]:stroke-muted-foreground [&>svg]:drop-shadow-none" />
      </div>
    </div>
  );
}
