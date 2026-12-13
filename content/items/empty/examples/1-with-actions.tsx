import { Empty } from "@/components/ui/some-uiux/empty";

export const title = "With actions";
export const flush = true;

const Inbox = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 9.5 4 3.5h8l1.5 6M2.5 9.5v2.25a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V9.5M2.5 9.5H5.5a.5.5 0 0 1 .5.5 2 2 0 0 0 4 0 .5.5 0 0 1 .5-.5h3" />
  </svg>
);

export default function EmptyActionsExample() {
  return (
    <div className="mx-auto w-full max-w-[368px] px-4 py-10">
      <Empty size="sm" className="border bg-card" icon={<Inbox />} title="No tools connected" description="Add an MCP server to give the agent tools." />
    </div>
  );
}
