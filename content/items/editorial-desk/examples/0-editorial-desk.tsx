"use client";

import { useRef, useState, useEffect } from "react";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { EditorialDesk, type DeskPost, type FixItem } from "@/components/ui/some-uiux/blocks/content/editorial-desk";
import { NOW, POSTS, PREVIOUS, sleep } from "../demo";

export const title = "Editorial Desk";

export default function EditorialDeskExample() {
  const [posts, setPosts] = useState<DeskPost[]>(POSTS);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  const onFix = async (item: FixItem) => {
    await sleep(900);
    if (failRef.current) {
      setFail(false);
      throw new Error("The model did not answer. Try again in a moment.");
    }
    setPosts((all) =>
      all.map((p) => {
        if (p.id !== item.postId) return p;
        if (item.kind === "alt") return { ...p, imagesMissingAlt: 0, ai: { ...p.ai, altText: undefined } };
        if (item.kind === "seo") return { ...p, title: item.proposal ?? p.title, seo: Math.max(p.seo ?? 0, 72), ai: { ...p.ai, title: undefined } };
        return { ...p, status: "review", updatedAt: NOW, ai: { ...p.ai, stoppedAt: undefined } };
      }),
    );
  };

  return (
    <>
      <EditorialDesk
        posts={posts}
        now={NOW}
        previous={PREVIOUS}
        onFix={onFix}
        onChange={async (id, patch) => {
          await sleep(300);
          setPosts((all) => all.map((p) => (p.id === id ? { ...p, ...(patch.status ? { status: patch.status } : {}), scheduledAt: patch.scheduledAt === null ? undefined : (patch.scheduledAt ?? p.scheduledAt) } : p)));
        }}
        onBulk={async (action, ids, { at }) => {
          await sleep(700);
          setPosts((all) => all.map((p) => (ids.includes(p.id) ? { ...p, status: action === "publish" ? "published" : action === "archive" ? "archived" : "scheduled", scheduledAt: action === "schedule" ? at : undefined } : p)));
        }}
        onOpen={() => {}}
        onCreate={() => {}}
      />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
            Fail the next fix
          </Toggle>
          <Button variant="secondary" size="sm" onClick={() => { setPosts(POSTS); setFail(false); }}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
