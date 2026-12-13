import { Progress, ProgressCircle } from "@/components/ui/some-uiux/progress";

export const title = "Right to left";

export default function ProgressRtlExample() {
  return (
    <div dir="rtl" className="pt-[25px] pb-[23px] grid w-full mx-auto max-w-[448px] justify-items-start gap-5">
      <Progress className="w-full" label="Uploading" value={50} valueLabel="top" />
      <Progress className="w-full" aria-label="Loading" indeterminate />
      <ProgressCircle aria-label="Upload" value={50} size="lg" showValue />
    </div>
  );
}
