"use client";

import { useState } from "react";
import { LightCurtainText } from "@/components/ui/some-uiux/light-curtain-text/light-curtain-text";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Any language";

const TEXTS = [
  { value: "en", label: "English", name: "Open after dark", line: "The observatory lets you in from nine, when the sky is ready." },
  { value: "vi", label: "Tiếng Việt", name: "Mở cửa khi đêm xuống", line: "Đài thiên văn đón khách từ chín giờ, khi bầu trời đã sẵn sàng." },
  { value: "ar", label: "العربية", name: "نفتح بعد الغروب", line: "يستقبلكم المرصد من التاسعة، حين تكون السماء جاهزة." },
  { value: "ja", label: "日本語", name: "夜に開く天文台", line: "空の支度ができる九時から、お入りいただけます。" },
];

/** The same headline in another language, from the side it is read from. */
export default function AnyLanguageExample() {
  const [lang, setLang] = useState("vi");
  const text = TEXTS.find((t) => t.value === lang) ?? TEXTS[0]!;
  return (
    <div className="mx-auto flex min-h-[21rem] w-full max-w-[44rem] flex-col justify-end gap-8 rounded-2xl border bg-card p-6 pt-20 sm:p-8 sm:pt-20">
      <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
        <LightCurtainText as="h3" className="text-[clamp(2.3rem,8vw,3.9rem)] leading-[1.15] font-semibold tracking-[-0.03em]">
          {text.name}
        </LightCurtainText>
        <p className="mt-3 text-[15px] text-pretty text-muted-foreground">{text.line}</p>
      </div>
      <SegmentedControl aria-label="Language" value={lang} onValueChange={(v) => setLang(v)} options={TEXTS.map(({ value, label }) => ({ value, label }))} />
    </div>
  );
}
