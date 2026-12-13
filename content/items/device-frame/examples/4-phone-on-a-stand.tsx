import { PhoneFrame } from "@/components/ui/some-uiux/blocks/marketing/device-frame";

export const title = "Phone on a charging stand";

/** A standby clock, written as fixed demo text: a real clock would read the time after mount. */
export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[560px] px-3 py-8">
      <PhoneFrame orientation="landscape" stand>
        <div className="absolute inset-0 flex items-center justify-between bg-muted px-[8%]">
          <span className="text-[clamp(40px,14cqw,96px)] leading-none font-semibold tracking-tight tabular-nums">06:55</span>
          <span className="text-right text-[clamp(11px,2.4cqw,15px)] leading-snug text-muted-foreground">
            Wednesday
            <br />
            64%, charging
          </span>
        </div>
      </PhoneFrame>
    </div>
  );
}
