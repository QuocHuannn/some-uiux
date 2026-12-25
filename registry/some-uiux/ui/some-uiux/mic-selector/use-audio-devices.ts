"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/mic-selector.tsx @1909af6.
   The audio devices of this browser, read without asking for anything; names appear once the page has microphone access,
   which you ask for on purpose (requestAccess, from a click). Never throws. */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface AudioDevice {
  /** `MediaDeviceInfo.deviceId` (or a stand-in when the browser hides it before access). */
  id: string;
  label: string;
  groupId?: string;
}

export interface AudioDevices {
  devices: AudioDevice[];
  /** The first read has not finished. */
  loading: boolean;
  /** The browser lists devices here (a secure page with mediaDevices). */
  supported: boolean;
  /** The browser gave real names (it only does with microphone access). */
  labelled: boolean;
  /** A sentence for the user when access was refused or listing failed. */
  error: string | null;
  /** Ask for microphone access once (the stream is closed at once), then list again with names. Resolves true on success. */
  requestAccess: () => Promise<boolean>;
  refresh: () => Promise<void>;
}

/** "MacBook Pro Microphone (05ac:8103)" → "MacBook Pro Microphone": the USB ids mean nothing to people. */
export function cleanDeviceLabel(label: string): string {
  return label.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)/gi, "").trim();
}

const NOUN: Record<MediaDeviceKind, string> = { audioinput: "Microphone", audiooutput: "Speaker", videoinput: "Camera" };

const canList = () => typeof navigator.mediaDevices?.enumerateDevices === "function";
const never = () => () => {};

async function readDevices(kind: MediaDeviceKind): Promise<{ devices: AudioDevice[]; labelled: boolean }> {
  const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === kind);
  return {
    devices: all.map((d, i) => ({ id: d.deviceId || `${kind}-${i}`, label: cleanDeviceLabel(d.label) || `${NOUN[kind]} ${i + 1}`, groupId: d.groupId || undefined })),
    labelled: all.some((d) => d.label),
  };
}

/** Lists `kind` devices (default microphones) and follows plugging and unplugging. */
export function useAudioDevices(kind: Extract<MediaDeviceKind, "audioinput" | "audiooutput"> = "audioinput"): AudioDevices {
  const [devices, setDevices] = useState<AudioDevice[]>([]);
  const [loading, setLoading] = useState(true);
  // Assumed on the server and for the first paint there.
  const supported = useSyncExternalStore(never, canList, () => true);
  const [labelled, setLabelled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  const refresh = useCallback((): Promise<void> => {
    if (!canList()) return Promise.resolve();
    return readDevices(kind).then(
      (read) => {
        if (!alive.current) return;
        setDevices(read.devices);
        setLabelled(read.labelled);
        setLoading(false);
      },
      () => {
        if (!alive.current) return;
        setError("The device list could not be read.");
        setLoading(false);
      },
    );
  }, [kind]);

  const requestAccess = useCallback(async () => {
    const md = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
    if (!md || typeof md.getUserMedia !== "function") {
      setError("No microphone is available here.");
      return false;
    }
    try {
      const s = await md.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      setError(null);
      await refresh();
      return true;
    } catch (err) {
      const name = typeof err === "object" && err !== null && "name" in err && typeof err.name === "string" ? err.name : "";
      if (alive.current) setError(name === "NotAllowedError" || name === "SecurityError" ? "Microphone access is blocked. Allow it in the browser's site settings." : "No microphone could be opened.");
      return false;
    }
  }, [refresh]);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const md = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
    const onChange = () => void refresh();
    md?.addEventListener?.("devicechange", onChange);
    return () => {
      alive.current = false;
      md?.removeEventListener?.("devicechange", onChange);
    };
  }, [refresh]);

  return { devices, loading: supported && loading, supported, labelled, error, requestAccess, refresh };
}
