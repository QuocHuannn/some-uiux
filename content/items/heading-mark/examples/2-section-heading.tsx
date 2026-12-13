import { HeadingMarkGroup } from "@/components/ui/some-uiux/heading-mark";
import { CANVASLY, PAYLANE } from "./marks";

export const title = "In a section heading";

const MARKS = [CANVASLY, PAYLANE];

export default function SectionHeadingExample() {
  return (
    <h2 className="text-[32px] font-semibold tracking-tight">
      Integrates with <HeadingMarkGroup marks={MARKS} join="and" />
    </h2>
  );
}
