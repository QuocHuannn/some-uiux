"use client";

import { useState } from "react";
import { Countdown } from "@/components/ui/some-uiux/countdown/countdown";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Minute rollover, flip";

export default function CountdownRolloverFlipExample() {
  const [to, setTo] = useState(() => Date.now() + 62_000);
  return (
    <div className="flex flex-col items-center gap-5">
      <Countdown to={to} variant="flip" size="lg" units={["minutes", "seconds"]} separators />
      <Button variant="secondary" size="sm" onClick={() => setTo(Date.now() + 62_000)}>
        Start again at 1:02
      </Button>
    </div>
  );
}
