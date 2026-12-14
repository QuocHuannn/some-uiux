"use client";

import { useCallback, useEffect, useState } from "react";
import { adminGet } from "@/lib/auth/client";

interface Loaded<T> {
  key: string;
  path: string;
  data: T | null;
  error: string | null;
}

/**
 * GET an admin API path. `data` is null while a new path loads; a reload keeps showing the previous answer until the
 * new one arrives. `reload()` fetches it again.
 * State is only set from the response, keyed by path and reload count, so a late answer for an old filter is ignored.
 * A null path fetches nothing (a closed drawer).
 */
export function useAdminData<T>(path: string | null): { data: T | null; error: string | null; reload: () => void } {
  const [version, setVersion] = useState(0);
  const key = `${version}:${path}`;
  const [loaded, setLoaded] = useState<Loaded<T>>({ key: "", path: "", data: null, error: null });

  useEffect(() => {
    if (path === null) return;
    let live = true;
    adminGet<T>(path).then(
      (data) => live && setLoaded({ key, path, data, error: null }),
      (e: Error) => live && setLoaded({ key, path, data: null, error: e.message }),
    );
    return () => {
      live = false;
    };
  }, [key, path]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = loaded.key === key;
  return { data: current || loaded.path === path ? loaded.data : null, error: current ? loaded.error : null, reload };
}
