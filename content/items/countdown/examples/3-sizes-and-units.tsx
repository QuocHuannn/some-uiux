"use client";

import { useEffect, useState } from "react";
import { Countdown } from "@/components/ui/some-uiux/countdown/countdown";

export const title = "Sizes and units";

const LEFT = ((11 * 24 + 4) * 60 + 12) * 60_000 + 28_000;

export default function CountdownSizesExample() {
  const [to, setTo] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setTo(Date.now() + LEFT), []);
  // Until the browser's clock is read, a fixed clock shows the whole span.
  const clock = to === null ? { to: LEFT, now: 0 } : { to };
  return (
    <div className="flex flex-col items-center gap-8">
      <Countdown {...clock} size="sm" units={["hours", "minutes", "seconds"]} labels={false} separators />
      <Countdown {...clock} units={["days", "hours"]} labels={{ days: "days left", hours: "hours" }} />
      <Countdown {...clock} size="lg" units={["days", "hours", "minutes"]} />
    </div>
  );
}
