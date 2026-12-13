"use client";

import { useState } from "react";
import { Countdown } from "@/components/ui/some-uiux/countdown/countdown";

export const title = "Sizes and units";

const LEFT = ((11 * 24 + 4) * 60 + 12) * 60_000 + 28_000;

export default function CountdownSizesExample() {
  const [to] = useState(() => Date.now() + LEFT);
  return (
    <div className="flex flex-col items-center gap-8">
      <Countdown to={to} size="sm" units={["hours", "minutes", "seconds"]} labels={false} separators />
      <Countdown to={to} units={["days", "hours"]} labels={{ days: "days left", hours: "hours" }} />
      <Countdown to={to} size="lg" units={["days", "hours", "minutes"]} />
    </div>
  );
}
