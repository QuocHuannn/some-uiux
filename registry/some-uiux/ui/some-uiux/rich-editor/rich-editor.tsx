"use client";
/** @registry name="rich-editor" type="ui" title="Rich Editor" description="A writing surface for any app: toolbar, / block menu, selection bubble with Ask AI, links that open on purpose, to-dos, tables, callouts, code with views, @mentions, [[refs]] and :emoji: shortcodes, with Markdown, HTML or JSON out." */

import { EditorContent, Extension, useEditor, type AnyExtension, type Editor, type JSONContent, type UseEditorOptions } from "@tiptap/react";
import { Markdown } from "@tiptap/markdown";
import { NodeSelection, Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView, type NodeView } from "@tiptap/pm/view";
import type { Node as PMNode, Slice } from "@tiptap/pm/model";
import Placeholder from "@tiptap/extension-placeholder";
import { Suggestion } from "@tiptap/suggestion";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type DependencyList, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import { MediaPicker, type MediaPickerProps } from "@/components/ui/some-uiux/blocks/content/media-library";
import { cn } from "@/lib/some-uiux/utils";
import { BlockMove, Callout, CodeColour, EmojiShortcodes, Ghost, Image, Table, TableCell, TableHeader, TableRoles, TableRow, TaskItem, TaskList, TextAlign, TextMarks, createChipNode, ghostKey, marksKey, moveBlock, topBlockAt, type CalloutKind, type ChipFormat, type ChipParse, type RichAlign, type TextMarkSpec } from "./rich-extensions";
import { countText, linkLabel, safeUrl, sanitizeHtml, searchEmoji, wordDiff, type RichChipItem } from "./rich-editor-utils";

export type { TextMarkSpec, RichChipItem, RichAlign, CalloutKind };
export { useRichAutosave } from "./rich-autosave";

/* ── Types ── */

export type RichFormat = "markdown" | "html" | "json";
export type RichCommand =
  | "undo" | "redo" | "block" | "bold" | "italic" | "underline" | "strike" | "code" | "link"
  | "bulletList" | "orderedList" | "taskList" | "quote" | "codeBlock" | "image" | "table" | "divider" | "align" | "callout";

export interface RichDetails {
  markdown: string;
  /** Sanitized. */
  html: string;
  json: JSONContent;
  text: string;
  words: number;
  chars: number;
}

export interface RichSlashItem {
  id: string;
  label: string;
  keywords?: string[];
  hint?: string;
  icon?: ReactNode;
  /** A section with its own heading. Built-ins have none. */
  group?: string;
  /** Place inside the section; built-ins are 0, 10, 20 … */
  order?: number;
  /** Called once the typed /query is gone. */
  run: (editor: Editor) => void;
}

export interface RichSelection {
  text: string;
  from: number;
  to: number;
}
export interface RichBubbleAction {
  id: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  onSelect: (selection: RichSelection, editor: Editor) => void;
}
export type RichBubbleRender = (ctx: { selection: RichSelection; editor: Editor; close: () => void }) => ReactNode;

export type RichAskAction = "rewrite" | "shorten" | "translate" | "tone";
export interface RichAskRequest {
  action: RichAskAction;
  text: string;
  language?: string;
  tone?: string;
  /** The whole document as Markdown. */
  document: string;
}
export type RichAskResult = string | Promise<string> | AsyncIterable<string>;

export interface RichMentions {
  search: (query: string, signal: AbortSignal) => RichChipItem[] | Promise<RichChipItem[]>;
  serialize?: (item: RichChipItem) => string;
  parse?: ChipParse;
}
export interface RichRefs extends RichMentions {
  /** Default "[[". */
  trigger?: string;
  onOpen?: (ref: RichChipItem) => void;
}

export interface RichTaskRow {
  index: number;
  pos: number;
  /** Where the row's line ends, for inserting after it. */
  lineEnd: number;
  text: string;
  checked: boolean;
  depth: number;
  /** The caret is in this row and the editor has focus. */
  active: boolean;
}

export interface RichCodeView {
  /** The last tab is the source. Default ["Preview", "Code"]. */
  tabs?: string[];
  render: (code: string, ctx: { theme: "light" | "dark"; tab: string; language: string; editable: boolean }) => ReactNode;
}
export type RichCodeViews = Record<string, RichCodeView>;

export interface RichEditorHandle {
  editor: () => Editor | null;
  getMarkdown: () => string;
  getHTML: () => string;
  getJSON: () => JSONContent;
  selection: () => RichSelection;
  insertMarkdown: (md: string) => void;
  append: (md: string) => void;
  run: (command: RichCommand) => void;
  isActive: (command: RichCommand) => boolean;
  focus: () => void;
}

export interface RichEditorProps {
  value?: string | JSONContent;
  defaultValue?: string | JSONContent;
  /** The format of value, defaultValue and onChange. Default "markdown". */
  format?: RichFormat;
  onChange?: (value: string | JSONContent, details: RichDetails) => void;
  toolbar?: boolean;
  exclude?: RichCommand[];
  slash?: boolean;
  bubble?: boolean;
  dragHandle?: boolean;
  onOpenLink?: (url: string, event: MouseEvent | KeyboardEvent | React.MouseEvent | React.KeyboardEvent) => boolean | void;
  bubbleActions?: RichBubbleAction[] | RichBubbleRender;
  onAsk?: (request: RichAskRequest, signal: AbortSignal) => RichAskResult;
  mentions?: RichMentions;
  refs?: RichRefs;
  extensions?: AnyExtension[];
  removeExtensions?: string[];
  slashItems?: RichSlashItem[];
  renderTaskTrailing?: (row: RichTaskRow, editor: Editor) => ReactNode;
  onTaskModEnter?: (row: RichTaskRow, editor: Editor) => boolean | void;
  codeBlockViews?: RichCodeViews;
  suggestion?: string | null;
  loading?: boolean;
  onAccept?: (text: string, kind: "all" | "word") => void;
  onDismiss?: () => void;
  marks?: TextMarkSpec[];
  onMarkHover?: (id: string | null, el: HTMLElement | null) => void;
  onSelectionChange?: (text: string) => void;
  askLanguages?: string[];
  askTones?: string[];
  readOnly?: boolean;
  placeholder?: string;
  media?: Omit<MediaPickerProps, "open" | "onOpenChange" | "onPick">;
  onUploadImage?: (file: File, signal: AbortSignal) => Promise<{ src: string; alt?: string }>;
  footer?: boolean;
  footerStart?: ReactNode;
  minHeight?: string;
  maxHeight?: string;
  handle?: Ref<RichEditorHandle>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
}

/* ── Icons ── */

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I: Record<string, ReactNode> = {
  undo: <svg {...S}><path d="M5.5 6.5 3 9l2.5 2.5M3 9h6.5a3.5 3.5 0 0 0 0-7H7" transform="translate(0 1)" /></svg>,
  redo: <svg {...S}><path d="M10.5 6.5 13 9l-2.5 2.5M13 9H6.5a3.5 3.5 0 0 1 0-7H9" transform="translate(0 1)" /></svg>,
  bold: <svg {...S}><path d="M5 3h4a2.5 2.5 0 0 1 0 5H5zM5 8h4.75a2.5 2.5 0 0 1 0 5H5z" /></svg>,
  italic: <svg {...S}><path d="M10 3 6.5 13M7.5 3h4.5M4 13h4.5" /></svg>,
  underline: <svg {...S}><path d="M4.5 2.75v4.5a3.5 3.5 0 0 0 7 0v-4.5M3.5 13.5h9" /></svg>,
  strike: <svg {...S}><path d="M2.5 8h11M10.9 4.7C10.6 3.6 9.5 2.75 8 2.75c-1.8 0-3 .9-3 2.25 0 .9.5 1.5 1.4 2M5 11.2c.3 1.2 1.5 2 3.1 2 1.8 0 3-.95 3-2.3 0-.5-.15-.95-.45-1.3" /></svg>,
  code: <svg {...S}><path d="m5.5 4.5-3.5 3.5 3.5 3.5M10.5 4.5 14 8l-3.5 3.5" /></svg>,
  link: <svg {...S}><path d="M6.75 9.25a2.5 2.5 0 0 0 3.54 0l2.12-2.12a2.5 2.5 0 0 0-3.54-3.54l-.7.7M9.25 6.75a2.5 2.5 0 0 0-3.54 0L3.6 8.87a2.5 2.5 0 0 0 3.54 3.54l.7-.7" /></svg>,
  bulletList: <svg {...S}><path d="M6 4h7.5M6 8h7.5M6 12h7.5" /><circle cx="3" cy="4" r=".6" fill="currentColor" /><circle cx="3" cy="8" r=".6" fill="currentColor" /><circle cx="3" cy="12" r=".6" fill="currentColor" /></svg>,
  orderedList: <svg {...S}><path d="M6.5 4h7M6.5 8h7M6.5 12h7M2.5 3l1-.5v3M2.4 9.4c0-.9 1.6-.9 1.6 0 0 .6-1.6 1.2-1.6 1.6h1.6" /></svg>,
  taskList: <svg {...S}><rect x="2" y="2.75" width="4" height="4" rx="1" /><path d="M8.5 4.75h5M8.5 11.25h5" /><rect x="2" y="9.25" width="4" height="4" rx="1" fill="currentColor" /></svg>,
  quote: <svg {...S}><path d="M3 11.5c0-3 .7-5 3-6.5M9 11.5c0-3 .7-5 3-6.5M3 8.5h2.5v3H3zM9 8.5h2.5v3H9z" /></svg>,
  codeBlock: <svg {...S}><rect x="2" y="2.5" width="12" height="11" rx="2" /><path d="m6.25 6.5-1.5 1.5 1.5 1.5M9.75 6.5l1.5 1.5-1.5 1.5" /></svg>,
  image: <svg {...S}><rect x="2" y="2.5" width="12" height="11" rx="2" /><circle cx="6" cy="6.25" r="1.1" /><path d="m2.5 12 3.6-3.6 2.4 2.4 1.5-1.5 3.5 3.2" /></svg>,
  table: <svg {...S}><rect x="2" y="2.5" width="12" height="11" rx="1.5" /><path d="M2 6.5h12M2 10h12M6.5 6.5v7" /></svg>,
  divider: <svg {...S}><path d="M2 8h12M4.5 4.5h7M4.5 11.5h7" opacity=".45" /></svg>,
  alignLeft: <svg {...S}><path d="M2.5 4h11M2.5 8h7M2.5 12h9" /></svg>,
  alignCenter: <svg {...S}><path d="M2.5 4h11M4.5 8h7M3.5 12h9" /></svg>,
  alignRight: <svg {...S}><path d="M2.5 4h11M6.5 8h7M4.5 12h9" /></svg>,
  alignJustify: <svg {...S}><path d="M2.5 4h11M2.5 8h11M2.5 12h11" /></svg>,
  more: <svg {...S}><circle cx="3.5" cy="8" r=".75" fill="currentColor" /><circle cx="8" cy="8" r=".75" fill="currentColor" /><circle cx="12.5" cy="8" r=".75" fill="currentColor" /></svg>,
  chevron: <svg {...S}><path d="m4.5 6 3.5 3.5L11.5 6" /></svg>,
  text: <svg {...S}><path d="M3 3.5h10M8 3.5v9.5" /></svg>,
  h1: <svg {...S}><path d="M2.5 3.5v9M7.5 3.5v9M2.5 8h5M11 6.5l1.75-1v7" /></svg>,
  h2: <svg {...S}><path d="M2 3.5v9M7 3.5v9M2 8h5M10 7c0-1.6 3.5-1.6 3.5 0 0 1.4-3.5 2.8-3.5 5.5h3.5" /></svg>,
  h3: <svg {...S}><path d="M2 3.5v9M7 3.5v9M2 8h5M10 6c.5-1.2 3.4-1.1 3.4.5 0 1.1-1.6 1.5-1.6 1.5s1.8.3 1.8 1.7c0 1.8-3.1 2-3.6.7" /></svg>,
  note: <svg {...S}><path d="M8 7.25v3.5M8 5.1v.05M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z" /></svg>,
  tip: <svg {...S}><path d="M6.25 12.5h3.5M6.75 14.25h2.5M8 1.75a4.25 4.25 0 0 0-2.4 7.76c.4.28.65.72.65 1.2v.04h3.5v-.04c0-.48.25-.92.65-1.2A4.25 4.25 0 0 0 8 1.75Z" /></svg>,
  warning: <svg {...S}><path d="M8 6v3M8 11.1v.05M7.1 2.6 1.9 11.6a1.04 1.04 0 0 0 .9 1.56h10.4a1.04 1.04 0 0 0 .9-1.56L8.9 2.6a1.04 1.04 0 0 0-1.8 0Z" /></svg>,
  sparkle: <svg {...S}><path d="M8 2v4M8 10v4M2 8h4M10 8h4" /></svg>,
  grip: <svg viewBox="0 0 16 16" aria-hidden><g fill="currentColor"><circle cx="6" cy="4" r="1" /><circle cx="10" cy="4" r="1" /><circle cx="6" cy="8" r="1" /><circle cx="10" cy="8" r="1" /><circle cx="6" cy="12" r="1" /><circle cx="10" cy="12" r="1" /></g></svg>,
  edit: <svg {...S}><path d="M10.5 2.5 13.5 5.5 6 13H3v-3z" /></svg>,
  unlink: <svg {...S}><path d="M6.75 9.25a2.5 2.5 0 0 0 3.54 0l.6-.6M9.25 6.75a2.5 2.5 0 0 0-3.54 0l-.6.6M2.5 2.5l11 11" /></svg>,
  external: <svg {...S}><path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" /></svg>,
};

