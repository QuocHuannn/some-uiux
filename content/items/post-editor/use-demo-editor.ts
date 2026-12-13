"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { useAutosave } from "@/components/ui/some-uiux/blocks/content/post-editor";
import type { PostDraft, PostStatus } from "@/components/ui/some-uiux/blocks/content/post-editor";
import { demoAssist, sleep } from "./demo";

/** State and async handlers of the Post editor demos. Each failure toggle fails the next call once. */
export function useDemoEditor(initial: PostDraft) {
  const [draft, setDraft] = useState(initial);
  const [status, setStatus] = useState<PostStatus>("draft");
  const [failAssist, setFailAssist] = useState(false);
  const [failPublish, setFailPublish] = useState(false);
  const [offline, setOffline] = useState(false);
  const failAssistRef = useRef(false);
  useEffect(() => {
    failAssistRef.current = failAssist;
  }, [failAssist]);
  const failPublishRef = useRef(false);
  useEffect(() => {
    failPublishRef.current = failPublish;
  }, [failPublish]);
  const offlineRef = useRef(false);
  useEffect(() => {
    offlineRef.current = offline;
  }, [offline]);

  const autosave = useAutosave(draft, async () => {
    await sleep(500);
    if (offlineRef.current) throw new Error("offline");
  });

  const assist = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs -- the callback reads the ref when the assistant answers, not during render
      demoAssist(() => {
        if (!failAssistRef.current) return false;
        setFailAssist(false);
        return true;
      }),
    [],
  );

  return {
    draft,
    setDraft,
    status,
    autosave,
    assist,
    toggles: { failAssist, setFailAssist, failPublish, setFailPublish, offline, setOffline },
    onPublish: async () => {
      await sleep(1000);
      if (failPublishRef.current) {
        setFailPublish(false);
        throw new Error("The site refused the publish. Try again in a moment.");
      }
      setStatus("published");
    },
    reset: (next: PostDraft) => {
      setDraft(next);
      setStatus("draft");
      setFailAssist(false);
      setFailPublish(false);
      setOffline(false);
    },
  };
}
