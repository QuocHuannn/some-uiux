"use client";

import { useRef, useState, useEffect } from "react";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { ContentTable, type BulkAction, type Post } from "@/components/ui/some-uiux/blocks/content/content-table";
import { NOW, POSTS, sleep } from "../demo";

export const title = "Content Table";

export default function ContentTableExample() {
  const [posts, setPosts] = useState<Post[]>(POSTS);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  const onBulk = async (action: BulkAction, ids: string[], { at }: { at?: number }) => {
    await sleep(900);
    if (failRef.current) {
      setFail(false);
      throw new Error("The server refused the change. Try again in a moment.");
    }
    setPosts((all) => all.map((p) => (ids.includes(p.id) ? { ...p, status: action === "publish" ? "published" : action === "archive" ? "archived" : "scheduled", scheduledAt: action === "schedule" ? at : undefined } : p)));
  };

  return (
    <>
      <ContentTable posts={posts} now={NOW} onBulk={onBulk} onOpen={() => {}} onCreate={() => {}} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
            Fail the next bulk action
          </Toggle>
          <Button variant="secondary" size="sm" onClick={() => { setPosts(POSTS); setFail(false); }}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
