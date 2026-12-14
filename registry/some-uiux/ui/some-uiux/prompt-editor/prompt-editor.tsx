"use client";
/** @registry name="prompt-editor" type="ui" title="Prompt Editor" description="A prompt field that knows what a prompt is made of: {{variables}} as chips with autocomplete, a suggestion as ghost text for Tab, and a token count against the context limit." */

import { EditorContent, Extension, Node, nodeInputRule, useEditor, type Editor, type UseEditorOptions } from "@tiptap/react";
import { Markdown } from "@tiptap/markdown";
import { Plugin, PluginKey, Selection } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import Placeholder from "@tiptap/extension-placeholder";
import { Suggestion } from "@tiptap/suggestion";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type DependencyList } from "react";
import { createPortal } from "react-dom";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { cn } from "@/lib/some-uiux/utils";
import { estimateTokens, formatNumber, sanitizeHtml, tokenLevel, variablesIn } from "./prompt-editor-utils";

export interface PromptDetails {
  /** The text, with each chip as {{name}}. */
  text: string;
  /** Sanitized html: prose, lists, code, links and the chip. */
  html: string;
  /** Estimated tokens (about four characters each). */
  tokens: number;
  /** The distinct variable names used. */
  variables: string[];
}
export type AcceptKind = "all" | "word";

export interface PromptEditorProps {
  value?: string;
  defaultValue?: string;
  onChange?: (markdown: string, details: PromptDetails) => void;
  /** The names you define. {{ lists them; a name outside the list gets an amber chip and a title. */
  variables?: string[];
  /** Tokens the model accepts. The counter shows what is left, amber from 80% and red past the limit. */
  contextLimit?: number;
  /** A continuation shown as ghost text at the end of the prompt. */
  suggestion?: string | null;
  loading?: boolean;
  /** Tab takes all of the ghost, Ctrl or Cmd and Right takes a word. */
  onAccept?: (text: string, kind: AcceptKind) => void;
  /** Escape drops the ghost. */
  onDismiss?: () => void;
  readOnly?: boolean;
  placeholder?: string;
  /** Height of the writing area. Default "8rem". */
  minHeight?: string;
  /** The writing area scrolls past this. Default "24rem". */
  maxHeight?: string;
  /** The strip with the hint and the counter. Default true. */
  footer?: boolean;
  /** The accessible name of the textbox. Default "Prompt". */
  label?: string;
  className?: string;
}

/* ── Ghost text: the rest of a suggestion, shown at the end of the prompt ── */

