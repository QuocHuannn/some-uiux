"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/hooks/use-debounced-callback.ts @95bb8b1.
import { useStableCallback } from "./data-grid-dom";
import { useTimeout } from "./data-grid-dom";
import * as React from "react";

export function useDebouncedCallback<T extends (...args: never[]) => unknown>(
  callback: T,
  delay: number,
) {
  const onCallback = useStableCallback(callback);
  const timeout = useTimeout();

  return React.useMemo(() => {
    function debounced(...args: Parameters<T>) {
      timeout.start(delay, () => onCallback(...args));
    }

    return Object.assign(debounced, { cancel: timeout.clear });
  }, [delay, onCallback, timeout]);
}
