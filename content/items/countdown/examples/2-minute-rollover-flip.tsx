"use client";

import { useEffect, useState } from "react";
import { Countdown } from "@/components/ui/some-uiux/countdown/countdown";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Minute rollover, flip";

export default function CountdownRolloverFlipExample() {
  const [to, setTo] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setTo(Date.now() + 62_000), []);
  return (
    <div className="flex flex-col items-center gap-5">
      {/* Until the browser's clock is read, a fixed clock shows 1:02. */}
      <Countdown to={to ?? 62_000} now={to === null ? 0 : undefined} variant="flip" size="lg" units={["minutes", "seconds"]} separators />
      <Button variant="secondary" size="sm" onClick={() => setTo(Date.now() + 62_000)}>
        Start again at 1:02
      </Button>
    </div>
  );
}