const nextWord = (ghost: string) => (ghost.match(/^\s*(?:[\p{L}\p{N}_'-]+|[^\s\p{L}\p{N}_]+)\s?/u) ?? ghost.match(/^\s+/))?.[0] ?? ghost;
const remainingGhost = (anchor: string, suggestion: string, value: string): string | null => {
  const full = anchor + suggestion;
  if (!suggestion || value.length < anchor.length || !full.startsWith(value)) return null;
  return full.slice(value.length) || null;
};

interface GhostOptions {
  get: () => string | null;
  accept: (text: string, kind: AcceptKind) => void;
  dismiss: () => void;
}
const ghostKey = new PluginKey("promptGhost");
const Ghost = Extension.create<GhostOptions>({
  name: "promptGhost",
  addOptions: () => ({ get: () => null, accept: () => {}, dismiss: () => {} }),
  addProseMirrorPlugins() {
    const o = this.options;
    const atEnd = (state: { selection: Selection; doc: Parameters<typeof Selection.atEnd>[0] }) => state.selection.empty && state.selection.from === Selection.atEnd(state.doc).from;
    return [
      new Plugin({
        key: ghostKey,
        props: {
          decorations(state) {
            const g = o.get();
            if (!g || !atEnd(state)) return null;
            const pos = state.selection.from;
            return DecorationSet.create(state.doc, [
              Decoration.widget(
                pos,
                () => {
                  const el = document.createElement("span");
                  el.className = "su-prompt-ghost";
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
            if (!g || !atEnd(view.state) || !view.editable) return false;
            if (e.key === "Tab" && !e.shiftKey) {
              e.preventDefault();
              view.dispatch(view.state.tr.insertText(g));
              o.accept(g, "all");
              return true;
            }
            if ((e.metaKey || e.ctrlKey) && e.key === "ArrowRight") {
              e.preventDefault();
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

/* ── The {{variable}} chip ── */

const NAME = "[A-Za-z_][\\w-]*";
const varsKey = new PluginKey("promptVars");
const PromptVariable = Node.create<{ known: () => string[] }>({
  name: "promptVariable",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addOptions: () => ({ known: () => [] }),
  addAttributes: () => ({ name: { default: "" } }),
  parseHTML: () => [{ tag: "span[data-variable]", getAttrs: (el) => ({ name: (el as HTMLElement).getAttribute("data-variable") ?? "" }) }],
  renderHTML: ({ node }) => ["span", { "data-variable": node.attrs.name, class: "su-prompt-var", contenteditable: "false" }, `{{${node.attrs.name}}}`],
  renderText: ({ node }) => `{{${node.attrs.name}}}`,
  markdownTokenName: "promptVariable",
  markdownTokenizer: {
    name: "promptVariable",
    level: "inline",
    start: "{{",
    tokenize(src) {
      const m = new RegExp(`^\\{\\{\\s*(${NAME})\\s*\\}\\}`).exec(src);
      return m ? ({ type: "promptVariable", raw: m[0], name: m[1] } as never) : undefined;
    },
  },
  parseMarkdown: (token) => ({ type: "promptVariable", attrs: { name: (token as unknown as { name: string }).name } }),
  renderMarkdown: (node) => `{{${node.attrs?.name ?? ""}}}`,
  addInputRules() {
    return [nodeInputRule({ find: new RegExp(`\\{\\{(${NAME})\\}\\}$`), type: this.type, getAttributes: (m) => ({ name: m[1] }) })];
  },
  addProseMirrorPlugins() {
    const known = this.options.known;
    return [
      new Plugin({
        key: varsKey,
        props: {
          decorations(state) {
            const list = known();
            if (!list.length) return null;
            const out: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (node.type.name === "promptVariable" && !list.includes(node.attrs.name)) out.push(Decoration.node(pos, pos + node.nodeSize, { "data-unknown": "", title: `No value named ${node.attrs.name}` }));
            });
            return DecorationSet.create(state.doc, out);
          },
        },
      }),
    ];
  },
});

/* ── Component ── */

const CHROME = "[&_.ProseMirror]:min-h-(--pe-min) [&_.ProseMirror]:max-h-(--pe-max) [&_.ProseMirror]:overflow-y-auto [&_.ProseMirror]:px-3.5 [&_.ProseMirror]:py-3 [&_.ProseMirror]:outline-none [&_.ProseMirror]:text-[14px] [&_.ProseMirror]:leading-relaxed [&_.ProseMirror_p]:my-0 [&_.ProseMirror_p+p]:mt-2 [&_.ProseMirror_h1]:text-[17px] [&_.ProseMirror_h2]:text-[15.5px] [&_.ProseMirror_h3]:text-[14.5px] [&_.ProseMirror_:is(h1,h2,h3)]:mt-3 [&_.ProseMirror_:is(h1,h2,h3)]:mb-1 [&_.ProseMirror_:is(h1,h2,h3)]:font-semibold [&_.ProseMirror_:is(ul,ol)]:my-2 [&_.ProseMirror_:is(ul,ol)]:pl-5 [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_blockquote]:my-2 [&_.ProseMirror_blockquote]:border-l-2 [&_.ProseMirror_blockquote]:border-border [&_.ProseMirror_blockquote]:pl-3 [&_.ProseMirror_blockquote]:text-muted-foreground [&_.ProseMirror_code]:rounded [&_.ProseMirror_code]:bg-muted [&_.ProseMirror_code]:px-1 [&_.ProseMirror_code]:py-0.5 [&_.ProseMirror_code]:font-mono [&_.ProseMirror_code]:text-[0.9em] [&_.ProseMirror_pre]:my-2 [&_.ProseMirror_pre]:overflow-x-auto [&_.ProseMirror_pre]:rounded-lg [&_.ProseMirror_pre]:bg-muted [&_.ProseMirror_pre]:p-3 [&_.ProseMirror_pre_code]:bg-transparent [&_.ProseMirror_pre_code]:p-0 [&_.ProseMirror_a]:underline [&_.ProseMirror_a]:underline-offset-2 [&_.su-prompt-var]:mx-px [&_.su-prompt-var]:rounded-md [&_.su-prompt-var]:bg-[color-mix(in_srgb,var(--accent)_40%,transparent)] [&_.su-prompt-var]:px-1.5 [&_.su-prompt-var]:py-0.5 [&_.su-prompt-var]:font-mono [&_.su-prompt-var]:text-[0.86em] [&_.su-prompt-var]:text-foreground [&_.su-prompt-var.ProseMirror-selectednode]:outline-2 [&_.su-prompt-var.ProseMirror-selectednode]:outline-ring [&_.su-prompt-var[data-unknown]]:bg-amber-500/15 [&_.su-prompt-var[data-unknown]]:text-amber-700 dark:[&_.su-prompt-var[data-unknown]]:text-amber-300 [&_.su-prompt-mark]:cursor-help [&_.su-prompt-mark]:underline [&_.su-prompt-mark]:decoration-wavy [&_.su-prompt-mark]:decoration-amber-500/70 [&_.su-prompt-mark]:underline-offset-4 [&_.su-prompt-mark[data-kind=repeat]]:decoration-red-500/70 [&_.su-prompt-ghost]:pointer-events-none [&_.su-prompt-ghost]:text-muted-foreground/60 [&_.su-prompt-ghost]:whitespace-pre-wrap [&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none [&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left [&_.ProseMirror_p.is-editor-empty:first-child::before]:h-0 [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]";

interface Popup {
  items: string[];
  index: number;
  rect: DOMRect | null;
  pick: (name: string) => void;
}

// Tiptap's useEditor seeds its instance id with Math.random() while rendering (EditorContent too, below), and with immediatelyRender off it has no
// editor before mount anyway. On the server it is skipped (no editor, the same HTML), so nothing random is read there;
// the choice is fixed per environment, so the hook order never changes within one.
const useClientEditor: (options: UseEditorOptions, deps?: DependencyList) => Editor | null = typeof window === "undefined" ? () => null : useEditor;

export function PromptEditor({
  value,
  defaultValue = "",
  onChange,
  variables = [],
  contextLimit,
  suggestion = null,
  loading = false,
  onAccept,
  onDismiss,
  readOnly = false,
  placeholder = "Write a prompt…",
  minHeight = "8rem",
  maxHeight = "24rem",
  footer = true,
  label = "Prompt",
  className,
}: PromptEditorProps) {
  const uid = useId();
  const hintId = `${uid}-hint`;
  const listId = `${uid}-vars`;
  const [md, setMd] = useState(value ?? defaultValue);
  const [plain, setPlain] = useState("");
  const [popup, setPopup] = useState<Popup | null>(null);
  const [closing, setClosing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [announce, setAnnounce] = useState("");

  // Latest props for the editor's long-lived extensions.
  const live = useRef({ variables, suggestion, onChange, onAccept, onDismiss, anchor: "" });
  live.current.variables = variables;
  live.current.suggestion = suggestion;
  live.current.onChange = onChange;
  live.current.onAccept = onAccept;
  live.current.onDismiss = onDismiss;
  const lastMd = useRef(value ?? defaultValue);
  const popupRef = useRef<Popup | null>(null);
  popupRef.current = popup;
  useEffect(() => setMounted(true), []);

  const extensions = useMemo(
    () => [
      StarterKit.configure({ underline: false, link: { openOnClick: false, autolink: false, protocols: ["http", "https", "mailto"] } }),
      Markdown,
      Placeholder.configure({ placeholder: () => live.current.variables.length ? placeholder : placeholder }),
      PromptVariable.configure({ known: () => live.current.variables }),
      Ghost.configure({
        get: () => {
          const s = live.current.suggestion;
          return s ? remainingGhost(live.current.anchor, s, currentText.current()) : null;
        },
        accept: (t, k) => live.current.onAccept?.(t, k),
        dismiss: () => live.current.onDismiss?.(),
      }),
      Extension.create({
        name: "promptVariableSuggestion",
        addProseMirrorPlugins() {
          return [
            Suggestion<string, string>({
              editor: this.editor,
              pluginKey: new PluginKey("promptVariableSuggestion"),
              char: "{{",
              allowSpaces: false,
              allowedPrefixes: null,
              items: ({ query }) => {
                const q = query.toLowerCase();
                return live.current.variables.filter((v) => v.toLowerCase().includes(q));
              },
              command: ({ editor, range, props }) => {
                editor.chain().focus().insertContentAt(range, { type: "promptVariable", attrs: { name: props } }).run();
              },
              render: () => {
                let index = 0;
                const show = (p: { items: string[]; clientRect?: (() => DOMRect | null) | null; command: (x: string) => void }) => {
                  if (!p.items.length) {
                    setPopup(null);
                    return;
                  }
                  index = Math.min(index, p.items.length - 1);
                  setClosing(false);
                  setPopup({ items: p.items, index, rect: p.clientRect?.() ?? null, pick: p.command });
                };
                return {
                  onStart: (p) => {
                    index = 0;
                    show(p);
                  },
                  onUpdate: (p) => show(p),
                  onExit: () => setPopup(null),
                  onKeyDown: ({ event }) => {
                    const cur = popupRef.current;
                    if (!cur) return false;
                    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                      index = (index + (event.key === "ArrowDown" ? 1 : cur.items.length - 1)) % cur.items.length;
                      setPopup({ ...cur, index });
                      return true;
                    }
                    if (event.key === "Enter" || event.key === "Tab") {
                      cur.pick(cur.items[index]);
                      return true;
                    }
                    return false;
                  },
                };
              },
            }),
          ];
        },
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [placeholder],
  );

  const currentText = useRef<() => string>(() => "");
  const emit = useCallback((ed: Editor) => {
    const markdown = ed.getMarkdown();
    const text = ed.getText({ blockSeparator: "\n\n" });
    lastMd.current = markdown;
    setMd(markdown);
    setPlain(text);
    const details: PromptDetails = { text, html: sanitizeHtml(ed.getHTML()), tokens: estimateTokens(markdown), variables: variablesIn(text) };
    live.current.onChange?.(markdown, details);
  }, []);

  const editor = useClientEditor({
    extensions,
    content: value ?? defaultValue,
    contentType: "markdown",
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: {
      attributes: { role: "textbox", "aria-multiline": "true", "aria-label": label, "aria-autocomplete": "list", "aria-describedby": hintId, spellcheck: "true", translate: "no" },
      transformPastedHTML: (html) => sanitizeHtml(html),
      handlePaste: (_v, e) => {
        // Plain text keeps its {{names}}; the editor turns them into chips.
        const t = e.clipboardData?.getData("text/plain");
        return !!t && !e.clipboardData?.getData("text/html") && /^\s*javascript:/i.test(t);
      },
    },
    onCreate: ({ editor: ed }) => {
      setMd(ed.getMarkdown());
      setPlain(ed.getText({ blockSeparator: "\n\n" }));
    },
    onUpdate: ({ editor: ed }) => emit(ed),
  });
  currentText.current = () => editor?.getText({ blockSeparator: "\n\n" }) ?? "";

  // Controlled value.
  useEffect(() => {
    if (!editor || value === undefined || value === lastMd.current) return;
    lastMd.current = value;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
    setMd(editor.getMarkdown());
    setPlain(editor.getText({ blockSeparator: "\n\n" }));
  }, [editor, value]);
  useEffect(() => {
    editor?.setEditable(!readOnly);
  }, [editor, readOnly]);

  // A new suggestion anchors at the text it continues.
  useEffect(() => {
    live.current.anchor = currentText.current();
    if (suggestion) setAnnounce(`Suggestion: ${suggestion.trim()}. Press Tab to accept, Control or Command plus Right Arrow to accept a word, Escape to dismiss.`);
    else if (loading) setAnnounce("Loading a suggestion.");
    else setAnnounce("");
    editor?.view.dispatch(editor.state.tr.setMeta(ghostKey, true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestion, loading, editor]);
  // Chips re-check their names when the list changes; the ghost shrinks as the text follows it.
  useEffect(() => {
    editor?.view.dispatch(editor.state.tr.setMeta(varsKey, true));
  }, [editor, variables]);
  useEffect(() => {
    if (!editor) return;
    editor.setOptions({
      editorProps: {
        ...editor.options.editorProps,
        attributes: {
          ...(editor.options.editorProps.attributes as Record<string, string>),
          "aria-label": label,
          "aria-expanded": popup ? "true" : "false",
          ...(readOnly ? { "aria-readonly": "true" } : {}),
          ...(popup ? { "aria-controls": listId, "aria-activedescendant": `${uid}-opt-${popup.index}` } : {}),
        },
      },
    });
    editor.view.updateState(editor.view.state);
  }, [editor, label, popup, readOnly, listId, uid]);

  // The variable list fades out in about 80ms.
  const [shown, setShown] = useState<Popup | null>(null);
  useEffect(() => {
    if (popup) {
      setShown(popup);
      return;
    }
    if (!shown) return;
    setClosing(true);
    const t = setTimeout(() => {
      setShown(null);
      setClosing(false);
    }, 80);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popup]);

  // Tokens count the markdown; the ghost remainder.
  const tokens = estimateTokens(md);
  const level = tokenLevel(tokens, contextLimit);
  const left = contextLimit ? contextLimit - tokens : null;
  useEffect(() => {
    if (level === "over") setAnnounce(`Over the context limit by ${formatNumber(tokens - (contextLimit ?? 0))} tokens.`);
    else if (level === "warn") setAnnounce(`About ${formatNumber(left ?? 0)} tokens left.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);
  void plain;

  const ghost = !readOnly && suggestion ? remainingGhost(live.current.anchor, suggestion, plain) : null;
  const hint = readOnly ? (
    "Read only"
  ) : suggestion ? (
    <>
      <Kbd size="sm">Tab</Kbd> to accept <Kbd size="sm">Esc</Kbd> to dismiss
    </>
  ) : loading ? (
    "Writing a suggestion…"
  ) : (
    <>
      Type <code className="font-mono">{"{{"}</code> to insert a variable
    </>
  );
  void ghost;

  const rect = shown?.rect;
  return (
    <div
      data-slot="prompt-editor"
      data-readonly={readOnly ? "" : undefined}
      style={{ ["--pe-min" as string]: minHeight, ["--pe-max" as string]: maxHeight }}
      className={cn(
        "flex flex-col rounded-[9px] text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow] duration-(--su-dur) ease-(--su-ease-out) dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]",
        readOnly ? "bg-muted/40" : "bg-card focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
        className,
      )}
    >
      <div className={CHROME}>
        {/* EditorContent keys itself with Math.random() while rendering: before the editor exists, the same empty div. */}
        {editor ? <EditorContent editor={editor} /> : <div />}
      </div>
      {footer && (
        <div id={hintId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border/60 px-3.5 py-2 text-[12px] text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">{hint}</span>
          <span
            title={contextLimit ? `About ${formatNumber(tokens)} of ${formatNumber(contextLimit)} tokens, ${left !== null && left >= 0 ? `${formatNumber(left)} left` : `${formatNumber(-(left ?? 0))} over`}` : `About ${formatNumber(tokens)} tokens`}
            data-level={level}
            className={cn("tabular-nums", level === "warn" && "text-amber-600 dark:text-amber-400", level === "over" && "text-red-600 dark:text-red-400")}
          >
            ~{formatNumber(tokens)}
            {contextLimit ? ` / ${formatNumber(contextLimit)}` : ""} tokens
          </span>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>
      {mounted &&
        shown &&
        rect &&
        createPortal(
          <div
            id={listId}
            role="listbox"
            aria-label="Variables"
            data-state={closing ? "closed" : "open"}
            style={{ position: "fixed", left: rect.left, top: rect.bottom + 4, zIndex: 60 }}
            className="min-w-44 max-w-72 p-1 rounded-xl bg-popover text-[13px] text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)] transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) starting:opacity-0 data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[calc(var(--su-dur-fast)*.67)] motion-reduce:transition-none"
          >
            {shown.items.map((name, i) => (
              <div
                key={name}
                id={`${uid}-opt-${i}`}
                role="option"
                aria-selected={i === shown.index}
                onMouseDown={(e) => {
                  e.preventDefault();
                  shown.pick(name);
                }}
                className={cn("flex h-8 cursor-pointer items-center rounded-[9px] px-2 font-mono text-[12.5px]", i === shown.index && "bg-foreground/10")}
              >
                {`{{${name}}}`}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}

export default PromptEditor;