/* ── Commands ── */

const BLOCKS = [
  { id: "paragraph", label: "Text", icon: I.text, md: "" },
  { id: "h1", label: "Heading 1", icon: I.h1, md: "#" },
  { id: "h2", label: "Heading 2", icon: I.h2, md: "##" },
  { id: "h3", label: "Heading 3", icon: I.h3, md: "###" },
] as const;

function setBlock(editor: Editor, id: string) {
  const c = editor.chain().focus();
  if (id === "paragraph") c.setParagraph().run();
  else c.setHeading({ level: Number(id.slice(1)) as 1 | 2 | 3 }).run();
}

function turnInto(editor: Editor, id: string) {
  const c = editor.chain().focus();
  switch (id) {
    case "paragraph":
    case "h1":
    case "h2":
    case "h3":
      return setBlock(editor, id);
    case "bulletList":
      return c.toggleBulletList().run();
    case "orderedList":
      return c.toggleOrderedList().run();
    case "taskList":
      return c.toggleList("taskList", "taskItem").run();
    case "quote":
      return c.toggleBlockquote().run();
    case "codeBlock":
      return c.toggleCodeBlock().run();
    case "note":
    case "tip":
    case "warning":
      return c.wrapIn("callout", { kind: id }).run();
  }
}

/** A toolbar tool that needs nothing but the editor. */
function applyTool(editor: Editor, id: string) {
  const c = () => editor.chain().focus();
  switch (id) {
    case "undo":
      return c().undo().run();
    case "redo":
      return c().redo().run();
    case "bold":
      return c().toggleBold().run();
    case "italic":
      return c().toggleItalic().run();
    case "underline":
      return c().toggleUnderline().run();
    case "strike":
      return c().toggleStrike().run();
    case "code":
      return c().toggleCode().run();
    case "divider":
      return c().setHorizontalRule().run();
    default:
      return turnInto(editor, id);
  }
}

const ALIGN: { id: RichAlign; label: string; icon: ReactNode }[] = [
  { id: "left", label: "Align left", icon: I.alignLeft },
  { id: "center", label: "Align centre", icon: I.alignCenter },
  { id: "right", label: "Align right", icon: I.alignRight },
  { id: "justify", label: "Justify", icon: I.alignJustify },
];

const mod = typeof navigator !== "undefined" && /Mac|iP/.test(navigator.platform) ? "⌘" : "Ctrl+";

/* ── Popups (/, @, [[, :) ── */

type PopupKind = "slash" | "mention" | "ref" | "emoji";
interface PopupRow {
  id: string;
  label: string;
  hint?: string;
  icon?: ReactNode;
  description?: string;
  group?: string;
  value: unknown;
}
interface Popup {
  kind: PopupKind;
  rows: PopupRow[];
  index: number;
  rect: DOMRect | null;
  loading?: boolean;
  /** A key moved the highlight, so it can be out of sight. */
  byKey?: boolean;
  pick: (row: PopupRow) => void;
}

/* ── Styles: scoped to the editor, our tokens only ── */

const CSS = `
[data-slot=rich-editor] .ProseMirror{outline:none;min-height:var(--re-min);padding:16px 40px 20px;font-size:15px;line-height:1.65;color:var(--foreground);word-wrap:break-word}
@media (max-width:639px){[data-slot=rich-editor] .ProseMirror{padding:14px 18px 18px 28px}}
[data-slot=rich-editor] .ProseMirror>*+*{margin-top:.5em}
[data-slot=rich-editor] .ProseMirror :is(h1,h2,h3){font-weight:600;letter-spacing:-.012em;line-height:1.3}
[data-slot=rich-editor] .ProseMirror h1{font-size:1.42em;margin-top:.2em}
[data-slot=rich-editor] .ProseMirror h2{font-size:1.22em;margin-top:1.05em}
[data-slot=rich-editor] .ProseMirror h3{font-size:1.06em;margin-top:.95em}
[data-slot=rich-editor] .ProseMirror>:first-child{margin-top:0}
[data-slot=rich-editor] .ProseMirror :is(ul,ol){padding-left:1.5em}
[data-slot=rich-editor] .ProseMirror ul:not([data-type]){list-style:disc}
[data-slot=rich-editor] .ProseMirror ol{list-style:decimal}
[data-slot=rich-editor] .ProseMirror li+li{margin-top:.2em}
[data-slot=rich-editor] .ProseMirror li::marker{color:color-mix(in srgb,var(--foreground) 55%,transparent)}
[data-slot=rich-editor] .ProseMirror li>p{margin:0}
[data-slot=rich-editor] .ProseMirror ul[data-type=taskList]{list-style:none;padding-left:0}
[data-slot=rich-editor] .ProseMirror li[data-type=taskItem]{display:flex;align-items:flex-start;gap:10px;position:relative}
[data-slot=rich-editor] .ProseMirror li[data-type=taskItem]+li{margin-top:.35em}
[data-slot=rich-editor] .ProseMirror li[data-type=taskItem]>label{flex:none;display:flex;height:1.65em;align-items:center;user-select:none}
[data-slot=rich-editor] .ProseMirror li[data-type=taskItem]>div{flex:1;min-width:0}
[data-slot=rich-editor] .ProseMirror li[data-type=taskItem][data-checked=true]>div{color:var(--muted-foreground);text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--muted-foreground) 80%,transparent)}
[data-slot=rich-editor] .ProseMirror input[type=checkbox]{appearance:none;margin:0 -4px;width:24px;height:24px;border:0;background:none;display:grid;place-content:center;cursor:pointer;position:relative}
[data-slot=rich-editor] .ProseMirror input[type=checkbox]::before{content:"";grid-area:1/1;width:16px;height:16px;border-radius:4px;box-sizing:border-box;border:1.5px solid color-mix(in srgb,var(--foreground) 40%,transparent);background:var(--background)}
[data-slot=rich-editor] .ProseMirror input[type=checkbox]:checked::before{background:var(--foreground);border-color:var(--foreground)}
[data-slot=rich-editor] .ProseMirror input[type=checkbox]:checked::after{content:"";grid-area:1/1;justify-self:center;align-self:center;width:9px;height:5px;border:solid var(--background);border-width:0 0 2px 2px;transform:translateY(-1px) rotate(-45deg)}
[data-slot=rich-editor] .ProseMirror input[type=checkbox]:focus-visible{outline:none}
[data-slot=rich-editor] .ProseMirror input[type=checkbox]:focus-visible::before{outline:2px solid var(--ring);outline-offset:2px}
[data-slot=rich-editor] .ProseMirror input[type=checkbox]:disabled{cursor:default}
[data-slot=rich-editor] .ProseMirror blockquote{position:relative;padding-left:1.6em;color:var(--muted-foreground)}
[data-slot=rich-editor] .ProseMirror blockquote::before{content:"\\201C";position:absolute;left:.15em;top:-.05em;font-size:1.3em;line-height:1;color:color-mix(in srgb,var(--muted-foreground) 70%,transparent)}
[data-slot=rich-editor] .ProseMirror a{text-decoration:underline;text-underline-offset:3px;text-decoration-color:color-mix(in srgb,var(--foreground) 45%,transparent);cursor:text}
[data-slot=rich-editor][data-readonly] .ProseMirror a{cursor:pointer}
[data-slot=rich-editor] .ProseMirror a[data-unsafe]{text-decoration-style:wavy;text-decoration-color:rgb(220 38 38/.6)}
[data-slot=rich-editor] .ProseMirror :not(pre)>code{border-radius:5px;background:var(--muted);padding:.1em .35em;font-family:var(--font-mono,ui-monospace,monospace);font-size:.86em}
[data-slot=rich-editor] .ProseMirror pre{border-radius:10px;background:color-mix(in srgb,var(--muted) 75%,transparent);padding:14px 16px;overflow-x:auto;font-family:var(--font-mono,ui-monospace,monospace);font-size:13px;line-height:1.6}
[data-slot=rich-editor] .ProseMirror hr{border:0;border-top:1px solid var(--border);margin:1.2em 0}
[data-slot=rich-editor] .ProseMirror hr.ProseMirror-selectednode{border-top-color:var(--ring)}
[data-slot=rich-editor] .su-tok-keyword{color:#7c3aed}.dark [data-slot=rich-editor] .su-tok-keyword{color:#c4b5fd}
[data-slot=rich-editor] .su-tok-string{color:#047857}.dark [data-slot=rich-editor] .su-tok-string{color:#6ee7b7}
[data-slot=rich-editor] .su-tok-comment{color:var(--muted-foreground);font-style:italic}
[data-slot=rich-editor] .su-tok-number{color:#b45309}.dark [data-slot=rich-editor] .su-tok-number{color:#fcd34d}
[data-slot=rich-editor] .su-tok-fn{color:#1d4ed8}.dark [data-slot=rich-editor] .su-tok-fn{color:#93c5fd}
[data-slot=rich-editor] .su-tok-type{color:#be185d}.dark [data-slot=rich-editor] .su-tok-type{color:#f9a8d4}
[data-slot=rich-editor] .su-callout{border-radius:12px;padding:10px 16px 12px;border:1px solid}
[data-slot=rich-editor] .su-callout-title{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;user-select:none;margin-bottom:2px}
[data-slot=rich-editor] .su-callout-title svg{width:14px;height:14px}
[data-slot=rich-editor] .su-callout-body>*+*{margin-top:.4em}
[data-slot=rich-editor] .su-callout[data-callout=note]{background:color-mix(in srgb,#3b82f6 8%,var(--background));border-color:color-mix(in srgb,#3b82f6 26%,transparent)}
[data-slot=rich-editor] .su-callout[data-callout=note] .su-callout-title{color:#1d4ed8}.dark [data-slot=rich-editor] .su-callout[data-callout=note] .su-callout-title{color:#93c5fd}
[data-slot=rich-editor] .su-callout[data-callout=tip]{background:color-mix(in srgb,#10b981 8%,var(--background));border-color:color-mix(in srgb,#10b981 26%,transparent)}
[data-slot=rich-editor] .su-callout[data-callout=tip] .su-callout-title{color:#047857}.dark [data-slot=rich-editor] .su-callout[data-callout=tip] .su-callout-title{color:#6ee7b7}
[data-slot=rich-editor] .su-callout[data-callout=warning]{background:color-mix(in srgb,#f59e0b 13%,var(--background));border-color:color-mix(in srgb,#f59e0b 32%,transparent)}
[data-slot=rich-editor] .su-callout[data-callout=warning] .su-callout-title{color:#b45309}.dark [data-slot=rich-editor] .su-callout[data-callout=warning] .su-callout-title{color:#fcd34d}
[data-slot=rich-editor] .su-rich-table{overflow-x:auto;margin-top:.75em}
[data-slot=rich-editor] .ProseMirror table{border-collapse:collapse;width:100%;font-size:14px;table-layout:fixed}
[data-slot=rich-editor] .ProseMirror :is(td,th){border:1px solid var(--border);padding:7px 10px;vertical-align:top;text-align:left;position:relative;min-width:4em}
[data-slot=rich-editor] .ProseMirror th{font-weight:500;background:color-mix(in srgb,var(--muted) 60%,transparent)}
[data-slot=rich-editor] .ProseMirror :is(td,th)>p{margin:0}
[data-slot=rich-editor] .ProseMirror .selectedCell::after{content:"";position:absolute;inset:0;background:color-mix(in srgb,var(--ring) 16%,transparent);pointer-events:none}
[data-slot=rich-editor] .su-rich-img{display:block;max-width:100%;height:auto;border-radius:10px;margin:.25em 0}
[data-slot=rich-editor] .su-rich-img.ProseMirror-selectednode{outline:2px solid var(--ring);outline-offset:2px}
[data-slot=rich-editor] .su-rich-chip{display:inline-flex;align-items:baseline;gap:5px;border-radius:6px;padding:0 6px;margin:0 1px;font-size:.93em;line-height:1.55;white-space:nowrap;cursor:default}
[data-slot=rich-editor] .su-rich-chip-mention{background:color-mix(in srgb,var(--foreground) 9%,transparent);font-weight:500}
[data-slot=rich-editor] .su-rich-chip-ref{box-shadow:inset 0 0 0 1px var(--border);font-weight:500;cursor:pointer}
[data-slot=rich-editor] .su-rich-chip-kind{font-size:.82em;font-weight:400;color:var(--muted-foreground)}
[data-slot=rich-editor] .su-rich-chip[data-unresolved]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--muted-foreground) 55%,transparent);background:none;color:var(--muted-foreground);font-weight:400;cursor:default;background-image:none;outline:1px dashed color-mix(in srgb,var(--muted-foreground) 55%,transparent);outline-offset:-1px;box-shadow:none}
[data-slot=rich-editor] .su-rich-chip.ProseMirror-selectednode{outline:2px solid var(--ring);outline-offset:1px}
[data-slot=rich-editor] .su-rich-ghost{color:color-mix(in srgb,var(--muted-foreground) 70%,transparent);pointer-events:none;white-space:pre-wrap}
[data-slot=rich-editor] .su-rich-mark{text-decoration:underline wavy color-mix(in srgb,var(--muted-foreground) 70%,transparent);text-underline-offset:4px;cursor:help}
[data-slot=rich-editor] .su-rich-mark[data-kind=long]{text-decoration-color:rgb(245 158 11/.75)}
[data-slot=rich-editor] .su-rich-mark[data-kind=repeat]{text-decoration-color:rgb(239 68 68/.7)}
[data-slot=rich-editor] .su-rich-asking{background:color-mix(in srgb,var(--ring) 18%,transparent);border-radius:2px}
[data-slot=rich-editor] .ProseMirror p.is-editor-empty:first-child::before{content:attr(data-placeholder);float:left;height:0;pointer-events:none;color:var(--muted-foreground)}
[data-slot=rich-editor] .ProseMirror .ProseMirror-gapcursor:after{border-top-color:var(--foreground)}
[data-slot=rich-editor] .su-code-view{margin-top:.75em}
[data-slot=rich-editor] .su-code-view-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;user-select:none}
[data-slot=rich-editor] .su-code-view-tabs{display:inline-flex;gap:2px;border-radius:8px;background:color-mix(in srgb,var(--muted) 80%,transparent);padding:2px}
[data-slot=rich-editor] .su-code-view-tabs button{height:24px;padding:0 8px;border-radius:6px;font-size:12.5px;color:var(--muted-foreground)}
[data-slot=rich-editor] .su-code-view-tabs button[aria-selected=true]{background:var(--background);color:var(--foreground);box-shadow:0 0 0 1px color-mix(in srgb,var(--foreground) 10%,transparent),0 1px 2px rgb(0 0 0/.06)}
[data-slot=rich-editor] .su-code-view-tabs button:focus-visible{outline:2px solid var(--ring);outline-offset:1px}
[data-slot=rich-editor] .su-code-view-lang{font-family:var(--font-mono,ui-monospace,monospace);font-size:11.5px;color:var(--muted-foreground)}
[data-slot=rich-editor] .su-code-view[data-tab=view]:not([data-caret]) pre{display:none}
[data-slot=rich-editor] .su-code-view[data-tab=view][data-caret]{position:relative}
[data-slot=rich-editor] .su-code-view[data-tab=view][data-caret] pre{position:absolute;inset:0;margin:0;overflow:hidden;opacity:0;pointer-events:none}
[data-slot=rich-editor] .su-code-view[data-tab=source] .su-code-view-body{display:none}
[data-slot=rich-editor] .su-code-view-body{border-radius:10px;border:1px solid var(--border);padding:12px 16px;user-select:none}
[data-slot=rich-editor] .su-code-view-error{color:rgb(220 38 38);font-size:13px}
@keyframes su-re-in{from{opacity:0}}
[data-su-re-pop]{animation:su-re-in var(--su-dur-fast,120ms) var(--su-ease-out,ease-out)}
@media (prefers-reduced-motion:reduce){[data-su-re-pop]{animation:none}}
`;

