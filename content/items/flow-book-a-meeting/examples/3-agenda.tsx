"use client";

import { BookAMeetingDemo } from "../demo";

export const title = "Agenda";
export const flush = true;

export default function Example() {
  return <BookAMeetingDemo start={3} />;
}
