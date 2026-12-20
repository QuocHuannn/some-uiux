"use client";

import { CharBudget, type CharTarget } from "@/components/ui/some-uiux/char-budget/char-budget";

export const title = "Your own targets";

/** A clinic reminder that may cost two SMS parts, plus the lock-screen preview of a push notification. */
const TARGETS: CharTarget[] = [
  { kind: "sms", label: "SMS (up to 2 parts)", maxSegments: 2 },
  { kind: "graphemes", label: "Push preview", limit: 110, soft: true },
];

export default function YourOwnTargetsExample() {
  return (
    <div className="mx-auto grid w-full max-w-[520px] justify-items-center px-4 py-10">
      <CharBudget
        label="Appointment reminder"
        targets={TARGETS}
        rows={3}
        defaultValue="Nhắc lịch: khám răng lúc 9:30 thứ Năm tại Phòng khám Hòa An. Trả lời C để xác nhận, H để hủy."
      />
    </div>
  );
}