const POP = "rounded-xl bg-popover text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)]";
const TOOL =
  "inline-flex h-7 min-w-7 flex-none items-center justify-center gap-1 rounded-md px-1.5 text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40 aria-pressed:bg-foreground/[0.09] aria-pressed:text-foreground [&_svg]:size-4";

/* ── Code block views (a plugin node view, so the fence stays an ordinary code block) ── */

interface ViewRegistry {
  views: () => RichCodeViews;
  editable: () => boolean;
  instances: Set<CodeView>;
}

class CodeView implements NodeView {
  dom: HTMLElement;
  contentDOM: HTMLElement;
  private head: HTMLElement;
  private tabs: HTMLElement;
  private lang: HTMLElement;
  private body: HTMLElement;
  private root: Root | null = null;
  private tab = 0;
  private last = "";
  private lastSpec: RichCodeView | undefined;
  constructor(
    private node: PMNode,
    private view: EditorView,
    private getPos: () => number | undefined,
    private reg: ViewRegistry,
  ) {
    this.dom = document.createElement("div");
    this.head = document.createElement("div");
    this.head.className = "su-code-view-head";
    this.head.contentEditable = "false";
    this.tabs = document.createElement("div");
    this.tabs.className = "su-code-view-tabs";
    this.tabs.setAttribute("role", "tablist");
    this.lang = document.createElement("span");
    this.lang.className = "su-code-view-lang";
    this.head.append(this.tabs, this.lang);
    this.body = document.createElement("div");
    this.body.className = "su-code-view-body";
    this.body.contentEditable = "false";
    const pre = document.createElement("pre");
    this.contentDOM = document.createElement("code");
    pre.append(this.contentDOM);
    this.dom.append(this.head, this.body, pre);
    reg.instances.add(this);
    this.render();
  }
  private spec() {
    return this.reg.views()[this.node.attrs.language ?? ""];
  }
  private tabNames() {
    return this.spec()?.tabs ?? ["Preview", "Code"];
  }
  get isSourceHidden() {
    return !!this.spec() && this.tab < this.tabNames().length - 1;
  }
  showSource() {
    if (!this.isSourceHidden) return;
    this.tab = this.tabNames().length - 1;
    this.render();
  }
  range() {
    const p = this.getPos();
    return p === undefined ? null : { from: p, to: p + this.node.nodeSize };
  }
  get hasCaret() {
    const r = this.range();
    const { from } = this.view.state.selection;
    return !!r && from > r.from && from < r.to;
  }
  /**
   * Draws it again where that can cover the source with the caret still in it. The source then stays laid out, with a
   * height, out of sight: in one that is not, the browser would type into the next text it can see.
   */
  redraw() {
    this.render();
    this.dom.toggleAttribute("data-caret", this.reg.editable() && this.hasCaret);
  }
  render() {
    const spec = this.spec();
    const lang = this.node.attrs.language ?? "";
    // Only when it changes: ProseMirror watches the source, and takes any write there for an edit to redraw.
    const name = lang ? `language-${lang}` : "";
    if (this.contentDOM.className !== name) this.contentDOM.className = name;
    if (!spec) {
      this.dom.className = "";
      this.dom.removeAttribute("data-tab");
      this.head.hidden = true;
      this.body.hidden = true;
      return;
    }
    const editable = this.reg.editable();
    const names = this.tabNames();
    if (!editable) this.tab = 0;
    this.tab = Math.min(this.tab, names.length - 1);
    const source = this.tab === names.length - 1;
    this.dom.className = "su-code-view";
    this.dom.dataset.tab = source ? "source" : "view";
    this.head.hidden = false;
    this.body.hidden = source;
    this.lang.textContent = lang;
    this.tabs.hidden = !editable;
    this.tabs.replaceChildren(
      ...names.map((name, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", String(i === this.tab));
        b.tabIndex = i === this.tab ? 0 : -1;
        b.textContent = name;
        b.addEventListener("mousedown", (e) => e.preventDefault());
        b.addEventListener("click", () => {
          this.tab = i;
          this.redraw();
          if (i === names.length - 1) {
            const r = this.range();
            if (r) this.view.dispatch(this.view.state.tr.setSelection(TextSelection.create(this.view.state.doc, r.to - 1)));
            this.view.focus();
          }
        });
        b.addEventListener("keydown", (e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          this.tab = (this.tab + (e.key === "ArrowRight" ? 1 : names.length - 1)) % names.length;
          this.redraw();
          (this.tabs.children[this.tab] as HTMLElement | undefined)?.focus();
        });
        return b;
      }),
    );
    if (source) return;
    const theme = this.dom.closest(".dark, [data-theme=dark]") ? "dark" : "light";
    // Everything the view is drawn from: the same source is drawn again for a new view, language or read-only state.
    const key = [this.node.textContent, this.tab, theme, lang, editable].join("\u0000");
    if (key === this.last && spec === this.lastSpec) return;
    this.last = key;
    this.lastSpec = spec;
    this.root ??= createRoot(this.body);
    let out: ReactNode;
    try {
      out = spec.render(this.node.textContent, { theme, tab: names[this.tab], language: lang, editable });
    } catch (e) {
      out = <p className="su-code-view-error">{e instanceof Error ? e.message : String(e)}</p>;
    }
    const root = this.root;
    queueMicrotask(() => root.render(out));
  }
  update(node: PMNode) {
    if (node.type !== this.node.type) return false;
    this.node = node;
    this.render();
    return true;
  }
  ignoreMutation(m: MutationRecord | { type: "selection"; target: Node }) {
    // The wrapper's own class and data-tab: redrawing for them would build this view again, on its first tab, for ever.
    if (m.type === "attributes" && !this.contentDOM.contains(m.target)) return true;
    return this.head.contains(m.target as Node) || this.body.contains(m.target as Node);
  }
  stopEvent(e: Event) {
    return this.head.contains(e.target as Node) || this.body.contains(e.target as Node);
  }
  destroy() {
    this.reg.instances.delete(this);
    const root = this.root;
    this.root = null;
    // A task, not a microtask: ProseMirror destroys node views inside React's commit (EditorContent mounting), and a
    // microtask can run before that commit ends (a browser drains them inside DOMParser, which the sanitizer calls).
    if (root) setTimeout(() => root.unmount());
  }
}

/* ── The Ask AI range tint ── */

const askKey = new PluginKey<{ from: number; to: number } | null>("richAsk");
const AskTint = Extension.create({
  name: "richAskTint",
  addProseMirrorPlugins: () => [
    new Plugin({
      key: askKey,
      state: {
        init: (): { from: number; to: number } | null => null,
        apply: (tr, old): { from: number; to: number } | null => {
          const meta = tr.getMeta(askKey);
          if (meta !== undefined) return meta;
          return old ? { from: tr.mapping.map(old.from), to: tr.mapping.map(old.to) } : null;
        },
      },
      props: {
        decorations: (s) => {
          const r = askKey.getState(s);
          return r && r.to > r.from ? DecorationSet.create(s.doc, [Decoration.inline(r.from, r.to, { class: "su-rich-asking" })]) : null;
        },
      },
    }),
  ],
});

/* ── The extensions ── */

/** The newest props, for code that Tiptap keeps from the first render on. */
type LiveProps = Pick<RichEditorProps, "onChange" | "onOpenLink" | "mentions" | "refs" | "renderTaskTrailing" | "onTaskModEnter" | "codeBlockViews" | "suggestion" | "onAccept" | "onDismiss" | "onMarkHover" | "onSelectionChange" | "onUploadImage"> &
  Required<Pick<RichEditorProps, "slashItems" | "marks" | "slash" | "readOnly" | "format" | "placeholder">> & { ex: Set<RichCommand> };

/** What the extensions call back into. Tiptap makes them once, so they ask for the newest props each time they run. */
interface ExtensionHost {
  props: () => LiveProps;
  popup: () => Popup | null;
  setPopup: (popup: Popup | null) => void;
  announce: (message: string) => void;
  pickImage: () => void;
  codeViews: () => ViewRegistry;
}

