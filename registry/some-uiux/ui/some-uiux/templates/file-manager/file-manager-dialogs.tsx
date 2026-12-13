"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/file-manager/_components/file-actions.tsx @5758ace.
 *
 * The dialogs of the File Manager template: name (rename, new folder), share, move, upload and confirm.
 */
import { useId, useMemo, useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { FileDrop, FileItem, type FileStatus } from "@/components/ui/some-uiux/file-drop";
import { FileTree, type FileTreeNode } from "@/components/ui/some-uiux/file-tree/file-tree";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EMAIL_DOMAIN, ICON, ME, PEOPLE, glyph, type FmItem } from "./file-manager-data";
import { indexItems, isGone, isInside, nameError, plural, splitName } from "./file-manager-utils";

/* ── Name: rename and new folder ── */

export function NameDialog({
  open,
  title,
  description,
  initial,
  siblings,
  selfId,
  submitLabel,
  onSubmit,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  description?: string;
  initial: string;
  /** What else is in the folder, for the duplicate check. */
  siblings: FmItem[];
  selfId?: string;
  submitLabel: string;
  onSubmit: (name: string) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  const formId = useId();
  const fieldId = useId();
  const error = nameError(value, siblings, selfId);
  const unchanged = selfId !== undefined && value.trim() === initial;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (error) return;
    if (unchanged) return onOpenChange(false);
    onSubmit(value.trim());
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size="sm"
      sheet
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="pb-1">
        <Field id={fieldId} label="Name" error={touched && error ? error : undefined}>
          <Input
            id={fieldId}
            data-autofocus
            value={value}
            invalid={touched && !!error}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              setValue(e.target.value);
              setTouched(true);
            }}
            // Select the name without its extension, the part people usually change.
            onFocus={(e) => {
              const { base } = splitName(e.currentTarget.value);
              e.currentTarget.setSelectionRange(0, selfId ? base.length : e.currentTarget.value.length);
            }}
          />
        </Field>
      </form>
    </Dialog>
  );
}

/* ── Share ── */

const emailOf = (name: string) => `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@${EMAIL_DOMAIN}`;
const nameOfEmail = (email: string) => PEOPLE.find((p) => emailOf(p) === email.toLowerCase()) ?? email.toLowerCase();

