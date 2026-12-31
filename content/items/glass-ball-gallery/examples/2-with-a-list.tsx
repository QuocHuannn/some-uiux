"use client";

import { useState } from "react";
import { GlassBallGallery, type GlassBallImage } from "@/components/ui/some-uiux/glass-ball-gallery/glass-ball-gallery";

export const title = "Five drawings and a list, right to left";
export const flush = true;

const DRAWINGS: GlassBallImage[] = [
  { id: "bus", src: "/demo/paintings/bus.webp", alt: "رسم حافلة حمراء تحت الشمس", caption: "الحافلة" },
  { id: "cat", src: "/demo/paintings/cat.webp", alt: "رسم قطة سوداء على جدار", caption: "القطة" },
  { id: "rain", src: "/demo/paintings/rain.webp", alt: "رسم بنت بمظلة زرقاء تحت المطر", caption: "مطر" },
  { id: "dog", src: "/demo/paintings/dog.webp", alt: "رسم كلب بني طويل", caption: "الكلب" },
  { id: "tree", src: "/demo/paintings/tree.webp", alt: "رسم شجرة تفاح وعصفور", caption: "الشجرة" },
];

export default function WithAListExample() {
  const [index, setIndex] = useState(1);
  return (
    <div dir="rtl" lang="ar" className="grid items-center gap-4 p-4 sm:grid-cols-[1fr_11rem] sm:p-6">
      <GlassBallGallery
        label="رسوم الأطفال"
        images={DRAWINGS}
        index={index}
        onIndexChange={setIndex}
        className="h-[28rem]"
        text={{ previous: "اللوحة السابقة", next: "اللوحة التالية", toGrid: "عرض كشبكة", toBall: "عرض في الكرة", place: (i, n) => `${i} من ${n}`, hint: "الأسهم تدير الكرة، وزر الإدخال يفتح اللوحة.", empty: "لا لوحات بعد", missing: "تعذّر تحميل هذه اللوحة" }}
      />
      <ol className="m-0 grid list-none gap-1 p-0">
        {DRAWINGS.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              aria-current={i === index || undefined}
              onClick={() => setIndex(i)}
              className="min-h-10 w-full cursor-pointer rounded-lg px-3 text-start text-[14px] text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring aria-current:bg-muted aria-current:font-medium aria-current:text-foreground pointer-coarse:min-h-11"
            >
              {p.caption}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
