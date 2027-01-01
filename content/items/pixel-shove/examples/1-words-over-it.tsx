"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { PixelShove, type PixelShoveHandle } from "@/components/ui/some-uiux/pixel-shove/pixel-shove";

export const title = "Words over it";

/** The picture is whole until someone touches it; the button throws it about once more. */
export default function WordsOverItExample() {
  const picture = useRef<PixelShoveHandle>(null);
  const [going, setGoing] = useState(false);
  return (
    <PixelShove ref={picture} src="/demo/workspace/bridge-dusk.webp" alt="A stone bridge over a river at dusk, its lamps lit" focalPoint={[0.6, 0.5]} cell={28} className="mx-auto aspect-auto h-[24rem] max-w-[760px] rounded-2xl">
      <div className="absolute inset-0 flex flex-col justify-end bg-[linear-gradient(transparent_30%,rgb(4_10_22/0.78))] p-5 text-white sm:p-7">
        <p className="m-0 text-[13px] font-medium text-white/85">Friday 9 October, from sunset</p>
        <h3 className="m-0 mt-1.5 text-balance text-[2.25rem] leading-none font-semibold tracking-[-0.035em] sm:text-[3rem]">Night swim under the bridge</h3>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button
            className="bg-white text-black hover:bg-white/90"
            aria-pressed={going}
            onClick={() => {
              setGoing(!going);
              if (!going) picture.current?.burst(0.5, 0.42, 1.3);
            }}
          >
            {going ? "You are coming" : "Count me in"}
          </Button>
          <span className="text-[13.5px] text-white/85">{going ? 42 : 41} swimmers so far</span>
        </div>
      </div>
    </PixelShove>
  );
}
