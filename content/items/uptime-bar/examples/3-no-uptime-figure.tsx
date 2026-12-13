import { UptimeBar, type UptimeDay } from "@/components/ui/some-uiux/uptime-bar/uptime-bar";

export const title = "Without uptime figure";
export const flush = true;

const DAYS: UptimeDay[] = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 9, 11 + i)),
  status: i === 12 ? "degraded" : "up",
}));

export default function UptimeBarNoFigureExample() {
  return (
    <div className="w-full pl-8 pr-[68px] py-8">
      <UptimeBar days={DAYS} label="Batch jobs" uptime={99.9} startLabel="Oct 11" endLabel="Now" />
    </div>
  );
}