export function ShareDialog({
  open,
  item,
  onOpenChange,
  onChange,
  onCopied,
}: {
  open: boolean;
  item: FmItem | undefined;
  onOpenChange: (open: boolean) => void;
  onChange: (patch: Pick<FmItem, "shared" | "access">) => void;
  onCopied: () => void;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fieldId = useId();
  const suggested = item ? PEOPLE.filter((p) => p !== item.owner && !item.shared.includes(p)) : [];
  const linkId = useId();
  const accessId = useId();
  const mine = item?.owner === ME;
  const link = item ? `https://drive.${EMAIL_DOMAIN}/${item.type === "folder" ? "folders" : "files"}/${item.id}` : "";

  const invite = (e: FormEvent) => {
    e.preventDefault();
    if (!item) return;
    const v = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return setError("Enter an email address, like name@halden.example.");
    const who = nameOfEmail(v);
    if (who === item.owner || item.shared.includes(who)) return setError(`${who === ME ? "You" : who} already ${who === ME ? "have" : "has"} access.`);
    onChange({ shared: [...item.shared, who], access: item.access });
    setEmail("");
    setError(null);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Clipboard API blocked (an iframe without permission): copy from the selected field instead.
      const input = document.getElementById(linkId) as HTMLInputElement | null;
      input?.select();
      document.execCommand("copy");
    }
    setCopied(true);
    onCopied();
    setTimeout(() => setCopied(false), 1800);
  };

  const people = item ? [item.owner, ...item.shared.filter((p) => p !== item.owner)] : [];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setEmail("");
          setError(null);
        }
        onOpenChange(o);
      }}
      title={item ? `Share “${item.name}”` : "Share"}
      description={mine ? "People you add can open and edit it." : `Only ${item?.owner} can change who has access.`}
      size="md"
      sheet
      footer={<Button onClick={() => onOpenChange(false)}>Done</Button>}
    >
      {item && (
        <div className="flex flex-col gap-4 pb-1">
          {mine && (
            <form onSubmit={invite} noValidate className="flex flex-col gap-1.5">
              <label htmlFor={fieldId} className="text-[13px] font-medium">
                Add people
              </label>
              <div className="flex gap-2">
                <Input
                  id={fieldId}
                  type="email"
                  autoComplete="email"
                  placeholder={`name@${EMAIL_DOMAIN}`}
                  value={email}
                  invalid={!!error}
                  aria-describedby={error ? `${fieldId}-error` : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  className="min-w-0 flex-1"
                />
                <Button type="submit" variant="secondary">
                  Invite
                </Button>
              </div>
              {error && (
                <p id={`${fieldId}-error`} role="alert" className="text-[12.5px] text-red-700 dark:text-red-300">
                  {error}
                </p>
              )}
              {suggested.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5" role="group" aria-label="Suggested people">
                  <span className="text-[12px] text-muted-foreground">Suggested</span>
                  {suggested.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        onChange({ shared: [...item.shared, p], access: item.access });
                        setError(null);
                      }}
                      aria-label={`Add ${p}`}
                      className={cn("inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[12px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted pointer-coarse:h-8", focusRing)}
                    >
                      <span aria-hidden="true" className="text-muted-foreground">+</span>
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </form>
          )}

          <section aria-label="People with access" className="flex flex-col gap-1">
            <h3 className="text-[13px] font-medium">People with access</h3>
            <ul className="flex flex-col">
              {people.map((p) => (
                <li key={p} className="flex min-h-11 items-center gap-3 py-1">
                  <Avatar label={p} size="sm" shape="circle" decorative />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] leading-5">
                      {p}
                      {p === ME && <span className="text-muted-foreground"> (you)</span>}
                    </span>
                    <span className="block truncate text-[12px] leading-4 text-muted-foreground">{p.includes("@") ? "Invited" : emailOf(p)}</span>
                  </span>
                  {p === item.owner ? (
                    <span className="text-[12.5px] text-muted-foreground">Owner</span>
                  ) : mine ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${p}`}
                      icon={glyph(ICON.x)}
                      onClick={() => onChange({ shared: item.shared.filter((x) => x !== p), access: item.access })}
                    />
                  ) : (
                    <span className="text-[12.5px] text-muted-foreground">Editor</span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={accessId} className="text-[13px] font-medium">
              General access
            </label>
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-full bg-muted text-muted-foreground [&_svg]:size-4">
                {glyph(item.access === "workspace" ? ICON.globe : ICON.lock)}
              </span>
              <Select
                id={accessId}
                disabled={!mine}
                value={item.access ?? "restricted"}
                onChange={(e) => onChange({ shared: item.shared, access: e.target.value as FmItem["access"] })}
                options={[
                  { value: "restricted", label: "Only people added" },
                  { value: "workspace", label: "Anyone at Halden with the link" },
                ]}
                className="min-w-0 flex-1"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={linkId} className="text-[13px] font-medium">
              Link
            </label>
            <div className="flex gap-2">
              <Input id={linkId} readOnly value={link} icon={glyph(ICON.link)} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1" />
              <Button variant="secondary" icon={glyph(copied ? "M3.5 8.5l3 3 6-7" : ICON.copy)} onClick={copy}>
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
            <p aria-live="polite" className="sr-only">
              {copied ? "Link copied" : ""}
            </p>
          </div>
        </div>
      )}
    </Dialog>
  );
}

/* ── Move ── */

const ROOT = "__root";
const LEAF = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 text-foreground/70">
    <path d="M1.75 4.25a1 1 0 0 1 1-1h2.9l1.5 1.5h6.1a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H2.75a1 1 0 0 1-1-1Z" />
  </svg>
);

export function MoveDialog({
  open,
  targets,
  items,
  onMove,
  onOpenChange,
}: {
  open: boolean;
  targets: FmItem[];
  items: FmItem[];
  onMove: (dest: string | null) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const map = useMemo(() => indexItems(items), [items]);
  const from = targets[0]?.parent ?? null;
  const [dest, setDest] = useState<string>(from ?? ROOT);
  const folders = useMemo(() => items.filter((i) => i.type === "folder" && !isGone(i, map)), [items, map]);
  const blocked = (id: string) => targets.some((t) => t.type === "folder" && isInside(id, t.id, map));

  const tree = useMemo(() => {
    const build = (parent: string | null): FileTreeNode[] =>
      folders
        .filter((f) => f.parent === parent)
        .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true, sensitivity: "base" }))
        .map((f) => {
          const kids = build(f.id);
          // A folder with no folders inside is a leaf of the picker, drawn as a closed folder (no "Empty" row).
          return kids.length ? { id: f.id, name: f.name, children: kids, disabled: blocked(f.id) } : { id: f.id, name: f.name, icon: LEAF, disabled: blocked(f.id) };
        });
    return [{ id: ROOT, name: "My files", children: build(null) }];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folders, targets]);

  const destId = dest === ROOT ? null : dest;
  const here = targets.every((t) => t.parent === destId);
  const destName = destId ? map.get(destId)?.name : "My files";

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={targets.length === 1 ? `Move “${targets[0]!.name}”` : `Move ${plural(targets.length, "item")}`}
      description="Choose the folder to move to."
      size="md"
      sheet
      footer={
        <>
          <span className="mr-auto self-center truncate text-[12.5px] text-muted-foreground" aria-live="polite">
            {here ? "Already in this folder" : `To ${destName}`}
          </span>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={here} onClick={() => onMove(destId)}>
            Move here
          </Button>
        </>
      }
    >
      {targets.length > 0 && (
        <div className="pb-1">
          {/* Sorted by name above: the tree's own sort would put the folders without subfolders last. */}
          <FileTree items={tree} label="Folders" defaultExpanded="all" selected={dest} onSelect={(id) => !blocked(id) && setDest(id)} sort={false} maxHeight={300} />
        </div>
      )}
    </Dialog>
  );
}

/* ── Upload ── */

export interface Upload {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: FileStatus;
  error?: string;
}

export function UploadDialog({
  open,
  target,
  uploads,
  onFiles,
  onCancel,
  onRetry,
  onDismiss,
  onOpenChange,
}: {
  open: boolean;
  /** The folder the files go to. */
  target: string;
  uploads: Upload[];
  onFiles: (files: File[]) => void;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onDismiss: (id: string) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const done = uploads.filter((u) => u.status === "done").length;
  const running = uploads.filter((u) => u.status === "uploading").length;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Upload files"
      description={`Drop files here or browse. They go to ${target}.`}
      size="md"
      sheet
      footer={
        <>
          <span className="mr-auto self-center text-[12.5px] text-muted-foreground tabular-nums">
            {uploads.length > 0 && `${done} of ${plural(uploads.length, "file")} uploaded`}
          </span>
          <Button onClick={() => onOpenChange(false)}>{running ? "Hide" : "Done"}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 pb-1">
        <FileDrop onFiles={onFiles} hint="Any file, up to the space left in your drive" />
        {uploads.length > 0 && (
          <ul aria-label="Uploads" className={cn("su-scroll-auto -mx-1 flex max-h-[min(300px,40dvh)] flex-col gap-2 overflow-y-auto px-1 py-1")}>
            {uploads.map((u) => (
              <li key={u.id}>
                <FileItem
                  name={u.name}
                  size={u.size}
                  progress={u.progress}
                  status={u.status}
                  error={u.error}
                  onRetry={u.status === "failed" ? () => onRetry(u.id) : undefined}
                  onRemove={() => (u.status === "uploading" ? onCancel(u.id) : onDismiss(u.id))}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

/* ── Confirm ── */

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size="sm"
      sheet
      footer={
        <>
          <Button variant="secondary" data-autofocus onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
