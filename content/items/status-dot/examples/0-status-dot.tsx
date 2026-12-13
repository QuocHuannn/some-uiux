import { StatusDot, type StatusDotState } from "@/components/ui/some-uiux/status-dot";

export const title = "Status Dot";
export const flush = true;

const STATES: StatusDotState[] = ["idle", "busy", "blocked", "failed", "finished"];

export default function StatusDotExample() {
  return (
    <div className="flex flex-col items-center gap-2.5 px-4 pt-[39px] pb-[39px]">
      <span className="text-[13px] text-muted-foreground">States</span>
      <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-[13px]">
        {STATES.map((s) => (
          <span key={s} className="inline-flex items-center gap-2">
            <StatusDot state={s} pulse={false} label={false} />
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
