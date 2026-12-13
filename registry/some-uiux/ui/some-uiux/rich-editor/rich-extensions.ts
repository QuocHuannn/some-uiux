/** The Tiptap nodes, marks and plugins Rich Editor adds to StarterKit. Built on @tiptap/core and @tiptap/pm only. */
import { Extension, InputRule, type CommandProps, Node, mergeAttributes, renderNestedMarkdownContent, wrappingInputRule, type JSONContent } from "@tiptap/react";
import { Plugin, PluginKey, Selection, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { Fragment, type Node as PMNode } from "@tiptap/pm/model";
import { addColumnAfter, addColumnBefore, addRowAfter, addRowBefore, deleteColumn, deleteRow, deleteTable, goToNextCell, tableEditing, toggleHeaderRow } from "@tiptap/pm/tables";
import { CHIP_RE, EMOJI, chipToMarkdown, safeUrl, tokenizeCode, type RichChipItem } from "./rich-editor-utils";

type Token = { type: string; raw: string; text?: string; tokens?: Token[]; [k: string]: unknown };

/* ── To-do list ── */

export const TaskList = Node.create({
  name: "taskList",
  group: "block list",
  content: "taskItem+",
  parseHTML: () => [{ tag: 'ul[data-type="taskList"]', priority: 51 }],
  renderHTML: ({ HTMLAttributes }) => ["ul", mergeAttributes(HTMLAttributes, { "data-type": "taskList" }), 0],
  parseMarkdown: (token, h) => h.createNode("taskList", {}, h.parseChildren((token as unknown as { items: Token[] }).items ?? [])),
  renderMarkdown: (node, h) => (node.content ? h.renderChildren(node.content, "\n") : ""),
  markdownTokenizer: {
    name: "taskList",
    level: "block",
    start: (src) => src.match(/^\s*[-+*]\s+\[([ xX])\]\s/m)?.index ?? -1,
    tokenize(src, _tokens, lexer) {
      const m = /^(?:[ \t]*[-+*][ \t]+\[[ xX]\](?:[ \t][^\n]*)?(?:\n|$))+/.exec(src);
      if (!m) return undefined;
      const items = m[0]
        .split("\n")
        .filter((l) => l.trim())
        .map((line) => {
          const p = /^([ \t]*)[-+*][ \t]+\[([ xX])\][ \t]?(.*)$/.exec(line)!;
          return { type: "taskItem", raw: line, text: p[3], checked: p[2].toLowerCase() === "x", tokens: lexer.inlineTokens(p[3]) };
        });
      return { type: "taskList", raw: m[0], items } as never;
    },
  },
  addInputRules() {
    return [
      wrappingInputRule({ find: /^\s*\[([ xX]?)\]\s$/, type: this.type }),
    ];
  },
  addKeyboardShortcuts() {
    return { "Mod-Shift-9": () => this.editor.commands.toggleList("taskList", "taskItem") };
  },
});

export const TaskItem = Node.create({
  name: "taskItem",
  content: "paragraph block*",
  defining: true,
  addAttributes: () => ({
    checked: {
      default: false,
      keepOnSplit: false,
      parseHTML: (el) => el.getAttribute("data-checked") === "true" || el.getAttribute("data-checked") === "",
      renderHTML: (a) => ({ "data-checked": a.checked ? "true" : "false" }),
    },
  }),
  parseHTML: () => [{ tag: 'li[data-type="taskItem"]', priority: 51, contentElement: (el) => (el as HTMLElement).querySelector("div") ?? el }],
  renderHTML: ({ node, HTMLAttributes }) => [
    "li",
    mergeAttributes(HTMLAttributes, { "data-type": "taskItem" }),
    ["label", { contenteditable: "false" }, ["input", { type: "checkbox", checked: node.attrs.checked ? "checked" : null, "aria-label": `Task item checkbox for ${node.textContent || "empty task item"}` }]],
    ["div", 0],
  ],
  parseMarkdown: (token, h) => {
    const t = token as unknown as { tokens?: Token[]; checked?: boolean };
    return h.createNode("taskItem", { checked: !!t.checked }, [h.createNode("paragraph", {}, t.tokens?.length ? h.parseInline(t.tokens as never) : [])]);
  },
  renderMarkdown: (node, h) => renderNestedMarkdownContent(node, h, `- [${node.attrs?.checked ? "x" : " "}] `, undefined, { indentMainContent: true } as never),
  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.commands.splitListItem(this.name),
      "Shift-Tab": () => this.editor.commands.liftListItem(this.name),
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      const li = document.createElement("li");
      li.dataset.type = "taskItem";
      const label = document.createElement("label");
      label.contentEditable = "false";
      const box = document.createElement("input");
      box.type = "checkbox";
      const content = document.createElement("div");
      label.append(box);
      li.append(label, content);
      const sync = (n: PMNode) => {
        li.dataset.checked = String(n.attrs.checked);
        box.checked = n.attrs.checked;
        box.setAttribute("aria-label", `Task item checkbox for ${n.textContent || "empty task item"}`);
        box.disabled = !editor.isEditable;
      };
      sync(node);
      box.addEventListener("mousedown", (e) => e.preventDefault());
      box.addEventListener("change", () => {
        const pos = typeof getPos === "function" ? getPos() : undefined;
        if (!editor.isEditable || pos === undefined) {
          box.checked = !box.checked;
          return;
        }
        editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, "checked", box.checked));
      });
      return {
        dom: li,
        contentDOM: content,
        update: (n) => {
          if (n.type.name !== "taskItem") return false;
          sync(n);
          return true;
        },
        ignoreMutation: (m) => label.contains(m.target as globalThis.Node),
      };
    };
  },
});

