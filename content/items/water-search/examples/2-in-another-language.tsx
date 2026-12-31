"use client";

import { WaterSearch, type WaterSearchItem } from "@/components/ui/some-uiux/water-search/water-search";

export const title = "Right to left, with the list always there";
export const flush = true;

const BOOKS: WaterSearchItem[] = [
  ["البحر والريح", "شعر"], ["مدن الملح الأبيض", "رواية"], ["دليل الطيور", "طبيعة"], ["مطبخ الجدة", "طبخ"], ["خرائط قديمة", "تاريخ"], ["ليالي الشتاء", "رواية"], ["البيت الأزرق", "رواية"], ["حكايات النهر", "أطفال"],
  ["قواعد الضوء", "تصوير"], ["الطريق إلى الجبل", "سفر"], ["حديقة صغيرة", "طبيعة"], ["نجوم الصحراء", "علوم"], ["القمر والبحر", "أطفال"], ["رسائل من البحر", "شعر"],
].map(([label = "", hint = ""]) => ({ id: label, label, hint }));

export default function LanguageExample() {
  return (
    <div dir="rtl" lang="ar" className="p-4 sm:p-6">
      <WaterSearch
        items={BOOKS}
        label="ابحث في المكتبة"
        list="always"
        defaultQuery="البحر"
        className="h-[34rem]"
        text={{
          clear: "امسح البحث",
          searching: "جارٍ البحث…",
          none: (q) => `لا نتائج لـ «${q}»`,
          noneHint: "جرّب كلمة أقصر.",
          found: (n, best) => `${n} نتائج، أولها ${best}`,
        }}
      />
    </div>
  );
}