function createExtensions(host: ExtensionHost, { userExtensions, removeExtensions, refTrigger }: { userExtensions: AnyExtension[]; removeExtensions: string[]; refTrigger: string }): AnyExtension[] {
  /* Suggestion popups, one factory for /, @, [[ and : */
  const suggest = (kind: PopupKind, char: string, items: (q: string) => PopupRow[] | Promise<PopupRow[]>, run: (editor: Editor, range: { from: number; to: number }, row: PopupRow) => void, extra: { allowSpaces?: boolean; startOfLine?: boolean; allowedPrefixes?: string[] | null } = {}) =>
    Extension.create({
      name: `richSuggest-${kind}`,
      addProseMirrorPlugins() {
        return [
          Suggestion<PopupRow, PopupRow>({
            editor: this.editor,
            pluginKey: new PluginKey(`richSuggest-${kind}`),
            char,
            allowSpaces: extra.allowSpaces ?? false,
            startOfLine: extra.startOfLine ?? false,
            allowedPrefixes: extra.allowedPrefixes === undefined ? [" "] : extra.allowedPrefixes,
            allow: ({ editor }) => editor.isEditable && (kind !== "slash" || host.props().slash) && !editor.isActive("codeBlock"),
            items: ({ query }) => items(query),
            command: ({ editor, range, props }) => run(editor, range, props),
            render: () => {
              let index = 0;
              const show = (p: { items: PopupRow[]; clientRect?: (() => DOMRect | null) | null; command: (r: PopupRow) => void; query: string }) => {
                if (!p.items.length && kind !== "mention" && kind !== "ref") return host.setPopup(null);
                index = Math.min(index, Math.max(0, p.items.length - 1));
                host.setPopup({ kind, rows: p.items, index, rect: p.clientRect?.() ?? null, pick: p.command });
              };
              return {
                onStart: (p) => {
                  index = 0;
                  show(p);
                },
                onUpdate: (p) => {
                  index = 0;
                  show(p);
                },
                onExit: () => host.setPopup(null),
                onKeyDown: ({ event }) => {
                  const cur = host.popup();
                  if (!cur || cur.kind !== kind) return false;
                  if (event.key === "Escape") {
                    host.setPopup(null);
                    return true;
                  }
                  if (!cur.rows.length) return false;
                  // The pointer may have moved it since the last key.
                  index = cur.index;
                  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    index = (index + (event.key === "ArrowDown" ? 1 : cur.rows.length - 1)) % cur.rows.length;
                    host.setPopup({ ...cur, index, byKey: true });
                    return true;
                  }
                  if (event.key === "Enter" || event.key === "Tab") {
                    cur.pick(cur.rows[index]);
                    return true;
                  }
                  return false;
                },
              };
            },
          }),
        ];
      },
    });

  const userNames = new Set(userExtensions.map((e) => e.name));
  const drop = new Set([...removeExtensions, ...userNames]);
  const kit = ["blockquote", "bold", "bulletList", "code", "codeBlock", "document", "dropcursor", "gapcursor", "hardBreak", "heading", "horizontalRule", "italic", "listItem", "listKeymap", "link", "orderedList", "paragraph", "strike", "text", "underline", "trailingNode", "undoRedo"];
  const kitOff = Object.fromEntries(kit.filter((n) => drop.has(n)).map((n) => [n, false]));
  const slashRows = (q: string): PopupRow[] => {
    const L = host.props();
    const builtIns: (RichSlashItem & { cmd?: RichCommand })[] = [
      { id: "paragraph", label: "Text", icon: I.text, order: 0, keywords: ["paragraph", "plain"], run: (e) => turnInto(e, "paragraph") },
      { id: "h1", label: "Heading 1", icon: I.h1, hint: "#", order: 10, keywords: ["title", "h1"], cmd: "block", run: (e) => turnInto(e, "h1") },
      { id: "h2", label: "Heading 2", icon: I.h2, hint: "##", order: 20, keywords: ["subtitle", "h2"], cmd: "block", run: (e) => turnInto(e, "h2") },
      { id: "h3", label: "Heading 3", icon: I.h3, hint: "###", order: 30, keywords: ["h3"], cmd: "block", run: (e) => turnInto(e, "h3") },
      { id: "bulletList", label: "Bulleted list", icon: I.bulletList, hint: "-", order: 40, keywords: ["ul", "unordered"], cmd: "bulletList", run: (e) => turnInto(e, "bulletList") },
      { id: "orderedList", label: "Numbered list", icon: I.orderedList, hint: "1.", order: 50, keywords: ["ol", "ordered"], cmd: "orderedList", run: (e) => turnInto(e, "orderedList") },
      { id: "taskList", label: "To-do list", icon: I.taskList, hint: "[ ]", order: 60, keywords: ["todo", "task", "check"], cmd: "taskList", run: (e) => turnInto(e, "taskList") },
      { id: "quote", label: "Quote", icon: I.quote, hint: ">", order: 70, keywords: ["blockquote"], cmd: "quote", run: (e) => turnInto(e, "quote") },
      { id: "codeBlock", label: "Code block", icon: I.codeBlock, hint: "```", order: 80, keywords: ["pre", "snippet"], cmd: "codeBlock", run: (e) => turnInto(e, "codeBlock") },
      { id: "table", label: "Table", icon: I.table, order: 90, keywords: ["grid", "rows"], cmd: "table", run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3 }).run() },
      { id: "image", label: "Image", icon: I.image, order: 100, keywords: ["picture", "photo"], cmd: "image", run: () => host.pickImage() },
      { id: "note", label: "Note", icon: I.note, hint: "[!NOTE]", order: 110, keywords: ["callout", "info"], cmd: "callout", run: (e) => turnInto(e, "note") },
      { id: "tip", label: "Tip", icon: I.tip, hint: "[!TIP]", order: 120, keywords: ["callout", "hint"], cmd: "callout", run: (e) => turnInto(e, "tip") },
      { id: "warning", label: "Warning", icon: I.warning, hint: "[!WARNING]", order: 130, keywords: ["callout", "caution"], cmd: "callout", run: (e) => turnInto(e, "warning") },
      { id: "divider", label: "Divider", icon: I.divider, hint: "---", order: 140, keywords: ["hr", "rule", "line"], cmd: "divider", run: (e) => e.chain().focus().setHorizontalRule().run() },
    ];
    const own = new Map(L.slashItems.map((s) => [s.id, s]));
    const all = [...builtIns.filter((b) => !own.has(b.id) && !(b.cmd && L.ex.has(b.cmd))), ...L.slashItems];
    const groups = [undefined, ...Array.from(new Set(L.slashItems.map((s) => s.group).filter(Boolean)))];
    const ql = q.toLowerCase().trim();
    const score = (s: RichSlashItem) => {
      if (!ql) return 1;
      const l = s.label.toLowerCase();
      if (l.startsWith(ql)) return 3;
      if (l.includes(ql)) return 2;
      return s.keywords?.some((k) => k.toLowerCase().startsWith(ql) || k.toLowerCase().includes(ql)) ? 1 : 0;
    };
    let list = all.filter((s) => score(s) > 0);
    if (ql) list.sort((a, b) => score(b) - score(a) || groups.indexOf(a.group) - groups.indexOf(b.group) || (a.order ?? 0) - (b.order ?? 0));
    else list = groups.flatMap((g) => list.filter((s) => s.group === g).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    return list.map((s) => ({ id: s.id, label: s.label, hint: s.hint, icon: s.icon, group: ql ? undefined : s.group, value: s }));
  };
  const searches: Partial<Record<"mention" | "ref", AbortController>> = {};
  const chipSearch = (kind: "mention" | "ref") => async (q: string): Promise<PopupRow[]> => {
    const src = host.props()[kind === "mention" ? "mentions" : "refs"];
    if (!src) return [];
    searches[kind]?.abort();
    const ac = new AbortController();
    searches[kind] = ac;
    try {
      const found = await src.search(q, ac.signal);
      if (ac.signal.aborted) return [];
      return found.slice(0, 8).map((f) => ({ id: f.id, label: f.label, description: f.description ?? f.kind, value: f }));
    } catch {
      return [];
    }
  };
  const insertChip = (type: "mention" | "ref") => (e: Editor, range: { from: number; to: number }, row: PopupRow) => {
    const it = row.value as RichChipItem;
    e.chain().focus().insertContentAt(range, [{ type: "richChip", attrs: { type, id: it.id, label: it.label, kind: it.kind ?? null, href: it.href ?? null } }, { type: "text", text: " " }]).run();
  };
  const builtIn: AnyExtension[] = [
    StarterKit.configure({ link: { openOnClick: false, autolink: true, linkOnPaste: true, protocols: ["http", "https", "mailto", "tel"], isAllowedUri: (url) => !!safeUrl(url) }, ...kitOff }),
    Markdown,
    Placeholder.configure({ placeholder: () => host.props().placeholder }),
    TaskList,
    TaskItem,
    Callout,
    Image,
    Table,
    TableRow,
    TableHeader,
    TableCell,
    TableRoles,
    TextAlign,
    EmojiShortcodes,
    CodeColour,
    AskTint,
    BlockMove.configure({ announce: (m) => host.announce(m) }),
    createChipNode(() => ({ mention: host.props().mentions as ChipFormat | undefined, ref: host.props().refs as ChipFormat | undefined })),
    Ghost.configure({ get: () => host.props().suggestion ?? null, accept: (t, k) => host.props().onAccept?.(t, k), dismiss: () => host.props().onDismiss?.() }),
    TextMarks.configure({ get: () => host.props().marks }),
    Extension.create({
      name: "richCodeViews",
      addProseMirrorPlugins: () => [
        new Plugin({
          props: { nodeViews: { codeBlock: (node, view, getPos) => new CodeView(node, view, getPos as () => number | undefined, host.codeViews()) } },
          view: () => ({
            // Only a caret that moved in, or an edit around it, opens the source: gaining or losing focus also updates
            // the view.
            update: (view, prev) => {
              const { selection } = view.state;
              if (prev.selection.eq(selection) && prev.selection.$from.parent === selection.$from.parent) return;
              for (const v of host.codeViews().instances) {
                if (v.hasCaret) v.showSource();
                else v.dom.removeAttribute("data-caret");
              }
            },
          }),
        }),
      ],
    }),
    suggest("slash", "/", slashRows, (e, range, row) => {
      e.chain().focus().deleteRange(range).run();
      (row.value as RichSlashItem).run(e);
    }, { allowedPrefixes: null }),
    suggest("mention", "@", chipSearch("mention"), insertChip("mention")),
    suggest("ref", refTrigger, chipSearch("ref"), insertChip("ref"), { allowSpaces: true, allowedPrefixes: null }),
    suggest("emoji", ":", (q) => (q.length < 1 ? [] : searchEmoji(q).map((x) => ({ id: x.code, label: `:${x.code}:`, icon: <span className="text-[15px] leading-none">{x.emoji}</span>, value: x.emoji }))), (e, range, row) => {
      e.chain().focus().insertContentAt(range, `${row.value as string}`).run();
    }),
  ];
  const keep = builtIn.filter((e) => !drop.has(e.name));
  return [...keep, ...userExtensions];
}

/* ── Component ── */

interface LinkPanel {
  mode: "link" | "image";
  from: number;
  to: number;
  value: string;
  rect: DOMRect;
}
interface LinkBar {
  href: string;
  safe: string | null;
  from: number;
  to: number;
  rect: DOMRect;
}
interface Ask {
  phase: "menu" | "working" | "answer" | "error";
  request?: RichAskRequest;
  from: number;
  to: number;
  original: string;
  answer: string;
  error?: string;
}

async function collect(result: RichAskResult, onChunk: (s: string) => void, signal: AbortSignal): Promise<string> {
  if (typeof result === "string") return result;
  if (result && typeof (result as AsyncIterable<string>)[Symbol.asyncIterator] === "function") {
    let acc = "";
    for await (const chunk of result as AsyncIterable<string>) {
      if (signal.aborted) break;
      acc += chunk;
      onChunk(acc);
    }
    return acc;
  }
  return await (result as Promise<string>);
}

const toEditorContent = (v: string | JSONContent | undefined, format: RichFormat) => {
  if (v === undefined) return { content: "", contentType: "markdown" as const };
  if (format === "json") return { content: typeof v === "string" ? (JSON.parse(v || "{}") as JSONContent) : v, contentType: "json" as const };
  if (format === "html") return { content: sanitizeHtml(typeof v === "string" ? v : ""), contentType: "html" as const };
  return { content: typeof v === "string" ? v : "", contentType: "markdown" as const };
};

// Tiptap's useEditor seeds its instance id with Math.random() while rendering, and with immediatelyRender off it has no
// editor before mount anyway. On the server it is skipped (no editor, the same HTML), so nothing random is read there;
// the choice is fixed per environment, so the hook order never changes within one.
const useClientEditor: (options: UseEditorOptions, deps?: DependencyList) => Editor | null = typeof window === "undefined" ? () => null : useEditor;

