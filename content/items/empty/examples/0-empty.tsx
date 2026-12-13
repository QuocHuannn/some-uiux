import { Empty } from "@/components/ui/some-uiux/empty";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Empty";
export const flush = true;

const Inbox = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 9.5 4 3.5h8l1.5 6M2.5 9.5v2.25a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V9.5M2.5 9.5H5.5a.5.5 0 0 1 .5.5 2 2 0 0 0 4 0 .5.5 0 0 1 .5-.5h3" />
  </svg>
);

export default function EmptyExample() {
  return (
    <div className="mx-auto w-full max-w-[464px] py-10">
      <Empty
        bordered
        icon={<Inbox />}
        title="No runs yet"
        description="Run a prompt chain and its steps, cost and result show up here."
        actions={
          <>
            <Button>New run</Button>
            <Button variant="ghost">Read the guide</Button>
          </>
        }
      />
    </div>
  );
}
