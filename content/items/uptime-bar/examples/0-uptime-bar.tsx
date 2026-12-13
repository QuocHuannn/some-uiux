import { UptimeBar, type DayStatus, type UptimeDay } from "@/components/ui/some-uiux/uptime-bar/uptime-bar";

export const title = "Uptime Bar";
export const flush = true;

/** 90 days ending on `end`; the first `blank` have no data, `marks` sets a status by index. */
function days(marks: Record<number, DayStatus>, blank = 0): UptimeDay[] {
  return Array.from({ length: 90 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 7, 10 + i)),
    status: i < blank ? "none" : (marks[i] ?? "up"),
  }));
}

export default function UptimeBarExample() {
  return (
    <div className="flex w-full flex-col gap-6 pl-8 pr-[68px] pt-[31px] pb-8">
      <UptimeBar days={days({ 23: "degraded", 58: "down", 71: "degraded" }, 3)} label="Model endpoint" sublabel="model-a" uptime={99.86} />
      <UptimeBar days={days({ 40: "degraded", 85: "degraded" })} label="Tool gateway" sublabel="mcp" uptime={99.97} />
      <UptimeBar days={days({})} label="Vector store" sublabel="search" uptime={100} />
    </div>
  );
}
