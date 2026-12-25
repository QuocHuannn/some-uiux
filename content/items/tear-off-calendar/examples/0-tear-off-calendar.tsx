"use client";

import { dayNumber, TearOffCalendar } from "@/components/ui/some-uiux/tear-off-calendar/tear-off-calendar";

export const title = "Tear-off Calendar";

const LINES = [
  "Water the plants before the phone.",
  "The bus is late for everyone.",
  "Soup is better on the second day.",
  "Send the short version.",
  "A walk counts as work.",
  "Fix the squeaky door.",
  "Ask, then listen to all of the answer.",
  "Leave ten minutes early once.",
  "Good enough by noon beats perfect by night.",
  "Write it down while you still know why.",
  "Call someone who never calls first.",
];

export default function Example() {
  return (
    <div className="flex justify-center px-4 pt-6 pb-10">
      <TearOffCalendar notes={(date) => LINES[dayNumber(date) % LINES.length]} />
    </div>
  );
}