const NONE: never[] = [];
const ASK_LANGUAGES = ["English", "Spanish", "French", "German", "Japanese", "Vietnamese"];
const ASK_TONES = ["Friendly", "Formal", "Confident", "Plain"];
export function RichEditor({
  value,
  defaultValue,
  format = "markdown",
  onChange,
  toolbar = true,
  exclude = NONE,
  slash = true,
  bubble = true,
  dragHandle = true,
  onOpenLink,
  bubbleActions,
  onAsk,
  mentions,
  refs,
  extensions: userExtensions = NONE,
  removeExtensions = NONE,
  slashItems = NONE,
  renderTaskTrailing,
  onTaskModEnter,
  codeBlockViews,
  suggestion = null,
  loading = false,
  onAccept,
  onDismiss,
  marks = NONE,
  onMarkHover,
  onSelectionChange,
  askLanguages = ASK_LANGUAGES,
  askTones = ASK_TONES,
  readOnly = false,
  placeholder = "Write something, or type Markdown",
  media,
  onUploadImage,
  footer = true,
  footerStart,
  minHeight = "14rem",
  maxHeight,
  handle,
  "aria-label": ariaLabel = "Document",
  "aria-labelledby": ariaLabelledBy,
  className,
}: RichEditorProps) {
  const uid = useId();
  const listId = `${uid}-pop`;
  const hintId = `${uid}-hint`;
  const shellRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [tick, setTick] = useState(0);
  const [counts, setCounts] = useState({ words: 0, chars: 0 });
  const [popup, setPopup] = useState<Popup | null>(null);
  const [announce, setAnnounce] = useState("");
  const [focused, setFocused] = useState(false);
  const [sel, setSel] = useState<RichSelection | null>(null);
  const [linkPanel, setLinkPanel] = useState<LinkPanel | null>(null);
  const [linkBar, setLinkBar] = useState<LinkBar | null>(null);
  const [typing, setTyping] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [handlePos, setHandlePos] = useState<{ pos: number; top: number } | null>(null);
  const [handleMenu, setHandleMenu] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [rows, setRows] = useState<(RichTaskRow & { top: number; height: number })[]>([]);
  const [visibleGroups, setVisibleGroups] = useState(99);
  const askAbort = useRef<AbortController | null>(null);
  const uploads = useRef(new Set<AbortController>());
  // Leaving the editor drops the answer and the pictures that are still on their way.
  useEffect(() => {
    const running = uploads.current;
    return () => {
      askAbort.current?.abort();
      running.forEach((c) => c.abort());
    };
  }, []);
  const ex = useMemo(() => new Set(exclude), [exclude]);

  // Tiptap keeps the extensions of the first render, so what they use is read from these refs. Written in the commit,
  // above the effects that redraw the ghost text, the marks and the code views from them.
  const popupRef = useRef<Popup | null>(null);
  const live = useRef<LiveProps>({ onChange, onOpenLink, mentions, refs, slashItems, renderTaskTrailing, onTaskModEnter, codeBlockViews, suggestion, onAccept, onDismiss, marks, onMarkHover, onSelectionChange, onUploadImage, ex, slash, readOnly, format, placeholder });
  useLayoutEffect(() => {
    popupRef.current = popup;
    live.current = { onChange, onOpenLink, mentions, refs, slashItems, renderTaskTrailing, onTaskModEnter, codeBlockViews, suggestion, onAccept, onDismiss, marks, onMarkHover, onSelectionChange, onUploadImage, ex, slash, readOnly, format, placeholder };
  });
  const editorRef = useRef<Editor | null>(null);
  const actions = useRef<{ openLinkPanel: (mode: "link" | "image") => void; pickImage: () => void }>({ openLinkPanel: () => {}, pickImage: () => {} });
  const viewReg = useRef<ViewRegistry>({ views: () => live.current.codeBlockViews ?? {}, editable: () => !live.current.readOnly, instances: new Set() });
  const lastOut = useRef<string | null>(null);

  /* Open a link: it passed safeUrl; the app may route it, else a new tab with noopener. */
  const openLink = useCallback((url: string, event: MouseEvent | KeyboardEvent | React.MouseEvent | React.KeyboardEvent) => {
    const safe = safeUrl(url);
    if (!safe) return;
    const handler = live.current.onOpenLink;
    if (!handler || handler(safe, event) === false) window.open(safe, "_blank", "noopener,noreferrer");
  }, []);

  const uploadImage = async (file: File, at?: number) => {
    const up = live.current.onUploadImage;
    if (!up) return false;
    const ac = new AbortController();
    uploads.current.add(ac);
    setAnnounce(`Uploading ${file.name}`);
    try {
      const { src, alt } = await up(file, ac.signal);
      const ed = editorRef.current;
      if (ac.signal.aborted || !ed || !safeUrl(src) && !src.startsWith("blob:")) return true;
      ed.chain().focus().insertContentAt(at ?? ed.state.selection.from, { type: "image", attrs: { src, alt: alt ?? file.name.replace(/\.[^.]+$/, "") } }).run();
      setAnnounce("Image added");
    } catch (e) {
      setAnnounce(`The image did not upload: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      uploads.current.delete(ac);
    }
    return true;
  };

  // Read once, on mount (as documented); the trigger is read then too.
  // eslint-disable-next-line react-hooks/refs -- making the extensions reads no ref: they call these later, from the editor's own events
  const [extensions] = useState(() =>
    createExtensions(
      { props: () => live.current, popup: () => popupRef.current, setPopup, announce: setAnnounce, pickImage: () => actions.current.pickImage(), codeViews: () => viewReg.current },
      { userExtensions, removeExtensions, refTrigger: refs?.trigger ?? "[[" },
    ),
  );

  const emit = useCallback((ed: Editor) => {
    const markdown = ed.getMarkdown();
    const text = ed.getText({ blockSeparator: "\n\n" });
    const c = countText(text);
    setCounts(c);
    const json = ed.getJSON();
    const details: RichDetails = { markdown, html: sanitizeHtml(ed.getHTML()), json, text, ...c };
    const f = live.current.format;
    const out = f === "json" ? json : f === "html" ? details.html : markdown;
    const key = f === "json" ? JSON.stringify(json) : (out as string);
    // The first read and a trailing paragraph the editor adds are not edits.
    const first = lastOut.current === null;
    if (!first && key.trimEnd() === lastOut.current!.trimEnd()) return;
    lastOut.current = key;
    if (first) return;
    live.current.onChange?.(out, details);
  }, []);

  const initial = toEditorContent(value ?? defaultValue, format);
  const editor = useClientEditor({
    extensions,
    content: initial.content,
    contentType: initial.contentType,
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": ariaLabel,
        ...(ariaLabelledBy ? { "aria-labelledby": ariaLabelledBy } : {}),
        "aria-describedby": hintId,
        spellcheck: "true",
      },
      transformPastedHTML: (html) => sanitizeHtml(html),
      handlePaste: (view, e) => {
        const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!files.length || !live.current.onUploadImage) return false;
        files.forEach((f) => void uploadImage(f));
        return true;
      },
      handleDrop: (view, e, _slice, moved) => {
        if (moved) return false;
        const files = Array.from(e.dataTransfer?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!files.length || !live.current.onUploadImage) return false;
        const at = view.posAtCoords({ left: e.clientX, top: e.clientY })?.pos;
        files.forEach((f) => void uploadImage(f, at));
        return true;
      },
      handleClick: (view, pos, e) => {
        const chip = (e.target as HTMLElement).closest<HTMLElement>(".su-rich-chip-ref");
        if (chip && !chip.hasAttribute("data-unresolved")) {
          const node = view.state.doc.nodeAt(pos);
          if (node?.type.name === "richChip") live.current.refs?.onOpen?.({ id: node.attrs.id, label: node.attrs.label, kind: node.attrs.kind ?? undefined, href: node.attrs.href ?? undefined });
          return true;
        }
        const a = (e.target as HTMLElement).closest("a");
        if (a && (e.metaKey || e.ctrlKey || !view.editable)) {
          e.preventDefault();
          openLink(a.getAttribute("href") ?? "", e);
          return true;
        }
        return false;
      },
      handleKeyDown: (view, e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && live.current.onTaskModEnter) {
          const row = rowFromSelection(view);
          if (row && editorRef.current) {
            const r = live.current.onTaskModEnter(row, editorRef.current);
            if (r !== false) {
              e.preventDefault();
              return true;
            }
          }
        }
        if (e.key === "Enter" && e.shiftKey && view.state.selection.empty && !popupRef.current) {
          const chipNode = view.state.selection.$from.nodeAfter;
          if (chipNode?.type.name === "richChip" && chipNode.attrs.type === "ref") {
            live.current.refs?.onOpen?.({ id: chipNode.attrs.id, label: chipNode.attrs.label, kind: chipNode.attrs.kind ?? undefined });
            return true;
          }
        }
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !live.current.ex.has("link")) {
          e.preventDefault();
          actions.current.openLinkPanel("link");
          return true;
        }
        if (e.altKey && e.key === "Enter") {
          const btn = shellRef.current?.querySelector<HTMLElement>("[data-re-linkbar] button");
          if (btn) {
            e.preventDefault();
            btn.focus();
            return true;
          }
        }
        if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) setTyping(true);
        return false;
      },
    },
    onCreate: ({ editor: ed }) => {
      const c = countText(ed.getText({ blockSeparator: "\n\n" }));
      setCounts(c);
      lastOut.current = live.current.format === "json" ? JSON.stringify(ed.getJSON()) : live.current.format === "html" ? sanitizeHtml(ed.getHTML()) : ed.getMarkdown();
    },
    onUpdate: ({ editor: ed }) => emit(ed),
    onSelectionUpdate: () => setTick((t) => t + 1),
    onTransaction: () => setTick((t) => t + 1),
    onFocus: () => setFocused(true),
    onBlur: ({ event }) => {
      if (shellRef.current?.contains(event.relatedTarget as Node)) return;
      setFocused(false);
    },
  });

  /* Controlled value */
  useEffect(() => {
    if (!editor || value === undefined) return;
    const key = format === "json" ? JSON.stringify(value) : (value as string);
    if (key.trimEnd() === lastOut.current?.trimEnd()) return;
    lastOut.current = key;
    const c = toEditorContent(value, format);
    editor.commands.setContent(c.content, { contentType: c.contentType, emitUpdate: false });
    setCounts(countText(editor.getText({ blockSeparator: "\n\n" })));
  }, [editor, value, format]);
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
    viewReg.current.instances.forEach((v) => v.redraw());
  }, [editor, readOnly]);
  useEffect(() => {
    editor?.view.dispatch(editor.state.tr.setMeta(ghostKey, true));
  }, [editor, suggestion, loading]);
  const ghostNews = !editor ? "" : suggestion ? `Suggestion: ${suggestion.trim()}. Tab to accept, Escape to dismiss.` : loading ? "A suggestion is on its way." : "";
  const [ghostSaid, setGhostSaid] = useState("");
  if (ghostNews !== ghostSaid) {
    setGhostSaid(ghostNews);
    if (ghostNews) setAnnounce(ghostNews);
  }
  useEffect(() => {
    editor?.view.dispatch(editor.state.tr);
  }, [editor, placeholder]);
  const marksKeyed = JSON.stringify(marks);
  useEffect(() => {
    editor?.view.dispatch(editor.state.tr.setMeta(marksKey, true));
  }, [editor, marksKeyed]);
  useEffect(() => {
    viewReg.current.instances.forEach((v) => v.redraw());
  }, [codeBlockViews]);

  /* Selection: bubble, onSelectionChange */
  useEffect(() => {
    if (!editor) return;
    const update = () => {
      const { from, to, empty } = editor.state.selection;
      const text = empty ? "" : editor.state.doc.textBetween(from, to, "\n");
      live.current.onSelectionChange?.(text);
      setSel(empty || !text.trim() || editor.state.selection instanceof NodeSelection ? null : { text, from, to });
    };
    editor.on("selectionUpdate", update);
    return () => {
      editor.off("selectionUpdate", update);
    };
  }, [editor]);

  /* Typing hides the link bar; it comes back after a pause. */
  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => setTyping(false), 700);
    return () => clearTimeout(t);
  }, [typing, counts]);

  /* Link bar: caret in a link, or the pointer rests on one for 450ms. */
  const hoverLink = useRef<{ el: HTMLAnchorElement | null; timer?: ReturnType<typeof setTimeout>; leave?: ReturnType<typeof setTimeout> }>({ el: null });
  const barFor = useCallback((ed: Editor, a: HTMLAnchorElement | null, pos?: number): LinkBar | null => {
    let from: number;
    let to: number;
    let href: string;
    if (a) {
      const p = ed.view.posAtDOM(a, 0);
      from = p;
      to = p + (a.textContent?.length ?? 0);
      href = a.getAttribute("href") ?? "";
    } else {
      const $p = ed.state.doc.resolve(pos ?? ed.state.selection.from);
      const mark = $p.marks().find((m) => m.type.name === "link") ?? $p.nodeAfter?.marks.find((m) => m.type.name === "link");
      if (!mark) return null;
      href = mark.attrs.href;
      const start = $p.start();
      let s = $p.pos;
      let e = $p.pos;
      const parent = $p.parent;
      parent.forEach((child, off) => {
        const a0 = start + off;
        const b0 = a0 + child.nodeSize;
        if (a0 <= $p.pos && b0 >= $p.pos && mark.isInSet(child.marks)) {
          s = a0;
          e = b0;
        }
      });
      from = s;
      to = e;
    }
    const start = ed.view.coordsAtPos(from);
    const end = ed.view.coordsAtPos(to, -1);
    const rect = new DOMRect(start.left, start.top, Math.max(0, end.right - start.left), start.bottom - start.top);
    return { href, safe: safeUrl(href), from, to, rect };
  }, []);
  useEffect(() => {
    // Placed from the drawn text, so it waits for the commit.
    const ed = editorRef.current;
    if (!ed) return;
    const { empty, from } = ed.state.selection;
    if (!focused || !empty || linkPanel) {
      if (!hoverLink.current.el) setLinkBar(null);
      return;
    }
    const bar = barFor(ed, null, from);
    if (bar) setLinkBar(bar);
    else if (!hoverLink.current.el) setLinkBar(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, editor?.state.selection, focused, linkPanel]);
  const [barSaid, setBarSaid] = useState<string>();
  if (linkBar?.href !== barSaid) {
    setBarSaid(linkBar?.href);
    if (linkBar) setAnnounce(`Link: ${linkBar.href}. ${linkBar.safe ? "Alt+Enter to open it." : "It may not open."}`);
  }

  /* Mark the links that may not open. */
  useEffect(() => {
    const root = editor?.view.dom;
    if (!root) return;
    root.querySelectorAll("a").forEach((a) => {
      if (safeUrl(a.getAttribute("href") ?? "")) a.removeAttribute("data-unsafe");
      else a.setAttribute("data-unsafe", "");
    });
  });

  /* Link panel (add or edit a link, or an image address) */
  const openLinkPanel = (mode: "link" | "image") => {
    if (!editor) return;
    let { from, to } = editor.state.selection;
    let href = "";
    if (mode === "link") {
      const bar = barFor(editor, null, from);
      if (bar && from === to) ({ from, to } = bar);
      href = editor.getAttributes("link").href ?? bar?.href ?? "";
    }
    const a = editor.view.coordsAtPos(from);
    setLinkBar(null);
    setLinkPanel({ mode, from, to, value: href, rect: new DOMRect(a.left, a.top, 0, a.bottom - a.top) });
  };
  const applyLink = (v: string) => {
    if (!editor || !linkPanel) return;
    const url = safeUrl(v);
    const { from, to, mode } = linkPanel;
    setLinkPanel(null);
    if (mode === "image") {
      if (url) editor.chain().focus().insertContentAt(from, { type: "image", attrs: { src: url, alt: "" } }).run();
      return;
    }
    const c = editor.chain().focus().setTextSelection({ from, to });
    if (!v.trim()) return void c.extendMarkRange("link").unsetLink().run();
    if (!url) return setAnnounce("That address cannot be linked.");
    if (from === to) c.insertContent({ type: "text", text: v.trim(), marks: [{ type: "link", attrs: { href: url } }] }).run();
    else c.extendMarkRange("link").setLink({ href: url }).run();
  };

  const pickImage = () => {
    if (media) setMediaOpen(true);
    else if (onUploadImage) fileRef.current?.click();
    else openLinkPanel("image");
  };
  useLayoutEffect(() => {
    editorRef.current = editor;
    actions.current = { openLinkPanel, pickImage };
  });

  /* Drag handle: the top-level block under the pointer. */
  const onPointerMove = (e: React.PointerEvent) => {
    if (!editor || !dragHandle || readOnly || handleMenu || e.pointerType === "touch") return;
    const view = editor.view;
    const box = view.dom.getBoundingClientRect();
    const hit = view.posAtCoords({ left: Math.min(Math.max(e.clientX, box.left + 48), box.right - 48), top: e.clientY });
    if (!hit) return;
    const b = topBlockAt(view.state.doc, hit.inside >= 0 ? hit.inside : hit.pos);
    if (!b) return;
    const dom = view.nodeDOM(b.pos) as HTMLElement | null;
    const scroller = scrollRef.current;
    if (!dom?.getBoundingClientRect || !scroller) return;
    const r = dom.getBoundingClientRect();
    const sr = scroller.getBoundingClientRect();
    const line = parseFloat(getComputedStyle(dom).lineHeight) || 24;
    const top = r.top - sr.top + scroller.scrollTop + Math.min(line, r.height) / 2 - 12;
    setHandlePos((h) => (h?.pos === b.pos && h.top === top ? h : { pos: b.pos, top }));
  };
  const blockAction = (id: string) => {
    if (!editor || !handlePos) return;
    const b = topBlockAt(editor.state.doc, handlePos.pos + 1);
    if (!b) return;
    const view = editor.view;
    if (id === "up" || id === "down") moveBlock(view, b.pos, id === "up" ? -1 : 1, setAnnounce);
    else if (id === "duplicate") {
      view.dispatch(view.state.tr.insert(b.pos + b.node.nodeSize, b.node.copy(b.node.content)));
      setAnnounce("Block duplicated");
    } else if (id === "delete") {
      view.dispatch(view.state.tr.delete(b.pos, b.pos + b.node.nodeSize));
      setAnnounce("Block deleted");
      setHandlePos(null);
    } else if (id.startsWith("turn:")) {
      editor.chain().focus().setTextSelection(Math.min(b.pos + 1, editor.state.doc.content.size)).run();
      turnInto(editor, id.slice(5));
    }
    view.focus();
  };
  const onDragStart = (e: React.DragEvent) => {
    if (!editor || !handlePos) return;
    const view = editor.view;
    const b = topBlockAt(view.state.doc, handlePos.pos + 1);
    if (!b) return;
    const ns = NodeSelection.create(view.state.doc, b.pos);
    view.dispatch(view.state.tr.setSelection(ns));
    const slice = ns.content();
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", b.node.textContent);
    const dom = view.nodeDOM(b.pos) as HTMLElement | null;
    if (dom) {
      e.dataTransfer.setDragImage(dom, 0, 0);
      dom.style.opacity = "0.4";
      const restore = () => {
        dom.style.opacity = "";
        window.removeEventListener("dragend", restore, true);
        window.removeEventListener("drop", restore, true);
      };
      window.addEventListener("dragend", restore, true);
      window.addEventListener("drop", restore, true);
    }
    handDrag(view, slice, ns);
  };

  /* To-do rows for renderTaskTrailing */
  const hasTrailing = !!renderTaskTrailing;
  const measureRows = useCallback(() => {
    const ed = editorRef.current;
    const scroller = scrollRef.current;
    if (!ed || !scroller || !live.current.renderTaskTrailing) return setRows((r) => (r.length ? [] : r));
    const sr = scroller.getBoundingClientRect();
    const out: (RichTaskRow & { top: number; height: number })[] = [];
    const { from } = ed.state.selection;
    const has = ed.isFocused;
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name !== "taskItem") return true;
      const dom = ed.view.nodeDOM(pos) as HTMLElement | null;
      const line = dom?.querySelector(":scope > div > p") ?? dom;
      if (!line) return true;
      const r = line.getBoundingClientRect();
      const first = node.firstChild;
      out.push({
        index: out.length,
        pos,
        lineEnd: pos + 1 + (first?.nodeSize ?? 2) - 1,
        text: first?.textContent ?? "",
        checked: !!node.attrs.checked,
        depth: ed.state.doc.resolve(pos).depth,
        active: has && from > pos && from < pos + node.nodeSize,
        top: Math.round(r.top - sr.top + scroller.scrollTop),
        height: Math.round(r.height),
      });
      return true;
    });
    const key = JSON.stringify(out);
    setRows((prev) => (JSON.stringify(prev) === key ? prev : out));
  }, []);
  useLayoutEffect(() => {
    measureRows();
  }, [measureRows, editor, tick, focused, hasTrailing]);
  useEffect(() => {
    const s = scrollRef.current;
    if (!s || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measureRows());
    ro.observe(s);
    return () => ro.disconnect();
  }, [measureRows]);

  /* Toolbar groups and overflow into More, a whole group at a time */
  type Tool = { id: RichCommand; label: string; icon: ReactNode; shortcut?: string; active?: boolean; disabled?: boolean };
  const runTool = (id: string) => {
    if (id === "link") openLinkPanel("link");
    else if (id === "image") pickImage();
    else if (editor) applyTool(editor, id);
  };
  const is = (n: string, a?: Record<string, unknown>) => !!editor?.isActive(n, a);
  const can = editor?.can();
  const tools: Record<string, Tool[]> = editor
    ? {
        history: [
          { id: "undo", label: "Undo", icon: I.undo, shortcut: `${mod}Z`, disabled: !can?.undo() },
          { id: "redo", label: "Redo", icon: I.redo, shortcut: `${mod}⇧Z`, disabled: !can?.redo() },
        ],
        marks: [
          { id: "bold", label: "Bold", icon: I.bold, shortcut: `${mod}B`, active: is("bold") },
          { id: "italic", label: "Italic", icon: I.italic, shortcut: `${mod}I`, active: is("italic") },
          { id: "link", label: "Link", icon: I.link, shortcut: `${mod}K`, active: is("link") },
        ],
        marks2: [
          { id: "underline", label: "Underline", icon: I.underline, shortcut: `${mod}U`, active: is("underline") },
          { id: "strike", label: "Strikethrough", icon: I.strike, shortcut: `${mod}⇧S`, active: is("strike") },
          { id: "code", label: "Inline code", icon: I.code, shortcut: `${mod}E`, active: is("code") },
        ],
        lists: [
          { id: "bulletList", label: "Bulleted list", icon: I.bulletList, active: is("bulletList") },
          { id: "orderedList", label: "Numbered list", icon: I.orderedList, active: is("orderedList") },
          { id: "taskList", label: "To-do list", icon: I.taskList, active: is("taskList") },
        ],
        insert: [
          { id: "quote", label: "Quote", icon: I.quote, active: is("blockquote") },
          { id: "codeBlock", label: "Code block", icon: I.codeBlock, active: is("codeBlock") },
          { id: "image", label: "Image", icon: I.image },
        ],
        rule: [{ id: "divider", label: "Divider", icon: I.divider }],
      }
    : {};
  const blockNow = is("heading", { level: 1 }) ? "h1" : is("heading", { level: 2 }) ? "h2" : is("heading", { level: 3 }) ? "h3" : "paragraph";
  const alignNow = (editor?.getAttributes(is("heading") ? "heading" : "paragraph").textAlign as RichAlign | null) ?? "left";
  const inTable = is("table");
  const tableItems: MenuItem[] = inTable
    ? [
        { id: "rowBefore", label: "Row above" },
        { id: "rowAfter", label: "Row below" },
        { id: "colBefore", label: "Column left" },
        { id: "colAfter", label: "Column right" },
        { id: "header", label: "Header row", kind: "checkbox", checked: tableHasHeader(editor) },
        { id: "delRow", label: "Delete row", danger: true },
        { id: "delCol", label: "Delete column", danger: true },
        { id: "delTable", label: "Delete table", danger: true },
      ]
    : [
        { id: "t2", label: "2 × 2 table" },
        { id: "t3", label: "3 × 3 table" },
        { id: "t4", label: "4 × 3 table" },
      ];
  const runTable = (id: string) => {
    const c = editor?.chain().focus();
    if (!c) return;
    const actions: Record<string, () => boolean> = {
      rowBefore: () => c.addRowBefore().run(),
      rowAfter: () => c.addRowAfter().run(),
      colBefore: () => c.addColumnBefore().run(),
      colAfter: () => c.addColumnAfter().run(),
      header: () => c.toggleHeaderRow().run(),
      delRow: () => c.deleteRow().run(),
      delCol: () => c.deleteColumn().run(),
      delTable: () => c.deleteTable().run(),
      t2: () => c.insertTable({ rows: 2, cols: 2 }).run(),
      t3: () => c.insertTable({ rows: 3, cols: 3 }).run(),
      t4: () => c.insertTable({ rows: 4, cols: 3 }).run(),
    };
    actions[id]?.();
  };

  // Group order and their widths (28px tools, 2px gaps, 9px separators) for the overflow sum.
  const GROUPS = ["history", "block", "marks", "marks2", "lists", "insert", "table", "rule", "align"] as const;
  const shown = GROUPS.filter((g) => {
    if (g === "block") return !ex.has("block");
    if (g === "table") return !ex.has("table") && !removeExtensions.includes("table");
    if (g === "align") return !ex.has("align");
    return (tools[g] ?? []).some((t) => !ex.has(t.id));
  });
  const width = (g: string) => (g === "block" ? 120 : g === "table" ? 42 : g === "align" ? 42 : (tools[g] ?? []).filter((t) => !ex.has(t.id)).length * 30) + 13;
  useEffect(() => {
    const el = toolbarRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const fit = () => {
      const avail = el.clientWidth - 16;
      let used = 0;
      let n = 0;
      for (const g of shown) {
        const w = width(g);
        const rest = shown.slice(n + 1).length ? 40 : 0;
        if (used + w + rest > avail) break;
        used += w;
        n++;
      }
      setVisibleGroups(n);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.join(), editor]);
  const inBar = shown.slice(0, visibleGroups);
  const inMore = shown.slice(visibleGroups);
  const moreItems: MenuSection[] = inMore.map((g) => {
    if (g === "block") return { id: g, label: "Turn into", items: BLOCKS.map((b) => ({ id: `block:${b.id}`, label: b.label, icon: b.icon, kind: "radio" as const, checked: blockNow === b.id })) };
    if (g === "table") return { id: g, label: "Table", items: tableItems.map((t) => ({ ...t, id: `table:${t.id}`, icon: t.id.startsWith("t") && !inTable ? I.table : undefined })) };
    if (g === "align") return { id: g, label: "Align", items: ALIGN.map((a) => ({ id: `align:${a.id}`, label: a.label, icon: a.icon, kind: "radio" as const, checked: alignNow === a.id })) };
    return { id: g, items: (tools[g] ?? []).filter((t) => !ex.has(t.id)).map((t) => ({ id: `tool:${t.id}`, label: t.label, icon: t.icon, shortcut: t.shortcut, disabled: t.disabled, kind: t.active !== undefined ? ("checkbox" as const) : undefined, checked: t.active })) };
  });
  const onMore = (item: MenuItem) => {
    const [kind, id] = item.id.split(":");
    if (!editor) return;
    if (kind === "block") setBlock(editor, id);
    else if (kind === "table") runTable(id);
    else if (kind === "align") editor.chain().focus().setTextAlign(id as RichAlign).run();
    else runTool(id);
  };

  /* Toolbar: one tab stop, arrows inside */
  const onToolbarKey = (e: React.KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    const items = Array.from(toolbarRef.current?.querySelectorAll<HTMLElement>("[data-tool]:not(:disabled)") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    const n = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    items.forEach((el, k) => (el.tabIndex = k === n ? 0 : -1));
    items[n].focus();
  };
  useLayoutEffect(() => {
    const items = Array.from(toolbarRef.current?.querySelectorAll<HTMLElement>("[data-tool]") ?? []);
    if (!items.length || items.some((el) => el.tabIndex === 0 && !(el as HTMLButtonElement).disabled)) return;
    const first = items.find((el) => !(el as HTMLButtonElement).disabled);
    items.forEach((el) => (el.tabIndex = el === first ? 0 : -1));
  });

  /* Ask AI */
  const runAsk = async (request: RichAskRequest, from: number, to: number) => {
    if (!onAsk || !editor) return;
    askAbort.current?.abort();
    const ac = new AbortController();
    askAbort.current = ac;
    editor.view.dispatch(editor.state.tr.setMeta(askKey, { from, to }).setSelection(TextSelection.create(editor.state.doc, to)));
    setAsk({ phase: "working", request, from, to, original: request.text, answer: "" });
    setAnnounce("Asking. Stop cancels.");
    try {
      const answer = await collect(onAsk(request, ac.signal), (partial) => setAsk((a) => (a && a.phase === "working" ? { ...a, answer: partial } : a)), ac.signal);
      if (ac.signal.aborted) return;
      setAsk({ phase: "answer", request, from, to, original: request.text, answer });
      setAnnounce("The answer is ready. Accept or discard.");
    } catch (e) {
      if (ac.signal.aborted) return;
      setAsk({ phase: "error", request, from, to, original: request.text, answer: "", error: e instanceof Error ? e.message : String(e) });
    }
  };
  const endAsk = (accept: boolean) => {
    askAbort.current?.abort();
    if (editor && ask) {
      const tr = editor.state.tr.setMeta(askKey, null);
      const r = askKey.getState(editor.state) ?? ask;
      if (accept && ask.answer) tr.insertText(ask.answer, r.from, r.to);
      editor.view.dispatch(tr);
      editor.view.focus();
    }
    setAsk(null);
  };
  const askItems: MenuSection[] = [
    {
      id: "ask",
      items: [
        { id: "rewrite", label: "Rewrite" },
        { id: "shorten", label: "Shorten" },
        { id: "translate", label: "Translate", items: askLanguages.map((l) => ({ id: `translate:${l}`, label: l })) },
        { id: "tone", label: "Change tone", items: askTones.map((t) => ({ id: `tone:${t}`, label: t })) },
      ],
    },
  ];
  const onAskPick = (item: MenuItem) => {
    if (!sel || !editor) return;
    const [action, arg] = item.id.split(":") as [RichAskAction, string | undefined];
    void runAsk({ action, text: sel.text, document: editor.getMarkdown(), ...(action === "translate" ? { language: arg } : {}), ...(action === "tone" ? { tone: arg } : {}) }, sel.from, sel.to);
  };

  /* Handle (imperative) */
  const runCommand = (cmd: RichCommand) => {
    if (!editor) return;
    if (cmd === "block") return setBlock(editor, blockNow === "paragraph" ? "h2" : "paragraph");
    if (cmd === "table") return void editor.chain().focus().insertTable().run();
    if (cmd === "callout") return turnInto(editor, "note");
    if (cmd === "align") return void editor.chain().focus().setTextAlign(alignNow === "center" ? "left" : "center").run();
    runTool(cmd);
  };
  useImperativeHandle(handle, () => ({
    editor: () => editorRef.current,
    getMarkdown: () => editorRef.current?.getMarkdown() ?? "",
    getHTML: () => sanitizeHtml(editorRef.current?.getHTML() ?? ""),
    getJSON: () => editorRef.current?.getJSON() ?? { type: "doc", content: [] },
    selection: () => {
      const s = editorRef.current?.state.selection;
      return s ? { from: s.from, to: s.to, text: editorRef.current!.state.doc.textBetween(s.from, s.to, "\n") } : { from: 0, to: 0, text: "" };
    },
    insertMarkdown: (md) => void editorRef.current?.chain().focus().insertContent(md, { contentType: "markdown" } as never).run(),
    append: (md) => {
      const ed = editorRef.current;
      if (ed) ed.chain().insertContentAt(ed.state.doc.content.size, md, { contentType: "markdown" } as never).run();
    },
    run: (c) => runCommand(c),
    isActive: (c) => {
      const map: Partial<Record<RichCommand, string>> = { quote: "blockquote", table: "table", callout: "callout", image: "image" };
      return !!editorRef.current?.isActive(map[c] ?? c);
    },
    focus: () => {
      const ed = editorRef.current;
      if (!ed) return;
      ed.view.focus();
      ed.commands.focus();
    },
  }));

  /* Mark hover */
  const onMouseOver = (e: React.MouseEvent) => {
    const m = (e.target as HTMLElement).closest<HTMLElement>(".su-rich-mark");
    live.current.onMarkHover?.(m?.dataset.markId ?? null, m);
    const a = (e.target as HTMLElement).closest("a");
    const h = hoverLink.current;
    if (a === h.el) return;
    clearTimeout(h.timer);
    if (a && editor && !readOnly) {
      clearTimeout(h.leave);
      h.el = a;
      h.timer = setTimeout(() => setLinkBar(barFor(editor, a)), 450);
    } else if (h.el) {
      h.el = null;
      h.leave = setTimeout(() => {
        if (!shellRef.current?.querySelector("[data-re-linkbar]:hover, [data-re-linkbar]:focus-within")) setLinkBar((b) => (editor && focused && editor.state.selection.empty ? barFor(editor, null) : null) ?? (b && null));
      }, 250);
    }
  };

  /* Bubble placement */
  const bubbleRect = sel && editor && bubble && !readOnly && !ask && !linkPanel ? (() => {
    const a = editor.view.coordsAtPos(sel.from);
    const b = editor.view.coordsAtPos(sel.to, -1);
    return { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top) };
  })() : null;
  const bubbleTools = (["bold", "italic", "underline", "strike", "code", "link"] as const).filter((c) => !ex.has(c));
  const toolById = (id: string) => Object.values(tools).flat().find((t) => t.id === id);
  const closeBubble = () => editor?.chain().focus().setTextSelection(editor.state.selection.to).run();

  const showBar = linkBar && !typing && !linkPanel && !sel;
  const askRect = ask && editor ? (() => {
    const r = askKey.getState(editor.state) ?? ask;
    const end = editor.view.coordsAtPos(Math.min(r.to, editor.state.doc.content.size), -1);
    const start = editor.view.coordsAtPos(Math.min(r.from, editor.state.doc.content.size));
    return { left: start.left, top: end.bottom + 8 };
  })() : null;

  // Only what the person opened goes through here, so there is always a document.
  const portal = (node: ReactNode) => createPortal(node, document.body);
  const statusHint = readOnly ? "Read only" : "Markdown works: # heading, - list, [ ] to-do, > quote, ``` code";

  return (
    <div
      ref={shellRef}
      data-slot="rich-editor"
      data-readonly={readOnly ? "" : undefined}
      style={{ ["--re-min" as string]: minHeight }}
      className={cn("flex min-w-0 flex-col overflow-clip rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_13%,transparent),0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow] duration-(--su-dur-fast) has-[.ProseMirror:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]", className)}
    >
      <style href="su-rich-editor" precedence="default">
        {CSS}
      </style>
      {toolbar && !readOnly && editor && (
        <div ref={toolbarRef} role="toolbar" aria-label="Formatting" aria-controls={`${uid}-doc`} onKeyDown={onToolbarKey} className="flex h-11 flex-none items-center gap-0.5 overflow-hidden border-b border-border/70 px-2">
          {inBar.map((g, gi) => (
            <div key={g} role="group" className={cn("flex flex-none items-center gap-0.5", gi > 0 && "ml-1.5 border-l border-border/80 pl-1.5")}>
              {g === "block" ? (
                <Menu
                  aria-label="Text style"
                  role="listbox"
                  items={BLOCKS.map((b) => ({ id: b.id, label: b.label, icon: b.icon, shortcut: b.md || undefined, kind: "radio" as const, checked: blockNow === b.id }))}
                  onSelect={(it) => setBlock(editor, it.id)}
                  trigger={
                    <button type="button" data-tool aria-label={`Text style: ${BLOCKS.find((b) => b.id === blockNow)?.label}`} className={cn(TOOL, "w-28 justify-between px-2 text-[13px] font-medium text-foreground")}>
                      {BLOCKS.find((b) => b.id === blockNow)?.label}
                      <span className="text-muted-foreground">{I.chevron}</span>
                    </button>
                  }
                />
              ) : g === "table" ? (
                <Menu
                  aria-label="Table"
                  items={tableItems}
                  onSelect={(it) => runTable(it.id)}
                  trigger={
                    <button type="button" data-tool aria-label="Table" aria-pressed={inTable} className={cn(TOOL, "px-1 [&_svg:last-child]:size-3")}>
                      {I.table}
                      {I.chevron}
                    </button>
                  }
                />
              ) : g === "align" ? (
                <Menu
                  aria-label="Alignment"
                  role="listbox"
                  items={ALIGN.map((a) => ({ id: a.id, label: a.label, icon: a.icon, kind: "radio" as const, checked: alignNow === a.id }))}
                  onSelect={(it) => editor.chain().focus().setTextAlign(it.id as RichAlign).run()}
                  trigger={
                    <button type="button" data-tool aria-label={`Alignment: ${ALIGN.find((a) => a.id === alignNow)?.label}`} className={cn(TOOL, "px-1 [&_svg:last-child]:size-3")}>
                      {ALIGN.find((a) => a.id === alignNow)?.icon}
                      {I.chevron}
                    </button>
                  }
                />
              ) : (
                (tools[g] ?? [])
                  .filter((t) => !ex.has(t.id))
                  .map((t) => (
                    <button key={t.id} type="button" data-tool title={t.shortcut ? `${t.label} (${t.shortcut})` : t.label} aria-label={t.label} aria-pressed={t.active === undefined ? undefined : t.active} disabled={t.disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => runTool(t.id)} className={TOOL}>
                      {t.icon}
                    </button>
                  ))
              )}
            </div>
          ))}
          {inMore.length > 0 && (
            <div className="ml-auto flex flex-none items-center border-l border-border/80 pl-1.5">
              <Menu
                aria-label="More tools"
                align="end"
                items={moreItems}
                onSelect={onMore}
                trigger={
                  <button type="button" data-tool aria-label="More tools" className={TOOL}>
                    {I.more}
                  </button>
                }
              />
            </div>
          )}
        </div>
      )}
      <div
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
        style={{ maxHeight }}
        onPointerMove={onPointerMove}
        onPointerLeave={() => !handleMenu && setHandlePos(null)}
        onMouseOver={onMouseOver}
        onScroll={() => setTick((t) => t + 1)}
        id={`${uid}-doc`}
      >
        {/* EditorContent keys itself with Math.random() while rendering: before the editor exists, the same empty div. */}
        {editor ? <EditorContent editor={editor} /> : <div />}
        {dragHandle && !readOnly && handlePos && (
          <div className="absolute left-2 max-sm:left-0.5" style={{ top: handlePos.top }}>
            <Menu
              aria-label="Block"
              open={handleMenu}
              onOpenChange={setHandleMenu}
              items={[
                {
                  id: "turn",
                  items: [
                    {
                      id: "turn",
                      label: "Turn into",
                      items: [
                        ...BLOCKS.map((b) => ({ id: `turn:${b.id}`, label: b.label, icon: b.icon })),
                        { id: "turn:bulletList", label: "Bulleted list", icon: I.bulletList },
                        { id: "turn:orderedList", label: "Numbered list", icon: I.orderedList },
                        { id: "turn:taskList", label: "To-do list", icon: I.taskList },
                        { id: "turn:quote", label: "Quote", icon: I.quote },
                        { id: "turn:codeBlock", label: "Code block", icon: I.codeBlock },
                        { id: "turn:note", label: "Note", icon: I.note },
                      ],
                    },
                  ],
                },
                {
                  id: "move",
                  items: [
                    { id: "up", label: "Move up", shortcut: "⌥⇧↑" },
                    { id: "down", label: "Move down", shortcut: "⌥⇧↓" },
                    { id: "duplicate", label: "Duplicate" },
                  ],
                },
                { id: "del", items: [{ id: "delete", label: "Delete", danger: true }] },
              ]}
              onSelect={(it) => blockAction(it.id)}
              trigger={
                <button
                  type="button"
                  draggable
                  onDragStart={onDragStart}
                  aria-label="Drag to move, or open the block menu"
                  className="grid size-6 cursor-grab place-items-center rounded-md text-muted-foreground/70 transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing [&_svg]:size-3.5"
                >
                  {I.grip}
                </button>
              }
            />
          </div>
        )}
        {renderTaskTrailing && editor && rows.length > 0 && (
          <div aria-hidden={false} className="pointer-events-none absolute inset-x-0 top-0">
            {rows.map((row) => {
              const node = renderTaskTrailing(row, editor);
              return node ? (
                <div key={row.pos} className="pointer-events-auto absolute right-5 flex items-center" style={{ top: row.top, height: row.height }}>
                  {node}
                </div>
              ) : null;
            })}
          </div>
        )}
      </div>
      {footer && (
        <div className="flex flex-none flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/70 px-3.5 py-2 text-[12px] text-muted-foreground">
          {footerStart && <div className="flex flex-none items-center">{footerStart}</div>}
          <span id={hintId} className="min-w-0 flex-1 truncate max-sm:hidden">
            {statusHint}
          </span>
          <span className="ml-auto tabular-nums">
            {counts.words.toLocaleString("en-US")} {counts.words === 1 ? "word" : "words"} · {counts.chars.toLocaleString("en-US")} {counts.chars === 1 ? "character" : "characters"}
          </span>
        </div>
      )}
      {!footer && <span id={hintId} hidden>{statusHint}</span>}
      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) void uploadImage(f);
      }} />
      {media && (
        <MediaPicker
          {...media}
          open={mediaOpen}
          onOpenChange={setMediaOpen}
          kind="image"
          title="Insert an image"
          onPick={(a) => editor?.chain().focus().insertContent({ type: "image", attrs: { src: a.url, alt: a.alt ?? a.name } }).run()}
        />
      )}

      {/* / @ [[ : popup */}
      {popup?.rect && portal(
        <div
          id={listId}
          role="listbox"
          data-su-re-pop
          aria-label={popup.kind === "slash" ? "Blocks" : popup.kind === "emoji" ? "Emoji" : popup.kind === "mention" ? "People" : "Links"}
          style={{ position: "fixed", left: Math.min(popup.rect.left, window.innerWidth - 296), top: popup.rect.bottom + 6, zIndex: 60 }}
          className={cn(POP, "max-h-80 w-[280px] overflow-y-auto p-1 text-[13.5px]")}
        >
          {popup.rows.length === 0 && <div className="px-2.5 py-2 text-muted-foreground">{popup.kind === "mention" ? "No people found" : "Nothing found"}</div>}
          {popup.rows.map((r, i) => (
            <div key={`${r.group ?? ""}${r.id}`}>
              {r.group && r.group !== popup.rows[i - 1]?.group && <div className="mt-1 border-t border-border/60 px-2.5 pb-1 pt-2 text-[11.5px] font-medium text-muted-foreground">{r.group}</div>}
              <div
                role="option"
                id={`${uid}-opt-${i}`}
                aria-selected={i === popup.index}
                onMouseDown={(e) => {
                  e.preventDefault();
                  popup.pick(r);
                }}
                ref={i === popup.index && popup.byKey ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                // Only a pointer that moved: a list that scrolls under a resting one also sends this.
                onMouseMove={(e) => (e.movementX || e.movementY) && i !== popup.index && setPopup({ ...popup, index: i, byKey: false })}
                className={cn("flex h-9 cursor-pointer items-center gap-2.5 rounded-[8px] px-2", i === popup.index && "bg-foreground/[0.07]")}
              >
                {(r.icon || popup.kind === "slash") && <span className="grid size-6 flex-none place-items-center rounded-md text-muted-foreground [&_svg]:size-4">{r.icon}</span>}
                {popup.kind === "mention" && <span aria-hidden className="grid size-6 flex-none place-items-center rounded-full bg-foreground/[0.08] text-[10.5px] font-semibold">{r.label.split(/\s+/).map((w) => w[0]).slice(0, 2).join("")}</span>}
                <span className="min-w-0 flex-1 truncate">{r.label}</span>
                {r.description && <span className="flex-none truncate text-[12px] text-muted-foreground">{r.description}</span>}
                {r.hint && <span className="flex-none font-mono text-[11.5px] text-muted-foreground">{r.hint}</span>}
              </div>
            </div>
          ))}
        </div>,
      )}

      {/* Selection bubble */}
      {bubbleRect && editor && portal(
        <div
          role="toolbar"
          aria-label="Selection"
          data-su-re-pop
          style={{ position: "fixed", left: Math.max(8, bubbleRect.left), top: Math.max(8, bubbleRect.top - 44), zIndex: 55 }}
          className={cn(POP, "flex h-9 items-center gap-0.5 rounded-[10px] px-1")}
          onMouseDown={(e) => e.preventDefault()}
        >
          {onAsk && (
            <>
              <Menu
                aria-label="Ask AI"
                items={askItems}
                onSelect={onAskPick}
                trigger={
                  <button type="button" className={cn(TOOL, "gap-1.5 px-2 text-[13px] font-medium text-foreground")}>
                    {I.sparkle}
                    Ask AI
                  </button>
                }
              />
              <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
            </>
          )}
          {bubbleTools.map((id) => {
            const t = toolById(id)!;
            return (
              <button key={id} type="button" aria-label={t.label} title={t.label} aria-pressed={t.active} onClick={() => runTool(id)} className={TOOL}>
                {t.icon}
              </button>
            );
          })}
          {bubbleActions && sel && (
            <>
              <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
              {typeof bubbleActions === "function"
                ? bubbleActions({ selection: sel, editor, close: closeBubble })
                : bubbleActions.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      disabled={a.disabled}
                      onClick={() => {
                        a.onSelect(sel, editor);
                        closeBubble();
                      }}
                      className={cn(TOOL, "gap-1.5 px-2 text-[13px] font-medium text-foreground")}
                    >
                      {a.icon}
                      {a.label}
                    </button>
                  ))}
            </>
          )}
        </div>,
      )}

      {/* Link bar */}
      {showBar && linkBar && portal(
        <div
          data-re-linkbar
          data-su-re-pop
          style={{ position: "fixed", left: Math.max(8, linkBar.rect.left), top: Math.max(8, linkBar.rect.top - 38), zIndex: 55 }}
          className={cn(POP, "flex h-8 items-center gap-0.5 rounded-[9px] px-1 text-[12.5px]")}
          onMouseDown={(e) => e.preventDefault()}
          onMouseLeave={() => {
            if (!(editor?.isFocused && editor.state.selection.empty && barFor(editor, null))) setLinkBar(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              setLinkBar(null);
              editor?.commands.focus();
            }
          }}
        >
          <button
            type="button"
            disabled={!linkBar.safe}
            onClick={(e) => openLink(linkBar.href, e)}
            title={linkBar.href}
            className={cn("inline-flex h-6 max-w-64 items-center gap-1.5 rounded-md px-2 font-medium hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-ring disabled:text-muted-foreground disabled:line-through [&_svg]:size-3.5")}
          >
            {I.external}
            <span className="truncate">{linkBar.safe ? linkLabel(linkBar.safe) : linkBar.href}</span>
          </button>
          {!readOnly && (
            <>
              <button type="button" aria-label="Edit link" title="Edit link" onClick={() => openLinkPanel("link")} className={cn(TOOL, "h-6 min-w-6 [&_svg]:size-3.5")}>
                {I.edit}
              </button>
              <button
                type="button"
                aria-label="Remove link"
                title="Remove link"
                onClick={() => {
                  editor?.chain().focus().setTextSelection({ from: linkBar.from, to: linkBar.to }).unsetLink().setTextSelection(linkBar.to).run();
                  setLinkBar(null);
                }}
                className={cn(TOOL, "h-6 min-w-6 [&_svg]:size-3.5")}
              >
                {I.unlink}
              </button>
            </>
          )}
        </div>,
      )}

      {/* Link or image address panel */}
      {linkPanel && portal(
        <form
          data-su-re-pop
          aria-label={linkPanel.mode === "image" ? "Image address" : "Link"}
          style={{ position: "fixed", left: Math.max(8, Math.min(linkPanel.rect.left, window.innerWidth - 328)), top: linkPanel.rect.bottom + 8, zIndex: 60 }}
          className={cn(POP, "flex w-80 items-center gap-1.5 p-1.5")}
          onSubmit={(e) => {
            e.preventDefault();
            applyLink(new FormData(e.currentTarget).get("url") as string);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              setLinkPanel(null);
              editor?.commands.focus();
            }
          }}
        >
          <input
            name="url"
            autoFocus
            defaultValue={linkPanel.value}
            aria-label={linkPanel.mode === "image" ? "Image address" : "Link address"}
            placeholder={linkPanel.mode === "image" ? "https://… image address" : "Paste a link or a path"}
            onBlur={(e) => {
              if (!e.currentTarget.form?.contains(e.relatedTarget as Node)) setLinkPanel(null);
            }}
            className="h-8 min-w-0 flex-1 rounded-md bg-transparent px-2 text-[13.5px] outline-none placeholder:text-muted-foreground"
          />
          <button type="submit" className="h-7 flex-none rounded-md bg-foreground px-2.5 text-[12.5px] font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {linkPanel.mode === "image" ? "Insert" : "Apply"}
          </button>
        </form>,
      )}

      {/* Ask AI: working, answer as a word diff */}
      {ask && ask.phase !== "menu" && askRect && portal(
        <div
          role={ask.phase === "error" ? "alert" : "dialog"}
          aria-label="Ask AI"
          data-su-re-pop
          style={{ position: "fixed", left: Math.max(8, Math.min(askRect.left, window.innerWidth - 448)), top: askRect.top, zIndex: 56 }}
          className={cn(POP, "w-[min(440px,calc(100vw-16px))] p-3 text-[13.5px]")}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              endAsk(false);
            }
          }}
        >
          {ask.phase === "working" && (
            <div className="flex items-start gap-3">
              <p className="min-w-0 flex-1 leading-relaxed text-muted-foreground">{ask.answer || "Working on it…"}</p>
              <button type="button" autoFocus onClick={() => endAsk(false)} className="h-7 flex-none rounded-md px-2.5 text-[12.5px] font-medium shadow-[inset_0_0_0_1px_var(--border)] hover:bg-foreground/[0.05] focus-visible:outline-2 focus-visible:outline-ring">
                Stop
              </button>
            </div>
          )}
          {ask.phase === "error" && (
            <div className="flex items-start gap-3">
              <p className="min-w-0 flex-1 text-red-600 dark:text-red-400">{ask.error}</p>
              <button type="button" autoFocus onClick={() => ask.request && void runAsk(ask.request, ask.from, ask.to)} className="h-7 flex-none rounded-md px-2.5 text-[12.5px] font-medium shadow-[inset_0_0_0_1px_var(--border)]">
                Try again
              </button>
              <button type="button" onClick={() => endAsk(false)} className="h-7 flex-none rounded-md px-2.5 text-[12.5px] text-muted-foreground">
                Discard
              </button>
            </div>
          )}
          {ask.phase === "answer" && (
            <>
              <p className="max-h-48 overflow-y-auto leading-relaxed">
                {wordDiff(ask.original, ask.answer).map((p, i) =>
                  p.type === "same" ? (
                    <span key={i}>{p.text}</span>
                  ) : p.type === "del" ? (
                    <del key={i} className="text-red-700/80 decoration-red-500/60 dark:text-red-300/80">
                      {p.text}
                    </del>
                  ) : (
                    <ins key={i} className="rounded-sm bg-emerald-500/15 text-emerald-800 no-underline dark:text-emerald-200">
                      {p.text}
                    </ins>
                  ),
                )}
              </p>
              <div className="mt-3 flex items-center gap-1.5">
                <button type="button" autoFocus onClick={() => endAsk(true)} className="h-7 rounded-md bg-foreground px-2.5 text-[12.5px] font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  Accept
                </button>
                <button type="button" onClick={() => endAsk(false)} className="h-7 rounded-md px-2.5 text-[12.5px] font-medium shadow-[inset_0_0_0_1px_var(--border)] hover:bg-foreground/[0.05] focus-visible:outline-2 focus-visible:outline-ring">
                  Discard
                </button>
                <button type="button" onClick={() => ask.request && void runAsk(ask.request, ask.from, ask.to)} className="ml-auto h-7 rounded-md px-2.5 text-[12.5px] text-muted-foreground hover:bg-foreground/[0.05] focus-visible:outline-2 focus-visible:outline-ring">
                  Try again
                </button>
              </div>
            </>
          )}
        </div>,
      )}
    </div>
  );
}

