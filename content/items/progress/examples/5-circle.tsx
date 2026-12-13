import { Progress } from "@/components/ui/some-uiux/progress";

export const title = "Indeterminate";

export default function ProgressIndeterminateBarsExample() {
  return (
    <div className="pt-[22px] pb-[25px] grid w-full mx-auto max-w-[448px] gap-6 text-[12px] text-muted-foreground">
      <p className="-mb-[13px] text-center">A band of light crosses the track; it is a progress signal, so it loops</p>
      <Progress aria-label="Connecting" indeterminate size="sm" />
      <Progress aria-label="Indexing" indeterminate size="md" />
      <Progress aria-label="Syncing" indeterminate tone="info" size="lg" />
    </div>
  );
}
