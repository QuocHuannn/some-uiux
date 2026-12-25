"use client";
/** @registry name="message-edit" type="ui" title="Message Edit" description="Your own chat message with Copy and Edit; Edit turns the bubble into an editor in place, warns when sending starts a new branch, sends on Enter and cancels on Escape." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/edit-message.tsx @37792a4. */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { SURFACE } from "@/components/ui/some-uiux/field-class";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const CopyIcon = () => (
  <svg {...svg}>
    <path d="M5.5 5.5V3.75c0-.69.56-1.25 1.25-1.25h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25H10.5M3.75 5.5h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25h-5.5c-.69 0-1.25-.56-1.25-1.25v-5.5c0-.69.56-1.25 1.25-1.25z" />
  </svg>
);
const CheckIcon = () => (
  <svg {...svg}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const PencilIcon = () => (
  <svg {...svg}>
    <path d="M10.5 3.5l2 2M3 13l.6-2.6L10.9 3.1a1.4 1.4 0 0 1 2 2L5.6 12.4z" />
  </svg>
);
const BranchIcon = () => (
  <svg {...svg} className="mt-[3px] size-3.5 flex-none">
    <circle cx="4.5" cy="3.5" r="1.5" />
    <circle cx="4.5" cy="12.5" r="1.5" />
    <circle cx="11.5" cy="5.5" r="1.5" />
    <path d="M4.5 5v6M11.5 7c0 2.5-2 3-5.5 4" />
  </svg>
);

export interface MessageEditProps {
  /** The message as it was sent. */
  value: string;
  /** Send the edited text. Return a promise to show Sending until it settles; a rejection keeps the editor open with an error. */
  onSave: (text: string) => void | Promise<unknown>;
  /** Controlled editing state; or leave it to the component. */
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  /** Replies after this message. When above 0 the editor says they stay on the current branch. */
  discards?: number;
  /** Rich content for the bubble (attachments, mentions). Default: `value` as text. */
  children?: ReactNode;
  /** Shown before Copy and Edit, e.g. a BranchSwitcher. */
  extra?: ReactNode;
  /** Lines before the editor scrolls. Default 8. */
  maxRows?: number;
  /** Show Copy. Default true. */
  copy?: boolean;
  className?: string;
}

/**
 * Your own message, with Copy and Edit under it (shown on hover or focus, always on touch). Edit turns the bubble
 * into an editor in place: Enter sends, Shift+Enter adds a line, Escape cancels and focus returns to Edit.
 */
export function MessageEdit({ value, onSave, editing: editingProp, defaultEditing = false, onEditingChange, discards = 0, children, extra, maxRows = 8, copy = true, className }: MessageEditProps) {
  const [own, setOwn] = useState(defaultEditing);
  const editing = editingProp ?? own;
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const branchId = useId();
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const setEditing = (v: boolean) => {
    if (editingProp === undefined) setOwn(v);
    onEditingChange?.(v);
  };

  // Text that comes after mount fills an editor nobody has typed in.
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (draft === seen) setDraft(value);
  }

  // Opening: start from the sent text. Only when the mode flips: a new `value` while editing must not wipe the draft.
  const [wasEditing, setWasEditing] = useState(editing);
  if (editing !== wasEditing) {
    setWasEditing(editing);
    if (editing) {
      setDraft(value);
      setError(false);
    }
  }

  // Opening: the caret goes to the end. Closing by Cancel or Send: focus goes back to Edit.
  useEffect(() => {
    if (editing) {
      const el = field.current;
      if (el) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(el.value.length, el.value.length);
      }
    } else if (refocus.current) {
      refocus.current = false;
      editButton.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  const trimmed = draft.trim();
  const changed = trimmed.length > 0 && trimmed !== value.trim();

  const cancel = () => {
    if (saving) return;
    refocus.current = true;
    setEditing(false);
  };

  const save = async () => {
    if (!changed || saving) return;
    const r = onSave(trimmed);
    if (r && typeof (r as Promise<unknown>).then === "function") {
      setSaving(true);
      setError(false);
      try {
        await r;
      } catch {
        setSaving(false);
        setError(true);
        return;
      }
      setSaving(false);
    }
    refocus.current = true;
    setEditing(false);
    say("Sent");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    } else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      save();
    }
  };

  /** Clear, then set on the next frame: the always-mounted live region reads every message, even the same one twice. */
  const say = (msg: string) => {
    setStatus("");
    requestAnimationFrame(() => setStatus(msg));
  };

  const doCopy = async () => {
    try {
      await writeClipboard(value);
    } catch {
      return;
    }
    setCopied(true);
    say("Copied");
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1600);
  };

  const live = (
    <span className="sr-only" aria-live="polite">
      {status}
    </span>
  );

  if (editing) {
    return (
      <>
        {live}
        <div data-slot="message-edit" role="group" aria-label="Edit message" className={cn("w-full animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]", className)}>
          <div className={cn("rounded-[14px] px-3.5 pt-3 pb-2.5", SURFACE, "focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]")}>
            <Textarea
              ref={field}
              autosize
              minRows={1}
              maxRows={maxRows}
              value={draft}
              readOnly={saving}
              aria-label="Your message"
              aria-describedby={discards > 0 ? branchId : undefined}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              className="rounded-none bg-transparent px-0 py-0 text-[14.5px] leading-6 shadow-none focus-visible:shadow-none dark:bg-transparent"
            />
            {discards > 0 && (
              <p id={branchId} className="mt-2 flex gap-1.5 text-[12.5px] leading-5 text-amber-700 dark:text-amber-400">
                <BranchIcon />
                {`Sending starts a new branch. ${discards === 1 ? "The reply below stays" : `The ${discards} replies below stay`} on the current one.`}
              </p>
            )}
            {error && (
              <p role="alert" className="mt-2 text-[12.5px] text-red-600 dark:text-red-400">
                Couldn&apos;t send the edit. Try again.
              </p>
            )}
            <div className="mt-2.5 flex items-center justify-end gap-2">
              <span className="mr-auto hidden items-center gap-1 text-[12px] text-muted-foreground sm:inline-flex" aria-hidden="true">
                <Kbd size="sm">Enter</Kbd> to send, <Kbd size="sm">Esc</Kbd> to cancel
              </span>
              <Button size="sm" variant="ghost" onClick={cancel} disabled={saving}>
                Cancel
              </Button>
              <Button size="sm" onClick={save} disabled={!changed} loading={saving}>
                {saving ? "Sending" : "Send"}
              </Button>
            </div>
          </div>
        </div>
      </>
    );
  }

  const fade = "opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/edit:opacity-100 group-focus-within/edit:opacity-100 pointer-coarse:opacity-100";
  const tools = (
    <>
      {copy && (
        <Tooltip content={copied ? "Copied" : "Copy"}>
          <Button size="sm" variant="ghost" aria-label={copied ? "Copied" : "Copy message"} onClick={doCopy} icon={copied ? <CheckIcon /> : <CopyIcon />} className="text-muted-foreground hover:text-foreground" />
        </Tooltip>
      )}
      <Tooltip content="Edit">
        <Button ref={editButton} size="sm" variant="ghost" aria-label="Edit message" onClick={() => setEditing(true)} icon={<PencilIcon />} className="text-muted-foreground hover:text-foreground" />
      </Tooltip>
    </>
  );

  // Without `extra`, Copy and Edit sit beside the bubble, so hiding them leaves no empty band under it. With `extra`
  // (a branch switcher, always shown) they join it in a row under the bubble.
  return (
    <>
      {live}
      <div data-slot="message-edit" className={cn("group/edit flex w-full flex-col items-end gap-1", className)}>
        <div className="flex w-full items-end justify-end gap-1">
          {!extra && <div className={cn("flex flex-none items-center gap-0.5 pb-2", fade)}>{tools}</div>}
          <div className="max-w-[85%] min-w-0 rounded-2xl bg-muted px-4 py-2.5 text-[14.5px] leading-6 break-words whitespace-pre-wrap text-foreground">{children ?? value}</div>
        </div>
        {extra && (
          <div className="-mr-1.5 flex items-center gap-0.5">
            {extra}
            <div className={cn("flex items-center gap-0.5", fade)}>{tools}</div>
          </div>
        )}
      </div>
    </>
  );
}

export default MessageEdit;