/** Gives the dragged block to ProseMirror, which moves it on the drop. */
function handDrag(view: EditorView, slice: Slice, node: NodeSelection) {
  view.dragging = { slice, move: true, node } as never;
}

function tableHasHeader(editor: Editor | null): boolean {
  const $f = editor?.state.selection.$from;
  if (!$f) return false;
  for (let d = $f.depth; d > 0; d--) if ($f.node(d).type.name === "table") return $f.node(d).firstChild?.firstChild?.type.name === "tableHeader";
  return false;
}

/** The to-do row the browser's selection is in (so a ⌘↵ right after a click finds the clicked row). */
function rowFromSelection(view: EditorView): RichTaskRow | null {
  const ds = typeof window !== "undefined" ? window.getSelection() : null;
  let pos = view.state.selection.from;
  if (ds?.anchorNode && view.dom.contains(ds.anchorNode)) {
    try {
      pos = view.posAtDOM(ds.anchorNode, ds.anchorOffset);
    } catch {
      /* keep the editor's selection */
    }
  }
  const $p = view.state.doc.resolve(pos);
  for (let d = $p.depth; d > 0; d--) {
    const node = $p.node(d);
    if (node.type.name !== "taskItem") continue;
    const at = $p.before(d);
    let index = 0;
    view.state.doc.nodesBetween(0, at, (n, p) => {
      if (n.type.name === "taskItem" && p < at) index++;
      return true;
    });
    const first = node.firstChild;
    return { index, pos: at, lineEnd: at + 1 + (first?.nodeSize ?? 2) - 1, text: first?.textContent ?? "", checked: !!node.attrs.checked, depth: d, active: true };
  }
  return null;
}

export default RichEditor;
