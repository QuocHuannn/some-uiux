"use client";

import { Alert } from "@/components/ui/some-uiux/alert";

export const title = "Alert";
export const flush = true;

export default function AlertExample() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-3 py-10">
      <Alert tone="info" title="Runs are limited to 20 tool calls">
        Raise the limit under Agent settings if a run stops early.
      </Alert>
      <Alert tone="success" title="Report posted to #pricing">
        The summary and 12 sources are in the thread.
      </Alert>
      <Alert tone="warning" title="Writer is waiting for you" action={{ label: "Review post", onClick: () => {} }}>
        It will not post to #pricing until you approve.
      </Alert>
      <Alert tone="danger" title="Researcher failed" action={{ label: "Retry", onClick: () => {} }} onDismiss={() => {}}>
        The search API returned 429 Too Many Requests.
      </Alert>
      <Alert>Alerts without a title read as a single line.</Alert>
    </div>
  );
}
