"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { LocalePicker, localeInfo } from "@/components/ui/some-uiux/locale-picker/locale-picker";
import { dateText } from "@/lib/some-uiux/utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Locale Picker";

// A fixed day and amount, so the preview never depends on the clock.
const DAY = new Date(Date.UTC(2027, 2, 14, 15, 30));
const AMOUNT = 1284.5;

export default function LocalePickerExample() {
  const [names, setNames] = useState<"en" | "es" | "ja">("en");
  const [sort, setSort] = useState<"native" | "given">("native");
  const [tag, setTag] = useState("vi-VN");
  const info = localeInfo(tag, names);
  const sample = useMemo(() => {
    if (!info) return null;
    const currency = info.region === "VN" ? "VND" : info.region === "JP" ? "JPY" : info.region === "GB" ? "GBP" : info.region === "US" ? "USD" : "EUR";
    return {
      date: dateText(new Intl.DateTimeFormat(info.tag, { dateStyle: "full", timeZone: "UTC" }), DAY),
      time: new Intl.DateTimeFormat(info.tag, { timeStyle: "short", timeZone: "UTC" }).format(DAY),
      money: new Intl.NumberFormat(info.tag, { style: "currency", currency }).format(AMOUNT),
      due: new Intl.RelativeTimeFormat(info.tag, { numeric: "auto" }).format(3, "day"),
      count: new Intl.NumberFormat(info.tag).format(1048576),
    };
  }, [info]);
  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-4 p-4 sm:p-5">
        <FormField label="Interface language" hint={<>Saved as <code className="font-mono text-foreground">{tag || "nothing yet"}</code>. Try “deutsch”, “arabic”, “pt_br” or “中文”.</>}>
          <LocalePicker value={tag} onValueChange={setTag} displayLocale={names} sort={sort} />
        </FormField>
        {info && sample && (
          <section aria-label="Formatting preview" lang={info.tag} dir={info.dir} className="grid gap-1.5 rounded-xl border border-border bg-muted/40 p-3.5 text-[13.5px]">
            <p className="font-medium">{sample.date}</p>
            <p className="text-muted-foreground">
              {sample.time} · <span className="tabular-nums">{sample.money}</span>
            </p>
            <p className="text-muted-foreground">
              {sample.due} · <span className="tabular-nums">{sample.count}</span>
            </p>
          </section>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Names in">
            <SegmentedControl aria-label="Names in" size="sm" value={names} onValueChange={(v) => setNames(v as typeof names)} options={[{ value: "en", label: "English" }, { value: "es", label: "Español" }, { value: "ja", label: "日本語" }]} />
          </PanelRow>
          <PanelRow label="Order">
            <SegmentedControl aria-label="Order" size="sm" value={sort} onValueChange={(v) => setSort(v as typeof sort)} options={[{ value: "native", label: "By own name" }, { value: "given", label: "As given" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
