"use client";

import { useRef, useState, useEffect } from "react";
import type { MediaAsset } from "@/components/ui/some-uiux/blocks/content/media-library-utils";
import { MEDIA_ASSETS, demoAlt, demoSearch, demoTags, sleep } from "./demo";

/** Shared state and async handlers of the media library demos: every call can be made to fail once. */
export function useDemoLibrary() {
  const [assets, setAssets] = useState<MediaAsset[]>(MEDIA_ASSETS);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);
  const trip = () => {
    if (!failRef.current) return false;
    setFail(false);
    failRef.current = false;
    return true;
  };
  const patch = (id: string, p: Partial<MediaAsset>) => setAssets((all) => all.map((a) => (a.id === id ? { ...a, ...p } : a)));

  return {
    assets,
    fail,
    setFail,
    reset: () => {
      setAssets(MEDIA_ASSETS);
      setFail(false);
    },
    handlers: {
      onAltChange: async (id: string, alt: string) => {
        await sleep(500);
        if (trip()) throw new Error("The server did not save the alt text.");
        patch(id, { alt });
      },
      onGenerateAlt: async (asset: MediaAsset, signal?: AbortSignal) => demoAlt(asset, signal, trip()),
      onDelete: async (id: string) => {
        await sleep(600);
        if (trip()) throw new Error("The server refused to delete this file.");
        setAssets((all) => all.filter((a) => a.id !== id));
      },
      onUpload: async (files: File[]) => {
        await sleep(800);
        if (trip()) throw new Error("The upload failed. Try again.");
        const now = Date.UTC(2026, 10, 27, 10, 0, 0);
        setAssets((all) => [
          ...files.map((f, i): MediaAsset => ({ id: `u${all.length + i}`, name: f.name, url: URL.createObjectURL(f), kind: f.type.startsWith("image/") ? "image" : f.type.startsWith("video/") ? "video" : f.type.startsWith("audio/") ? "audio" : "document", size: f.size, updatedAt: now })),
          ...all,
        ]);
      },
      onSmartSearch: async (q: string, signal: AbortSignal) => demoSearch(q, signal, trip()),
      onSuggestTags: async (asset: MediaAsset, signal?: AbortSignal) => demoTags(asset, signal, trip()),
      onTagsChange: async (id: string, tags: string[]) => {
        await sleep(300);
        if (trip()) throw new Error("The server did not save the tags.");
        patch(id, { tags });
      },
      onFocalChange: async (id: string, focal: { x: number; y: number }) => {
        await sleep(400);
        if (trip()) throw new Error("The server did not save the focal point.");
        patch(id, { focal });
      },
    },
  };
}
