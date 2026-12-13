"use client";

import { useState } from "react";
import { ModelPricingTable, type PricePack, type PricedModel } from "@/components/ui/some-uiux/model-pricing-table/model-pricing-table";

export const title = "Model pricing table";

const MODELS: PricedModel[] = [
  { id: "atlas-long", name: "Atlas 3 Long", provider: "Provider A", mark: "AL", context: 1_000_000, tags: ["Reasoning", "Tools"], input: 5, cached: 0.5, output: 20 },
  { id: "atlas", name: "Atlas 3", provider: "Provider A", mark: "A3", context: 200_000, tags: ["Vision", "Tools"], input: 3, cached: 0.3, output: 15 },
  { id: "atlas-mini", name: "Atlas 3 Mini", provider: "Provider A", mark: "AM", context: 128_000, tags: ["Tools"], input: 0.4, cached: 0.04, output: 1.6 },
  { id: "kestrel-pro", name: "Kestrel Pro", provider: "Provider B", mark: "KP", context: 400_000, tags: ["Reasoning", "Vision"], input: 2.5, cached: 0.25, output: 12 },
  { id: "kestrel-flash", name: "Kestrel Flash", provider: "Provider B", mark: "KF", context: 1_000_000, tags: ["Vision"], input: 0.15, cached: 0.04, output: 0.6 },
  { id: "juniper", name: "Juniper 70B", provider: "Open weights", mark: "J7", context: 128_000, tags: ["Tools"], input: 0.6, output: 0.8 },
  { id: "juniper-embed", name: "Juniper Embed", provider: "Open weights", mark: "JE", context: 8_000, tags: ["Embeddings"], input: 0.02 },
];

const PACKS: PricePack[] = [
  { id: "p50", price: 50 },
  { id: "p200", price: 200, bonus: 5, popular: true },
  { id: "p1000", price: 1000, bonus: 12 },
  { id: "p5000", price: 5000, bonus: 20 },
];

export default function ModelPricingTableExample() {
  const [bought, setBought] = useState<string | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-1 py-8 sm:px-0">
      <ModelPricingTable
        models={MODELS}
        packs={PACKS}
        batchDiscount={0.5}
        defaultEstimate={{ modelId: "atlas", input: 40, output: 8, cachedShare: 0.3 }}
        onBuyPack={(p) => setBought(`The $${p.price.toLocaleString("en-US")} pack goes to checkout here.`)}
      />
      <p role="status" className="min-h-[1lh] text-center text-[12.5px] text-muted-foreground">
        {bought ?? ""}
      </p>
    </div>
  );
}
