import { PriorityBars, PRIORITIES, PRIORITY_LABEL } from "@/components/ui/some-uiux/priority-bars";

export const title = "Priority Bars";

export default function PriorityBarsExample() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4 text-[13px]">
      {PRIORITIES.map((p) => (
        <div key={p} className="flex items-center gap-2">
          <PriorityBars priority={p} />
          <span>{PRIORITY_LABEL[p]}</span>
        </div>
      ))}
    </div>
  );
}
