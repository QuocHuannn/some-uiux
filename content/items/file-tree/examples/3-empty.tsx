"use client";

import { FileTree } from "@/components/ui/some-uiux/file-tree/file-tree";

export const title = "Empty";

export default function EmptyExample() {
  return (
    <div className="mx-auto w-full max-w-[320px] py-4">
      <FileTree items={[]} empty="The agent has not created any files yet." />
    </div>
  );
}
