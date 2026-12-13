import { RecordTimeline } from "@/components/ui/some-uiux/blocks/crm/record-timeline";
import { EVENTS } from "./demo-data";

export const title = "Without filters or a note field";

const events = EVENTS.filter((e) => ["c1", "s1", "m1"].includes(e.id));

export default function RecordTimelinePlain() {
  return (
    <div className="px-[22px] pt-2 pb-4">
      <RecordTimeline events={events} filterable={false} />
    </div>
  );
}
