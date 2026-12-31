"use client";

import { useState } from "react";
import { SundialNumber } from "@/components/ui/some-uiux/sundial-number/sundial-number";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Long amounts, any language";
export const flush = true;

const LANGS = {
  de: { name: "Deutsch", locale: "de-DE", dir: "ltr", currency: "EUR", rate: 1, label: "Kontostand", days: ["Heute", "Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] },
  vi: { name: "Tiếng Việt", locale: "vi-VN", dir: "ltr", currency: "VND", rate: 27000, label: "Số dư quỹ", days: ["Hôm nay", "T2", "T3", "T4", "T5", "T6", "T7", "CN"] },
  ar: { name: "العربية", locale: "ar-EG", dir: "rtl", currency: "EGP", rate: 50, label: "الرصيد", days: ["اليوم", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"] },
} as const;
type Lang = keyof typeof LANGS;
const BALANCE = [18420, 17960, 16300, 21850, 21110, 19400, 18890, 18240];

export default function AnyFormatExample() {
  const [lang, setLang] = useState<Lang>("de");
  const [day, setDay] = useState(4);
  const l = LANGS[lang];
  return (
    <div className="grid justify-items-center gap-4 p-4 sm:p-8">
      <SegmentedControl
        aria-label="Language"
        size="sm"
        value={lang}
        onValueChange={(v) => setLang(v as Lang)}
        options={(Object.keys(LANGS) as Lang[]).map((value) => ({ value, label: LANGS[value].name }))}
      />
      <div lang={lang} dir={l.dir} className="w-full max-w-xl">
        <SundialNumber
          label={l.label}
          locale={l.locale}
          format={{ style: "currency", currency: l.currency, maximumFractionDigits: 0 }}
          points={l.days.map((label, i) => ({ label, value: (BALANCE[i] ?? 0) * l.rate, spread: i ? 160 * i * l.rate : undefined }))}
          index={day}
          onIndexChange={setDay}
          color="chart-3"
        />
      </div>
    </div>
  );
}
