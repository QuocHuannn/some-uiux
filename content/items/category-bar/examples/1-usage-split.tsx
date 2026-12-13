"use client";

import { CategoryBar } from "@/components/ui/some-uiux/category-bar/category-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";

export const title = "Usage split";

const gb = (n: number) => `${n} GB`;
const tokens = (n: number) => (n === 0 ? "0" : `${n}M`);

export default function UsageSplitExample() {
  return (
    <div className="w-full max-w-[520px]">
      <Card>
        <CardHeader>
          <CardTitle>Plan usage</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <section aria-labelledby="usage-storage">
            <div className="mb-3 flex items-baseline justify-between gap-3 text-[13px]">
              <h4 id="usage-storage" className="font-medium">
                Storage
              </h4>
              <span className="text-muted-foreground tabular-nums">135 of 200 GB</span>
            </div>
            <CategoryBar
              label="Storage by type, of a 200 GB plan"
              values={[61, 38, 24, 12, 65]}
              labels={["Embeddings", "Documents", "Images", "Logs", "Free"]}
              colors={["var(--chart-1, oklch(0.585 0.2 277))", "var(--chart-3, oklch(0.66 0.14 160))", "var(--chart-4, oklch(0.74 0.15 75))", "var(--chart-5, oklch(0.62 0.19 20))", "color-mix(in oklab, var(--muted-foreground) 30%, transparent)"]}
              ticks={false}
              legend
              format={gb}
            />
          </section>
          <section aria-labelledby="usage-tokens">
            <div className="mb-3 flex items-baseline justify-between gap-3 text-[13px]">
              <h4 id="usage-tokens" className="font-medium">
                Tokens this month
              </h4>
              <span className="text-muted-foreground tabular-nums">31M of 50M</span>
            </div>
            <CategoryBar
              label="Tokens used this month by model tier, of a 50 million budget"
              values={[18, 9, 4, 19]}
              labels={["Large", "Small", "Embedding", "Left"]}
              colors={["var(--chart-1, oklch(0.585 0.2 277))", "var(--chart-3, oklch(0.66 0.14 160))", "var(--chart-4, oklch(0.74 0.15 75))", "color-mix(in oklab, var(--muted-foreground) 30%, transparent)"]}
              marker={{ value: 26, label: "Expected by today" }}
              legend
              format={tokens}
            />
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