/* ── Callouts: GitHub alerts in and out (> [!NOTE], [!TIP], [!WARNING]) ── */

export type CalloutKind = "note" | "tip" | "warning";
const CALLOUT_LABEL: Record<CalloutKind, string> = { note: "Note", tip: "Tip", warning: "Warning" };
const SVG = "http://www.w3.org/2000/svg";
const CALLOUT_ICON: Record<CalloutKind, string> = {
  note: "M8 7.25v3.5M8 5.1v.05M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z",
  tip: "M6.25 12.5h3.5M6.75 14.25h2.5M8 1.75a4.25 4.25 0 0 0-2.4 7.76c.4.28.65.72.65 1.2v.04h3.5v-.04c0-.48.25-.92.65-1.2A4.25 4.25 0 0 0 8 1.75Z",
  warning: "M8 6v3M8 11.1v.05M7.1 2.6 1.9 11.6a1.04 1.04 0 0 0 .9 1.56h10.4a1.04 1.04 0 0 0 .9-1.56L8.9 2.6a1.04 1.04 0 0 0-1.8 0Z",
};

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes: () => ({ kind: { default: "note", parseHTML: (el) => el.getAttribute("data-callout") ?? "note" } }),
  parseHTML: () => [{ tag: "div[data-callout]", contentElement: (el) => (el as HTMLElement).querySelector(".su-callout-body") ?? el }],
  renderHTML: ({ node, HTMLAttributes }) => {
    const kind = (node.attrs.kind in CALLOUT_LABEL ? node.attrs.kind : "note") as CalloutKind;
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-callout": kind, class: "su-callout", role: "note", "aria-label": CALLOUT_LABEL[kind] }),
      [
        "div",
        { class: "su-callout-title", contenteditable: "false" },
        [`${SVG} svg`, { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, [`${SVG} path`, { d: CALLOUT_ICON[kind] }]],
        ["span", {}, CALLOUT_LABEL[kind]],
      ],
      ["div", { class: "su-callout-body" }, 0],
    ];
  },
  markdownTokenName: "callout",
  markdownTokenizer: {
    name: "callout",
    level: "block",
    start: (src) => src.match(/^ {0,3}>\s*\[!(?:NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]/im)?.index ?? -1,
    tokenize(src, _tokens, lexer) {
      const m = /^ {0,3}>\s*\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\][ \t]*(?:\n|$)((?: {0,3}>[^\n]*(?:\n|$))*)/i.exec(src);
      if (!m) return undefined;
      const inner = m[2].replace(/^ {0,3}> ?/gm, "");
      const raw = m[1].toUpperCase();
      const kind = raw === "TIP" ? "tip" : raw === "WARNING" || raw === "CAUTION" ? "warning" : "note";
      return { type: "callout", raw: m[0], kind, tokens: lexer.blockTokens(inner) } as never;
    },
  },
  parseMarkdown: (token, h) => {
    const t = token as unknown as { kind: string; tokens: Token[] };
    const content = h.parseChildren(t.tokens as never);
    return h.createNode("callout", { kind: t.kind }, content.length ? content : [h.createNode("paragraph", {}, [])]);
  },
  renderMarkdown: (node, h) => {
    const body = h.renderChildren(node.content ?? [], "\n\n").replace(/\n+$/, "");
    return `> [!${String(node.attrs?.kind ?? "note").toUpperCase()}]\n${body
      .split("\n")
      .map((l) => (l ? `> ${l}` : ">"))
      .join("\n")}`;
  },
});

