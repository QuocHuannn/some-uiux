"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/file-manager/_components/file-actions.tsx @5758ace.
 *
 * The preview of the File Manager template: the file itself (picture, player, page, table or code), what it is and
 * where it lives, and the previous / next file with the arrow keys.
 */
import { useEffect, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { cn } from "@/lib/some-uiux/utils";
import { ICON, KIND_LABEL, glyph, type FmItem } from "./file-manager-data";
import { accessText, FileThumb, imageSrc } from "./file-manager-parts";
import { formatWhen, sizeText, splitName } from "./file-manager-utils";

const FRAME = "overflow-hidden rounded-xl bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)]";

/** A few Markdown shapes (headings, lists, paragraphs), enough to read a note. */
function Prose({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2 text-[13.5px] leading-relaxed">
      {text.split("\n").map((l, i) => {
        const t = l.trim();
        if (!t) return null;
        if (t.startsWith("## ")) return <h4 key={i} className="pt-1 text-[14px] font-semibold">{t.slice(3)}</h4>;
        if (t.startsWith("# ")) return <h3 key={i} className="text-[17px] font-semibold tracking-tight">{t.slice(2)}</h3>;
        const item = /^(-|\d+\.|\[[ x]\])\s+(.*)$/.exec(t);
        if (item)
          return (
            <p key={i} className="flex gap-2 pl-1">
              <span aria-hidden="true" className="w-4 flex-none text-muted-foreground">
                {item[1] === "-" ? "•" : item[1] === "[x]" ? "✓" : item[1] === "[ ]" ? "○" : item[1]}
              </span>
              <span className={cn(item[1] === "[x]" && "text-muted-foreground line-through")}>
                {item[1]!.startsWith("[") && <span className="sr-only">{item[1] === "[x]" ? "Done: " : "To do: "}</span>}
                {item[2]}
              </span>
            </p>
          );
        return <p key={i}>{t}</p>;
      })}
    </div>
  );
}

function Sheet({ text }: { text: string }) {
  const [head = [], ...rows] = text.split("\n").filter(Boolean).map((r) => r.split(","));
  const numeric = (s: string) => /^-?[\d.]+$/.test(s);
  return (
    <div className="su-scroll-auto overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-[12.5px]">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={cn("border-b bg-muted/60 px-3 py-2 font-medium whitespace-nowrap text-muted-foreground", numeric(rows[0]?.[i] ?? "") ? "text-right" : "text-left")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={cn("border-b px-3 py-1.5 whitespace-nowrap", numeric(c) && "text-right tabular-nums")}>
                  {numeric(c) && Number(c) >= 1000 ? Number(c).toLocaleString("en-US") : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Body({ item }: { item: FmItem }) {
  const kind = item.kind ?? "file";
  const text = item.content ?? "";
  if (kind === "image") {
    const src = imageSrc(item);
    return (
      <div className={cn(FRAME, "grid aspect-[3/2] place-items-center")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt={`Preview of ${item.name}`} className="size-full object-contain" />}
      </div>
    );
  }
  if (kind === "video" && item.src)
    return (
      <div className={cn(FRAME, "aspect-video bg-black")}>
        <video src={item.src} controls preload="metadata" aria-label={`Video: ${item.name}`} className="size-full" />
      </div>
    );
  if (kind === "audio" && item.src)
    return (
      <div className={cn(FRAME, "flex flex-col gap-3 p-4")}>
        <FileThumb item={item} className="aspect-[4/1] w-full rounded-lg bg-transparent" />
        <audio src={item.src} controls preload="metadata" aria-label={`Audio: ${item.name}`} className="w-full" />
      </div>
    );
  if (text && kind === "sheet")
    return (
      <div className={cn(FRAME, "bg-card")}>
        <Sheet text={text} />
      </div>
    );
  if (text && kind === "code")
    return <CodeBlock code={text} language={splitName(item.name).ext.slice(1) || undefined} filename={item.name} lineNumbers maxHeight={320} />;
  if (text && (kind === "doc" || kind === "pdf"))
    return (
      <div className={cn(FRAME, "su-scroll-auto max-h-[min(360px,45dvh)] overflow-y-auto p-3 sm:p-5")}>
        <div className="mx-auto max-w-[34rem] rounded-lg bg-background px-5 py-5 shadow-[0_1px_3px_rgb(0_0_0/0.08),0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
          {kind === "doc" && !item.name.endsWith(".md") ? <pre className="font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap">{text}</pre> : <Prose text={kind === "pdf" ? `# ${text}` : text} />}
        </div>
      </div>
    );
  if (kind === "archive" && text)
    return (
      <div className={cn(FRAME, "flex flex-col gap-2 p-4")}>
        <p className="text-[12.5px] text-muted-foreground">What is inside</p>
        <ul className="flex flex-col gap-1 font-mono text-[12.5px]">
          {text.split("\n").map((l) => (
            <li key={l} className="flex items-center gap-2">
              <span aria-hidden="true" className="text-muted-foreground [&_svg]:size-3.5">{glyph(l.endsWith("/") ? ICON.folder : "M9 1.75H4.5a1 1 0 0 0-1 1v10.5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5.25L9 1.75z")}</span>
              {l}
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <div className={cn(FRAME, "grid aspect-[3/1.4] place-items-center")}>
      <div className="flex flex-col items-center gap-2 text-center">
        <FileThumb item={item} className="size-20 rounded-xl bg-transparent" />
        <p className="text-[13px] text-muted-foreground">No preview for this file. Download it to open it.</p>
      </div>
    </div>
  );
}

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <dt className="text-[12px] text-muted-foreground">{label}</dt>
    <dd className="min-w-0 text-[13px]">{children}</dd>
  </div>
);

export function PreviewDialog({
  item,
  open,
  index,
  count,
  location,
  trashed,
  onStep,
  onDownload,
  onShare,
  onOpenChange,
}: {
  item: FmItem | undefined;
  open: boolean;
  index: number;
  count: number;
  location: string;
  trashed: boolean;
  onStep: (dir: -1 | 1) => void;
  onDownload: (item: FmItem) => void;
  onShare: (item: FmItem) => void;
  onOpenChange: (open: boolean) => void;
}) {
  // Left and right step through the files of the view, unless a field or a player has the keys.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, video, audio, [contenteditable=true], [role=slider]")) return;
      e.preventDefault();
      onStep(e.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onStep]);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={<span className="block truncate">{item?.name ?? "Preview"}</span>}
      description={item ? `${KIND_LABEL[item.kind ?? "file"]} · ${sizeText(item.size ?? 0)}` : undefined}
      size="lg"
      sheet
      className="sm:max-w-3xl"
      footer={
        item && (
          <div className="flex w-full flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" icon={glyph(ICON.chevronLeft)} disabled={count < 2} onClick={() => onStep(-1)} aria-label="Previous file" />
            <Button variant="secondary" size="sm" icon={glyph(ICON.chevronRight)} disabled={count < 2} onClick={() => onStep(1)} aria-label="Next file" />
            <span className="text-[12.5px] text-muted-foreground tabular-nums" aria-live="polite">
              {index + 1} of {count}
            </span>
            <span className="hidden text-[12px] text-muted-foreground sm:inline">· Use ← → to step</span>
            <span className="flex-1" />
            {!trashed && (
              <Button variant="secondary" size="sm" icon={glyph(ICON.share)} onClick={() => onShare(item)}>
                Share
              </Button>
            )}
            <Button size="sm" icon={glyph(ICON.download)} onClick={() => onDownload(item)}>
              Download
            </Button>
          </div>
        )
      }
    >
      {item && (
        <div className="flex flex-col gap-4 pb-2">
          <Body key={item.id} item={item} />
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            <Fact label="Location">
              <span className="block truncate">{trashed ? "Trash" : location}</span>
            </Fact>
            <Fact label="Owner">
              <span className="flex min-w-0 items-center gap-1.5">
                <Avatar label={item.owner} size="xs" shape="circle" decorative />
                <span className="truncate">{item.owner}</span>
              </span>
            </Fact>
            <Fact label={trashed ? "Deleted" : "Modified"}>{formatWhen(trashed ? item.trashedAt! : item.modified)}</Fact>
            <Fact label="Access">
              <span className="line-clamp-2" title={accessText(item)}>
                {accessText(item)}
              </span>
            </Fact>
          </dl>
        </div>
      )}
    </Dialog>
  );
}
