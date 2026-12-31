"use client";

import { ReceiptPrinter } from "@/components/ui/some-uiux/receipt-printer/receipt-printer";

export const title = "The table pays";
export const flush = true;

export default function TheTablePaysExample() {
  return (
    <div className="mx-auto w-full max-w-[340px] px-5 py-8 sm:py-10">
      <ReceiptPrinter
        merchant="Gasthaus am Wehr"
        lines={[
          { id: "soup", name: "Kürbissuppe", quantity: 2, amount: 680 },
          { id: "trout", name: "Forelle, gebraten", detail: "mit Kartoffeln", amount: 1950 },
          { id: "noodles", name: "Käsespätzle", amount: 1390 },
          { id: "must", name: "Apfelmost", detail: "0,5 l", quantity: 3, amount: 420 },
        ]}
        adjustments={[
          { id: "guest", label: "Gutschein", amount: -500 },
          { id: "tip", label: "Trinkgeld", amount: 600 },
        ]}
        details={[
          { label: "Tisch", value: "12" },
          { label: "Datum", value: "21.03., 20:15" },
        ]}
        currency="EUR"
        locale="de-DE"
        note="Danke und bis bald"
        defaultStatus="paid"
        keep={["print", "download"]}
        labels={{ paid: (t) => `${t} bezahlt`, subtotal: "Zwischensumme", total: "Summe", receipt: "Beleg", tear: "Beleg abreißen", print: "Drucken", download: "Sichern", printed: "Wird gedruckt", downloaded: "Gesichert", keepFailed: "Das hat nicht geklappt." }}
      />
    </div>
  );
}