/* ── Images ── */

export const Image = Node.create({
  name: "image",
  group: "inline",
  inline: true,
  draggable: true,
  atom: true,
  addAttributes: () => ({ src: { default: null }, alt: { default: "" }, title: { default: null } }),
  parseHTML: () => [{ tag: "img[src]", getAttrs: (el) => (safeUrl((el as HTMLElement).getAttribute("src") ?? "") || /^blob:/.test((el as HTMLElement).getAttribute("src") ?? "") ? null : false) }],
  renderHTML: ({ HTMLAttributes }) => ["img", mergeAttributes(HTMLAttributes, { class: "su-rich-img", loading: "lazy", draggable: "true" })],
  renderText: ({ node }) => (node.attrs.alt ? `[${node.attrs.alt}]` : ""),
  markdownTokenName: "image",
  parseMarkdown: (token, h) => {
    const t = token as unknown as { href: string; text: string; title?: string | null };
    const src = safeUrl(t.href ?? "");
    return src ? h.createNode("image", { src, alt: t.text ?? "", title: t.title ?? null }) : h.createTextNode(t.text ?? "");
  },
  renderMarkdown: (node) => `![${String(node.attrs?.alt ?? "").replace(/[[\]]/g, "")}](${node.attrs?.src ?? ""}${node.attrs?.title ? ` "${node.attrs.title}"` : ""})`,
});

/* ── Tables (prosemirror-tables) ── */

const cellAttrs = () => ({ colspan: { default: 1 }, rowspan: { default: 1 }, colwidth: { default: null } });
export const TableCell = Node.create({
  name: "tableCell",
  content: "block+",
  isolating: true,
  addAttributes: cellAttrs,
  parseHTML: () => [{ tag: "td" }],
  renderHTML: ({ HTMLAttributes }) => ["td", HTMLAttributes, 0],
});
export const TableHeader = Node.create({
  name: "tableHeader",
  content: "block+",
  isolating: true,
  addAttributes: cellAttrs,
  parseHTML: () => [{ tag: "th" }],
  renderHTML: ({ HTMLAttributes }) => ["th", HTMLAttributes, 0],
});
export const TableRow = Node.create({
  name: "tableRow",
  content: "(tableCell | tableHeader)*",
  parseHTML: () => [{ tag: "tr" }],
  renderHTML: ({ HTMLAttributes }) => ["tr", HTMLAttributes, 0],
});

const cellText = (cell: JSONContent, h: { renderChildren: (n: JSONContent[], s?: string) => string }) =>
  h.renderChildren(cell.content ?? [], " ").replace(/\n+/g, " ").replace(/\|/g, "\\|").trim();

