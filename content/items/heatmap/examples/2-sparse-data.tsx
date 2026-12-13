import { Heatmap } from "@/components/ui/some-uiux/heatmap/heatmap";

export const title = "Sparse data";

const ROWS = ["US East", "US West", "EU", "APAC", "LATAM"];
const COLS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const VALUES = [[52,59,64,73,83,88],[39,41,48,51,59,65],[34,37,45,54,61,72],[15,19,24,33,41,53],[null,null,8,11,16,22]];

export default function HeatmapSparseExample() {
  return (
    <div className="w-full max-w-[520px] p-4 [--su-accent:#6366f1]">
      <Heatmap rows={ROWS} columns={COLS} values={VALUES} min={0} max={100} label="Runs by region and month" />
    </div>
  );
}
