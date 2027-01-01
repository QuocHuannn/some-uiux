"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { StrikeCheckbox } from "@/components/ui/some-uiux/strike-checkbox/strike-checkbox";

export const title = "Any label";
export const flush = true;

/** The line goes where the words are: as they change, in another script, in a smaller size. */
export default function AnyLabel() {
  const [text, setText] = useState("Water the tomatoes before the sun is on them");
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-x-10 gap-y-8 px-5 py-8 sm:grid-cols-2">
      <div className="grid content-start gap-3">
        <Field label="Change the words" id="any-label-words">
          <Input id="any-label-words" value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <StrikeCheckbox label={text || "Nothing yet"} defaultChecked />
      </div>
      <div className="grid content-start gap-3" lang="vi">
        <StrikeCheckbox label="Gửi thiệp cưới cho chú Thưởng ở Quảng Ngãi, nhớ đề đúng số nhà" defaultChecked />
        <StrikeCheckbox label="Đặt bánh trước thứ Sáu" description="Ít ngọt, không kem bơ" />
      </div>
      <div className="grid content-start gap-3" dir="rtl" lang="ar">
        <StrikeCheckbox label="اتصل بالمدرسة واسأل عن موعد الرحلة إلى المتحف يوم الخميس القادم" defaultChecked ink="var(--chart-5)" />
        <StrikeCheckbox label="اشترِ خبزًا وحليبًا" ink="var(--chart-5)" />
      </div>
      <div className="grid content-start gap-2.5">
        <StrikeCheckbox size="sm" label="Small, for a side panel" defaultChecked ink="color-mix(in oklab, var(--chart-3) 82%, var(--foreground))" />
        <StrikeCheckbox size="sm" label="Done by someone else" description="Only Mai can untick this." defaultChecked disabled />
        <StrikeCheckbox size="sm" label="Waiting for the delivery" disabled />
      </div>
    </div>
  );
}
