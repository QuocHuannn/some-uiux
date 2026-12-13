import { UptimeBar, type DayStatus, type UptimeDay } from "@/components/ui/some-uiux/uptime-bar/uptime-bar";

export const title = "Small";
export const flush = true;

function days(marks: Record<number, DayStatus>, blank = 0): UptimeDay[] {
  return Array.from({ length: 90 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 7, 10 + i)),
    status: i < blank ? "none" : (marks[i] ?? "up"),
  }));
}

export default function UptimeBarSmallExample() {
  return (
    <div className="flex w-full flex-col gap-[15px] pl-8 pr-[68px] py-8">
      <UptimeBar days={days({})} label="Vector store" size="sm" endLabel="" uptime={100} />
      <UptimeBar days={days({ 23: "degraded", 58: "down", 71: "degraded" }, 3)} label="Agent runs" size="sm" endLabel="" uptime={99.86} />
    </div>
  );
}
