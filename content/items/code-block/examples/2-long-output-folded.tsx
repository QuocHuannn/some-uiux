import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";

export const title = "Long output, folded";

const RESULT = {
  tool: "search_docs",
  status: "ok",
  durationMs: 412,
  input: { query: "refund policy", limit: 5 },
  results: [
    { title: "Refunds", url: "/docs/refunds", score: 0.92 },
    { title: "Cancellations", url: "/docs/cancellations", score: 0.81 },
    { title: "Billing cycles", url: "/docs/billing", score: 0.74 },
    { title: "Trials", url: "/docs/trials", score: 0.66 },
    { title: "Invoices", url: "/docs/invoices", score: 0.58 },
  ],
};

export default function CodeBlockFoldedExample() {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <CodeBlock filename="search_docs.json" language="json" lineNumbers collapseAfter={12} code={JSON.stringify(RESULT, null, 2)} />
    </div>
  );
}
