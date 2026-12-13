"use client";

import { useState } from "react";
import { BotRoster } from "@/components/ui/some-uiux/bot-roster/bot-roster";
import { BOTS } from "./0-bot-roster";

export const title = "As a strip";

export default function BotRosterStripExample() {
  const [autonomy, setAutonomy] = useState(true);
  return (
    <div className="mx-auto w-full max-w-[358px]">
      <BotRoster variant="strip" bots={BOTS} autonomy={autonomy} onAutonomyChange={setAutonomy} />
    </div>
  );
}