export const Table = Node.create({
  name: "table",
  group: "block",
  content: "tableRow+",
  isolating: true,
  parseHTML: () => [{ tag: "table" }],
  renderHTML: ({ HTMLAttributes }) => ["div", { class: "su-rich-table" }, ["table", HTMLAttributes, ["tbody", 0]]],
  markdownTokenName: "table",
  parseMarkdown: (token, h) => {
    const t = token as unknown as { header: { tokens: Token[] }[]; rows: { tokens: Token[] }[][] };
    const cell = (type: string, c: { tokens: Token[] }) => h.createNode(type, {}, [h.createNode("paragraph", {}, h.parseInline(c.tokens as never))]);
    return h.createNode("table", {}, [
      h.createNode("tableRow", {}, t.header.map((c) => cell("tableHeader", c))),
      ...t.rows.map((r) => h.createNode("tableRow", {}, r.map((c) => cell("tableCell", c)))),
    ]);
  },
  renderMarkdown: (node, h) => {
    const rows = (node.content ?? []) as JSONContent[];
    if (!rows.length) return "";
    const lines = rows.map((r) => `| ${(r.content ?? []).map((c) => cellText(c, h) || " ").join(" | ")} |`);
    const cols = rows[0].content?.length ?? 1;
    lines.splice(1, 0, `| ${Array.from({ length: cols }, () => "---").join(" | ")} |`);
    return lines.join("\n");
  },
  addCommands() {
    return {
      insertTable:
        ({ rows = 3, cols = 3 }: { rows?: number; cols?: number } = {}) =>
        ({ tr, dispatch, editor }: CommandProps) => {
          const s = editor.schema;
          const para = () => s.nodes.paragraph.create();
          const row = (header: boolean) => s.nodes.tableRow.create(null, Array.from({ length: cols }, () => (header ? s.nodes.tableHeader : s.nodes.tableCell).create(null, para())));
          const table = s.nodes.table.create(null, [row(true), ...Array.from({ length: rows - 1 }, () => row(false))]);
          if (dispatch) {
            const at = tr.selection.from;
            tr.replaceSelectionWith(table).scrollIntoView();
            const inside = tr.doc.resolve(Math.min(at + 4, tr.doc.content.size));
            tr.setSelection(TextSelection.near(inside));
          }
          return true;
        },
      addRowAfter: () => ({ state, dispatch }: CommandProps) => addRowAfter(state, dispatch),
      addRowBefore: () => ({ state, dispatch }: CommandProps) => addRowBefore(state, dispatch),
      addColumnAfter: () => ({ state, dispatch }: CommandProps) => addColumnAfter(state, dispatch),
      addColumnBefore: () => ({ state, dispatch }: CommandProps) => addColumnBefore(state, dispatch),
      deleteRow: () => ({ state, dispatch }: CommandProps) => deleteRow(state, dispatch),
      deleteColumn: () => ({ state, dispatch }: CommandProps) => deleteColumn(state, dispatch),
      deleteTable: () => ({ state, dispatch }: CommandProps) => deleteTable(state, dispatch),
      toggleHeaderRow: () => ({ state, dispatch }: CommandProps) => toggleHeaderRow(state, dispatch),
    } as never;
  },
  addKeyboardShortcuts() {
    return {
      Tab: () => goToNextCell(1)(this.editor.state, this.editor.view.dispatch) || (this.editor.isActive("table") && (this.editor.commands as unknown as { addRowAfter: () => boolean }).addRowAfter() && goToNextCell(1)(this.editor.state, this.editor.view.dispatch)),
      "Shift-Tab": () => goToNextCell(-1)(this.editor.state, this.editor.view.dispatch),
    };
  },
  addProseMirrorPlugins: () => [tableEditing({ allowTableNodeSelection: true })],
});

/** prosemirror-tables finds its nodes by `tableRole` on the schema spec. */
const TABLE_ROLES: Record<string, string> = { table: "table", tableRow: "row", tableCell: "cell", tableHeader: "header_cell" };
export const TableRoles = Extension.create({
  name: "tableRoles",
  extendNodeSchema: (ext) => (TABLE_ROLES[ext.name] ? { tableRole: TABLE_ROLES[ext.name] } : {}),
});
declare module "@tiptap/react" {
  interface Commands<ReturnType> {
    richTable: {
      insertTable: (o?: { rows?: number; cols?: number }) => ReturnType;
      addRowAfter: () => ReturnType;
      addRowBefore: () => ReturnType;
      addColumnAfter: () => ReturnType;
      addColumnBefore: () => ReturnType;
      deleteRow: () => ReturnType;
      deleteColumn: () => ReturnType;
      deleteTable: () => ReturnType;
      toggleHeaderRow: () => ReturnType;
    };
  }
}

/* ── Text alignment, kept in HTML and JSON (Markdown has none) ── */

