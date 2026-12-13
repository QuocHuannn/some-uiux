import { HeadingMark } from "@/components/ui/some-uiux/heading-mark";
import { HUDDLE } from "./marks";

export const title = "In running text";

const MARKS = [HUDDLE];

export default function RunningTextExample() {
  return (
    <p className="max-w-[560px] text-[16px] leading-7">
      Post updates straight to <HeadingMark {...MARKS[0]} /> channels, and keep the thread in one place.
    </p>
  );
}
