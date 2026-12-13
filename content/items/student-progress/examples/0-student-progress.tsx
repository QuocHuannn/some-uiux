"use client";

import { useState } from "react";
import { StudentProgress } from "@/components/ui/some-uiux/blocks/education/student-progress";
import { ASSIGNMENTS, BOOK, STUDENTS } from "../../gradebook/data";

export const title = "Student Progress";

export default function StudentProgressExample() {
  const [i, setI] = useState(4);
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <label className="flex items-center gap-2 text-[13px]">
        Student
        <select value={i} onChange={(e) => setI(Number(e.target.value))} className="h-8 rounded-[8px] border bg-background px-2 text-[13px]">
          {STUDENTS.map((s, k) => (
            <option key={s.id} value={k}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <StudentProgress student={STUDENTS[i]!} students={STUDENTS} assignments={ASSIGNMENTS} book={BOOK} />
    </div>
  );
}