export type RichAlign = "left" | "center" | "right" | "justify";
export const TextAlign = Extension.create({
  name: "textAlign",
  addGlobalAttributes: () => [
    {
      types: ["paragraph", "heading"],
      attributes: {
        textAlign: {
          default: null,
          parseHTML: (el) => (["center", "right", "justify"].includes(el.style.textAlign) ? el.style.textAlign : null),
          renderHTML: (a) => (a.textAlign ? { style: `text-align: ${a.textAlign}` } : {}),
        },
      },
    },
  ],
  addCommands() {
    return {
      setTextAlign:
        (align: RichAlign) =>
        ({ commands }: CommandProps) =>
          ["paragraph", "heading"].map((t) => commands.updateAttributes(t, { textAlign: align === "left" ? null : align })).some(Boolean),
    } as never;
  },
  addKeyboardShortcuts() {
    const set = (a: RichAlign) => () => (this.editor.commands as unknown as { setTextAlign: (a: RichAlign) => boolean }).setTextAlign(a);
    return { "Mod-Shift-l": set("left"), "Mod-Shift-e": set("center"), "Mod-Shift-r": set("right"), "Mod-Shift-j": set("justify") };
  },
});
declare module "@tiptap/react" {
  interface Commands<ReturnType> {
    richAlign: { setTextAlign: (align: RichAlign) => ReturnType };
  }
}

/* ── :shortcode: to emoji as you type ── */

export const EmojiShortcodes = Extension.create({
  name: "emojiShortcodes",
  addInputRules: () => [
    new InputRule({
      find: /:([a-z0-9_+-]{1,32}):$/,
      handler: ({ state, range, match }) => {
        const e = EMOJI[match[1]];
        if (!e) return null;
        state.tr.insertText(e, range.from, range.to);
      },
    }),
  ],
});

/* ── Move blocks with Alt+Shift+arrows ── */

/** The top-level block around a position: its start and node. */
export function topBlockAt(doc: PMNode, pos: number): { pos: number; node: PMNode; index: number } | null {
  const $p = doc.resolve(Math.max(0, Math.min(pos, doc.content.size)));
  const index = $p.depth ? $p.index(0) : Math.min($p.index(0), doc.childCount - 1);
  if (index < 0 || index >= doc.childCount) return null;
  let start = 0;
  for (let i = 0; i < index; i++) start += doc.child(i).nodeSize;
  return { pos: start, node: doc.child(index), index };
}

export function moveBlock(view: EditorView, blockPos: number, dir: -1 | 1, announce?: (msg: string) => void): boolean {
  const { state } = view;
  const b = topBlockAt(state.doc, blockPos + 1);
  if (!b) return false;
  const target = b.index + dir;
  if (target < 0 || target >= state.doc.childCount) return false;
  const other = state.doc.child(target);
  const sel = state.selection;
  const offset = sel.from - b.pos;
  const tr = state.tr;
  if (dir === -1) {
    const otherPos = b.pos - other.nodeSize;
    tr.replaceWith(otherPos, b.pos + b.node.nodeSize, Fragment.from([b.node, other]));
    tr.setSelection(Selection.near(tr.doc.resolve(Math.max(1, otherPos + offset))));
  } else {
    tr.replaceWith(b.pos, b.pos + b.node.nodeSize + other.nodeSize, Fragment.from([other, b.node]));
    tr.setSelection(Selection.near(tr.doc.resolve(Math.min(tr.doc.content.size, b.pos + other.nodeSize + offset))));
  }
  view.dispatch(tr.scrollIntoView());
  announce?.(`Moved ${dir === -1 ? "up" : "down"} to position ${target + 1} of ${state.doc.childCount}`);
  return true;
}

export const BlockMove = Extension.create<{ announce: (m: string) => void }>({
  name: "blockMove",
  addOptions: () => ({ announce: () => {} }),
  addKeyboardShortcuts() {
    return {
      "Alt-Shift-ArrowUp": () => moveBlock(this.editor.view, topBlockAt(this.editor.state.doc, this.editor.state.selection.from)?.pos ?? 0, -1, this.options.announce),
      "Alt-Shift-ArrowDown": () => moveBlock(this.editor.view, topBlockAt(this.editor.state.doc, this.editor.state.selection.from)?.pos ?? 0, 1, this.options.announce),
    };
  },
});

/* ── Code colour ── */

