"use client";

import { useState } from "react";
import { ClassRoster, type RosterStudent } from "@/components/ui/some-uiux/blocks/education/class-roster";
import { studentAverage, type Attendance } from "@/components/ui/some-uiux/blocks/education/class-core";
import { ASSIGNMENTS, BOOK, STUDENTS } from "../../gradebook/data";

export const title = "Class Roster";

const NOW = Date.UTC(2026, 10, 27, 10, 0, 0);
const MIN = 60_000;
const AGO = [4 * MIN, 22 * MIN, 180 * MIN, 12 * MIN, 26 * 60 * MIN, 3 * MIN, 120 * MIN, 55 * MIN, 8 * MIN, 30 * 60 * MIN, 18 * MIN, 60 * MIN, 48 * 60 * MIN, 9 * MIN];
const ROWS: RosterStudent[] = STUDENTS.map((s, i) => ({ ...s, average: studentAverage(BOOK, s.id, ASSIGNMENTS), lastActiveMs: NOW - AGO[i]! }));
const TODAY: Record<string, Attendance | undefined> = {
  ada: "present",
  ben: "present",
  chloe: "late",
  dev: "present",
  elena: "absent",
  farid: "present",
  grace: "present",
  hiro: "excused",
  isla: "present",
  jon: "absent",
  kira: "present",
  leo: "late",
  noah: "present",
};

export default function ClassRosterExample() {
  const [today, setToday] = useState(TODAY);
  return (
    <ClassRoster
      students={ROWS}
      attendance={today}
      now={NOW}
      onAttendanceChange={(id, next) => setToday((t) => ({ ...t, [id]: next }))}
      onMarkAllPresent={() => setToday((t) => Object.fromEntries(ROWS.map((s) => [s.id, t[s.id] ?? "present"])))}
    />
  );
}
