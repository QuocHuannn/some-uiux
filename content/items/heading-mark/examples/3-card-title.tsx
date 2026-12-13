import { HeadingMark } from "@/components/ui/some-uiux/heading-mark";
import { TICKETRY } from "./marks";

export const title = "Before a card title";

const MARKS = [TICKETRY];

export default function CardTitleExample() {
  return (
    <div className="w-full max-w-[360px] rounded-xl border bg-background p-5">
      <p className="flex items-center gap-2 text-[18px] font-semibold">
        <HeadingMark {...MARKS[0]} />
        Ticketry sync
      </p>
      <p className="mt-1 text-[13px] text-muted-foreground">Issues update in both tools.</p>
    </div>
  );
}
