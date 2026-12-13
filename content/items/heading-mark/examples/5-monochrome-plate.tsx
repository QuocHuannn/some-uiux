import { HeadingMarkGroup, type InlineMark } from "@/components/ui/some-uiux/heading-mark";

export const title = "Monochrome icons on a plate";

const MARKS: InlineMark[] = [
  { icon: { icon: "◆", tone: "currentColor" }, label: "Diamond" },
  { icon: { icon: "●", tone: "currentColor" }, label: "Circle" },
];

export default function MonochromePlateExample() {
  return (
    <h2 className="text-[40px] font-semibold tracking-tight">
      Built on <HeadingMarkGroup marks={MARKS} tile="soft" join="and" />
    </h2>
  );
}
