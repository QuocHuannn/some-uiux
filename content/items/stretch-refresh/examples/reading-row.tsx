import type { Reading } from "./demo-data";

export function ReadingRow({ reading }: { reading: Reading }) {
  return (
    <div className="flex items-start justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{reading.sensor}</span>
        <span className="truncate text-xs text-muted-foreground">
          {reading.zone} · {reading.note}
        </span>
      </div>
      <div className="flex flex-none flex-col items-end gap-0.5">
        <span className="text-sm font-semibold tabular-nums">{reading.value}</span>
        <span className="text-xs text-muted-foreground">{reading.ago}</span>
      </div>
    </div>
  );
}
