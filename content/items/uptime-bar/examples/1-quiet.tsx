import { UptimeBar, type DayStatus, type UptimeDay } from "@/components/ui/some-uiux/uptime-bar/uptime-bar";

export const title = "Quiet";
export const flush = true;

const MARKS: Record<number, DayStatus> = { 23: "degraded", 58: "down", 71: "degraded" };
const DAYS: UptimeDay[] = Array.from({ length: 90 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 7, 10 + i)),
  status: i < 3 ? "none" : (MARKS[i] ?? "up"),
}));

export default function UptimeBarQuietExample() {
  return (
    <div className="flex w-full flex-col gap-3 pl-8 pr-[68px] py-8">
      <UptimeBar days={DAYS} label="Tool gateway" uptime={99.86} />
      <p className="text-[13px] text-muted-foreground">Focus the row, move with the arrow keys and press Enter to pick a day.</p>
    </div>
  );
}
