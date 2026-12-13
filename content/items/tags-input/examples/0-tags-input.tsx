"use client";

import { useState } from "react";
import { TagsInput } from "@/components/ui/some-uiux/tags-input/tags-input";

export const title = "Tags Input";

const domain = (t: string) => (/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(t) ? null : `“${t}” is not a domain`);

export default function TagsInputExample() {
  const [topics, setTopics] = useState(["pricing", "onboarding", "churn"]);

  return (
    <div className="grid gap-x-8 gap-y-6 px-[18px] pt-[17px] pb-5 sm:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-1.5">
        <span id="tags-topics" className="text-[13px] font-medium">
          Topics to watch
        </span>
        <TagsInput aria-labelledby="tags-topics" value={topics} onValueChange={setTopics} max={6} clearable placeholder="Add a topic" />
        <p className="text-xs text-muted-foreground tabular-nums">
          {topics.length} of 6 · Enter or a comma adds; paste a list to add many.
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <span id="tags-domains" className="text-[13px] font-medium">
          Allowed domains
        </span>
        <TagsInput aria-labelledby="tags-domains" defaultValue={["docs.example.com"]} validate={domain} delimiters={["Enter", ",", " "]} placeholder="example.com" />
        <p className="text-xs text-muted-foreground">Space also adds. Anything that is not a domain is refused.</p>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <span id="tags-ro" className="text-[13px] font-medium">
          Labels from the template
        </span>
        <TagsInput aria-labelledby="tags-ro" defaultValue={["finance", "weekly", "summary"]} readOnly size="sm" />
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <span id="tags-off" className="text-[13px] font-medium text-muted-foreground">
          Reviewers (locked)
        </span>
        <TagsInput aria-labelledby="tags-off" defaultValue={["lena", "omar"]} disabled />
      </div>
    </div>
  );
}
