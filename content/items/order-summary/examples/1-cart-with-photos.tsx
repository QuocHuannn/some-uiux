import { OrderSummary } from "@/components/ui/some-uiux/blocks/checkout/order-summary";
import type { OrderLine } from "@/components/ui/some-uiux/blocks/checkout/checkout-utils";

export const title = "Cart with photos, in euros";

const LINES: OrderLine[] = [
  { id: "nb", name: "Dot grid notebook", detail: "A5, linen cover", sku: "NB-A5-LIN", amount: 1450, quantity: 2, image: "/demo/workspace/notebook-flatlay.webp", href: "#notebook" },
  { id: "mug", name: "Stoneware mug", detail: "Oat", sku: "MG-OAT", amount: 1800, image: "/demo/workspace/kitchen-table.webp", href: "#mug" },
  { id: "wrap", name: "Gift wrap", detail: "Recycled paper", amount: 300 },
];

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[400px] p-3 sm:p-4">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <p className="mb-3 text-[15px] font-semibold tracking-tight">Your bag</p>
        <OrderSummary
          surface={false}
          title={null}
          lines={LINES}
          currency="eur"
          locale="de-DE"
          tax={{ label: "MwSt. 19%", rate: 0.19, inclusive: true }}
          totalLabel="Total"
          note="Free delivery in 2 to 3 working days."
        />
      </div>
    </div>
  );
}