const codeKey = new PluginKey("richCodeColour");
export const CodeColour = Extension.create({
  name: "richCodeColour",
  addProseMirrorPlugins: () => [
    new Plugin({
      key: codeKey,
      state: {
        init: (_c, s) => colour(s.doc),
        apply: (tr, old) => (tr.docChanged ? colour(tr.doc) : old),
      },
      props: { decorations: (s) => codeKey.getState(s) },
    }),
  ],
});
function colour(doc: PMNode): DecorationSet {
  const out: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== "codeBlock") return true;
    for (const t of tokenizeCode(node.textContent, node.attrs.language ?? "")) out.push(Decoration.inline(pos + 1 + t.from, pos + 1 + t.to, { class: `su-tok-${t.kind}` }));
    return false;
  });
  return DecorationSet.create(doc, out);
}

/* ── Ghost text and text marks (as in Prompt Editor) ── */

export interface TextMarkSpec {
  id: string;
  /** The exact text to underline; every occurrence. */
  text: string;
  /** "long" draws amber, "repeat" red, anything else muted. */
  kind?: string;
  /** Read out and shown on hover. */
  title?: string;
}
const nextWord = (ghost: string) => (ghost.match(/^\s*(?:[\p{L}\p{N}_'-]+|[^\s\p{L}\p{N}_]+)\s?/u) ?? ghost.match(/^\s+/))?.[0] ?? ghost;

export const ghostKey = new PluginKey("richGhost");
export const Ghost = Extension.create<{ get: () => string | null; accept: (t: string, k: "all" | "word") => void; dismiss: () => void }>({
  name: "richGhost",
  addOptions: () => ({ get: () => null, accept: () => {}, dismiss: () => {} }),
  addProseMirrorPlugins() {
    const o = this.options;
    return [
      new Plugin({
        key: ghostKey,
        props: {
          decorations(state) {
            const g = o.get();
            if (!g || !state.selection.empty) return null;
            return DecorationSet.create(state.doc, [
              Decoration.widget(
                state.selection.from,
                () => {
                  const el = document.createElement("span");
                  el.className = "su-rich-ghost";
                  el.setAttribute("aria-hidden", "true");
                  el.textContent = g;
                  return el;
                },
                { side: 1, key: `ghost:${g}` },
              ),
            ]);
          },
          handleKeyDown(view, e) {
            const g = o.get();
            if (!g || !view.state.selection.empty || !view.editable) return false;
            if (e.key === "Tab" && !e.shiftKey) {
              view.dispatch(view.state.tr.insertText(g));
              o.accept(g, "all");
              return true;
            }
            if ((e.metaKey || e.ctrlKey) && e.key === "ArrowRight") {
              const w = nextWord(g);
              view.dispatch(view.state.tr.insertText(w));
              o.accept(w, "word");
              return true;
            }
            if (e.key === "Escape") {
              o.dismiss();
              return true;
            }
            return false;
          },
        },
      }),
    ];
  },
});

export const marksKey = new PluginKey("richMarks");
export const TextMarks = Extension.create<{ get: () => TextMarkSpec[] }>({
  name: "richMarks",
  addOptions: () => ({ get: () => [] }),
  addProseMirrorPlugins() {
    const get = this.options.get;
    return [
      new Plugin({
        key: marksKey,
        props: {
          decorations(state) {
            const marks = get();
            if (!marks.length) return null;
            const out: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (!node.isText || !node.text) return true;
              for (const m of marks) {
                if (!m.text) continue;
                let i = node.text.indexOf(m.text);
                while (i >= 0) {
                  out.push(Decoration.inline(pos + i, pos + i + m.text.length, { class: "su-rich-mark", "data-kind": m.kind ?? "", "data-mark-id": m.id, title: m.title ?? "" }));
                  i = node.text.indexOf(m.text, i + m.text.length);
                }
              }
              return false;
            });
            return DecorationSet.create(state.doc, out);
          },
        },
      }),
    ];
  },
});

/* ── Mention and ref chips ── */

export interface ChipParse {
  /** Matched at the start of the text that is left. */
  pattern: RegExp;
  /** Turns the match into an item; null keeps the chip unresolved. */
  toItem: (m: RegExpExecArray) => RichChipItem | null;
}
export interface ChipFormat {
  serialize?: (item: RichChipItem) => string;
  parse?: ChipParse;
}

/**
 * One inline atom for @mentions and [[refs]]. A chip read from Markdown keeps its raw text and saves it byte for byte.
 * The node is made per editor, so each editor keeps its own format.
 */
export function createChipNode(get: () => { mention?: ChipFormat; ref?: ChipFormat }) {
  const sticky = (re: RegExp) => new RegExp(re.source, re.flags.replace(/[gy]/g, "") + "y");
  const match = (src: string) => {
    const f = get();
    for (const type of ["mention", "ref"] as const) {
      const p = f[type]?.parse;
      if (!p) continue;
      const re = sticky(p.pattern);
      const m = re.exec(src);
      if (m) {
        const item = p.toItem(m);
        return { type, raw: m[0], item: item ?? { id: m[0], label: m[0] }, unresolved: !item };
      }
    }
    const m = CHIP_RE.exec(src);
    if (!m) return null;
    return { type: m[1] as "mention" | "ref", raw: m[0], item: { id: m[2], label: m[3], kind: m[4], href: m[5] }, unresolved: false };
  };
  const firstIndex = (src: string) => {
    const f = get();
    const idx = [src.search(/\[(?:mention|ref) /)];
    for (const type of ["mention", "ref"] as const) {
      const p = f[type]?.parse;
      if (p) idx.push(src.search(new RegExp(p.pattern.source, p.pattern.flags.replace(/[gy]/g, ""))));
    }
    const ok = idx.filter((i) => i >= 0);
    return ok.length ? Math.min(...ok) : -1;
  };
  return Node.create({
    name: "richChip",
    group: "inline",
    inline: true,
    atom: true,
    selectable: true,
    addAttributes: () => ({
      type: { default: "mention" },
      id: { default: "" },
      label: { default: "" },
      kind: { default: null },
      href: { default: null },
      raw: { default: null },
      unresolved: { default: false },
    }),
    parseHTML: () => [
      {
        tag: "span[data-mention], span[data-ref]",
        getAttrs: (el) => {
          const e = el as HTMLElement;
          const type = e.hasAttribute("data-mention") ? "mention" : "ref";
          return { type, id: e.getAttribute(`data-${type}`), label: e.getAttribute("data-label") ?? e.textContent, kind: e.getAttribute("data-kind"), href: e.getAttribute("data-href"), raw: e.getAttribute("data-raw") };
        },
      },
    ],
    renderHTML: ({ node }) => {
      const a = node.attrs;
      const attrs: Record<string, string | null> = {
        [`data-${a.type}`]: a.id,
        "data-label": a.label,
        "data-kind": a.kind,
        "data-href": a.href,
        "data-raw": a.raw,
        "data-unresolved": a.unresolved ? "" : null,
        class: `su-rich-chip su-rich-chip-${a.type}`,
        contenteditable: "false",
      };
      if (a.type === "mention") return ["span", attrs, `@${a.label}`];
      if (a.unresolved) return ["span", { ...attrs, title: "Not found" }, a.label];
      return ["span", attrs, ...(a.kind ? [["span", { class: "su-rich-chip-kind" }, a.kind] as const] : []), ["span", { class: "su-rich-chip-label" }, a.label]] as never;
    },
    renderText: ({ node }) => (node.attrs.type === "mention" ? `@${node.attrs.label}` : node.attrs.label),
    markdownTokenName: "richChip",
    markdownTokenizer: {
      name: "richChip",
      level: "inline",
      start: (src) => firstIndex(src),
      tokenize(src) {
        const m = match(src);
        return m ? ({ type: "richChip", raw: m.raw, chip: m } as never) : undefined;
      },
    },
    parseMarkdown: (token) => {
      const c = (token as unknown as { chip: NonNullable<ReturnType<typeof match>> }).chip;
      return { type: "richChip", attrs: { type: c.type, ...c.item, raw: c.raw, unresolved: c.unresolved } };
    },
    renderMarkdown: (node) => {
      const a = node.attrs ?? {};
      if (a.raw) return a.raw;
      const f = get()[a.type as "mention" | "ref"];
      const item: RichChipItem = { id: a.id, label: a.label, kind: a.kind ?? undefined, href: a.href ?? undefined };
      return f?.serialize ? f.serialize(item) : chipToMarkdown(a.type, item);
    },
  });
}
