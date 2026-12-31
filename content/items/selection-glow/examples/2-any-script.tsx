"use client";

import { SelectionGlow } from "@/components/ui/some-uiux/selection-glow/selection-glow";

export const title = "Any script, any direction";

export default function AnyScriptExample() {
  return (
    <SelectionGlow effect="frost" className="mx-auto grid w-full max-w-[44rem] gap-8 py-4 text-[17px] leading-[1.8] sm:grid-cols-2">
      <p lang="ar" dir="rtl" className="text-pretty">
        نزل الثلج في الليل بلا صوت، وفي الصباح كانت الطريق بيضاء كصفحة لم يكتب عليها أحد. مشينا <strong>ببطء</strong> حتى لا نفسدها.
      </p>
      <p lang="ja" className="text-pretty">
        夜のあいだに雪が降り、朝の道はまだ誰も書いていない<strong>紙のように</strong>白かった。足あとを残すのが惜しくて、ゆっくり歩いた。
      </p>
    </SelectionGlow>
  );
}
