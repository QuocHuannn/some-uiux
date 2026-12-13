import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "rich-editor",
  "title": "Rich Editor",
  "description": "A writing surface for any app: a toolbar with headings, lists, links, code, images and tables, Markdown shortcuts as you type, and the document out as Markdown, HTML or JSON. Pasted content is cleaned, and nothing is fetched inside.",
  "section": "Blocks",
  "category": "Chat",
  "usedFor": [
    "Docs and wikis",
    "Knowledge base articles",
    "Comments and long replies",
    "CMS post bodies",
    "Notes and meeting minutes"
  ],
  "examples": [
    {
      "title": "Rich Editor",
      "controls": [
        "Width",
        "Full",
        "Narrow",
        "Read only",
        "Saves fail"
      ],
      "registry": [
        "rich-editor"
      ],
    },
    {
      "title": "Open links, file the selection",
      "controls": [],
      "registry": [
        "rich-editor"
      ],
    },
    {
      "title": "Templates in the / menu",
      "controls": [],
      "registry": [
        "rich-editor"
      ],
    },
    {
      "title": "Tickets from to-do rows",
      "controls": [],
      "registry": [
        "rich-editor"
      ],
    },
    {
      "title": "A chart from a fenced block",
      "controls": [],
      "registry": [
        "rich-editor"
      ],
    },
    {
      "title": "Your own ref format",
      "controls": [],
      "registry": [
        "rich-editor"
      ],
    }
  ],
  "registry": [
    "rich-editor"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "value",
          "type": "string | JSONContent",
          "description": "The document, controlled, in format."
        },
        {
          "name": "defaultValue",
          "type": "string | JSONContent",
          "description": "The first document when it is not controlled."
        },
        {
          "name": "format",
          "type": "\"markdown\" | \"html\" | \"json\"",
          "description": "The format of value, defaultValue and onChange's first argument. HTML in is sanitized before the editor reads it.",
          "default": "\"markdown\""
        },
        {
          "name": "onChange",
          "type": "(value, details) => void",
          "description": "Every edit. details has markdown, html (sanitized), json, text, words and chars."
        },
        {
          "name": "toolbar",
          "type": "boolean",
          "description": "The fixed toolbar.",
          "default": "true"
        },
        {
          "name": "exclude",
          "type": "RichCommand[]",
          "description": "Commands to leave out of the toolbar, the bubble and the slash menu, such as [\"table\", \"image\"].",
          "default": "[]"
        },
        {
          "name": "slash",
          "type": "boolean",
          "description": "Type / for the block menu.",
          "default": "true"
        },
        {
          "name": "bubble",
          "type": "boolean",
          "description": "The bubble over a selection: marks, link and Ask AI.",
          "default": "true"
        },
        {
          "name": "dragHandle",
          "type": "boolean",
          "description": "The gutter handle: drag a block, or open its menu (turn into, move, duplicate, delete).",
          "default": "true"
        },
        {
          "name": "onOpenLink",
          "type": "(url, event) => boolean | void",
          "description": "Opens a link: ⌘-click (Ctrl-click), Open in the link bar, or a click when read only. url has passed the same check that lets links in, so javascript: and data: never reach it. Route your own paths here; return false for the default, a new tab with noopener and noreferrer.",
          "default": "a new tab"
        },
        {
          "name": "bubbleActions",
          "type": "{ id, label, icon?, disabled?, onSelect(selection, editor) }[] | (ctx) => ReactNode",
          "description": "Your actions in the selection bubble, after the marks. selection has text, from and to; the bubble closes after one runs. A function gets { selection, editor, close } and draws its own buttons."
        },
        {
          "name": "onAsk",
          "type": "(request, signal) => string | Promise<string> | AsyncIterable<string>",
          "description": "Ask AI on the selection. request has action (rewrite, shorten, translate, tone), text, language, tone and the whole document as markdown. Without it there is no Ask AI."
        },
        {
          "name": "mentions",
          "type": "{ search(query, signal), serialize?, parse? }",
          "description": "Type @ to mention someone. search returns { id, label, description?, avatar? }[]; a stale search is aborted. Saved as [mention id \"label\"], or in your format with serialize and parse."
        },
        {
          "name": "refs",
          "type": "{ search(query, signal), trigger?, onOpen?(ref), serialize?, parse? }",
          "description": "Type [[ to link a doc, a task or a ticket ({ id, label, kind?, href? }). A click or Shift+Enter on the chip calls onOpen. Saved as [ref id \"label\" kind href], or in your format.",
          "default": "trigger \"[[\""
        },
        {
          "name": "extensions",
          "type": "AnyExtension[]",
          "description": "Your own Tiptap extensions, after the built-ins. Their parseMarkdown, renderMarkdown, markdownTokenName and markdownTokenizer take part in Markdown. A built-in with the same name leaves. Read once, on mount.",
          "default": "[]"
        },
        {
          "name": "removeExtensions",
          "type": "string[]",
          "description": "Built-ins to leave out by name, such as [\"image\", \"table\"]. Names inside StarterKit work too (\"strike\", \"codeBlock\"). Leave out the matching toolbar command with exclude.",
          "default": "[]"
        },
        {
          "name": "slashItems",
          "type": "RichSlashItem[]",
          "description": "Your own / menu blocks: { id, label, keywords?, hint?, icon?, group?, order?, run(editor) }. group makes a section with a heading; order places it (built-ins are 0, 10, 20 ...). An id of a built-in replaces it.",
          "default": "[]"
        },
        {
          "name": "renderTaskTrailing",
          "type": "(row, editor) => ReactNode",
          "description": "Something at the end of each to-do row, drawn beside it and never saved. row has index, pos, lineEnd, text, checked, depth and active."
        },
        {
          "name": "onTaskModEnter",
          "type": "(row, editor) => boolean | void",
          "description": "⌘↵ (Ctrl+Enter) in a to-do row, the row read from the browser's selection. Return false to fall through."
        },
        {
          "name": "codeBlockViews",
          "type": "Record<language, { tabs?, render(code, { theme, tab, language, editable }) }>",
          "description": "Views for code blocks by language, with tabs; the last tab is the source (default [\"Preview\", \"Code\"]). The fence is saved as written."
        },
        {
          "name": "suggestion / loading",
          "type": "string | null / boolean",
          "description": "Ghost text after the caret from your model; loading says one is on its way to screen readers."
        },
        {
          "name": "onAccept / onDismiss",
          "type": "(text, kind) => void / () => void",
          "description": "Tab took the whole suggestion or ⌘→ one word; Escape dropped it."
        },
        {
          "name": "marks / onMarkHover",
          "type": "TextMarkSpec[] / (id, el) => void",
          "description": "Stretches to underline (a long sentence, a repeated word), found by their exact text, as in Prompt Editor."
        },
        {
          "name": "onSelectionChange",
          "type": "(text) => void",
          "description": "The selected text changed; an empty string when only the caret is left."
        },
        {
          "name": "askLanguages / askTones",
          "type": "string[]",
          "description": "What Translate and Change tone offer.",
          "default": "6 languages / 4 tones"
        },
        {
          "name": "readOnly",
          "type": "boolean",
          "description": "Not editable and no toolbar. The footer says Read only.",
          "default": "false"
        },
        {
          "name": "placeholder",
          "type": "string",
          "description": "Shown in an empty document.",
          "default": "\"Write something, or type Markdown\""
        },
        {
          "name": "media",
          "type": "MediaPickerProps",
          "description": "The Media Library the image button opens (assets, loading, onUpload, accept, maxSize ...)."
        },
        {
          "name": "onUploadImage",
          "type": "(file, signal) => Promise<{ src, alt? }>",
          "description": "Uploads a pasted or dropped image, or one from the file dialog when there is no media. Resolve with the URL to show. Without either, the image button asks for an address."
        },
        {
          "name": "footer",
          "type": "boolean",
          "description": "The hint line and the word and character count.",
          "default": "true"
        },
        {
          "name": "footerStart",
          "type": "ReactNode",
          "description": "Something at the start of the footer, such as a SaveState."
        },
        {
          "name": "minHeight / maxHeight",
          "type": "string",
          "description": "Height of the writing area; it scrolls past maxHeight.",
          "default": "\"14rem\" / none"
        },
        {
          "name": "handle",
          "type": "Ref<RichEditorHandle>",
          "description": "editor(), getMarkdown(), getHTML(), getJSON(), selection(), insertMarkdown(md), append(md), run(command), isActive(command), focus()."
        },
        {
          "name": "aria-label / aria-labelledby",
          "type": "string",
          "description": "The editable area's name.",
          "default": "\"Document\""
        }
      ]
    },
    {
      "title": "Autosave on its own",
      "rows": [
        {
          "name": "useRichAutosave(value, save, options)",
          "type": "RichAutosave",
          "description": "Autosave for any value. save(value, signal, { force }) is yours and may resolve to { conflict: name }. Returns props for Save State, dirty, flush() and reset(value)."
        },
        {
          "name": "delay",
          "type": "number",
          "description": "Quiet time after the last change before a save.",
          "default": "1000"
        },
        {
          "name": "maxWait",
          "type": "number",
          "description": "Longest a run of edits waits while typing goes on.",
          "default": "10000"
        },
        {
          "name": "enabled",
          "type": "boolean",
          "description": "Off pauses autosave; flush() still saves.",
          "default": "true"
        },
        {
          "name": "warnOnLeave",
          "type": "boolean",
          "description": "Ask before leaving the page with unsaved edits.",
          "default": "true"
        },
        {
          "name": "onKeepTheirs",
          "type": "() => void",
          "description": "Turns on Keep mine and Keep theirs in Save State. Keep mine saves again with force: true; Keep theirs calls this, and you load their copy and call reset(it)."
        }
      ]
    }
  ],
  "handles": [
    "Writes like a document: three heading levels, bold, italic, underline, strike, inline code, links, three list kinds, quotes, code with colour, images, tables, alignment, callouts and a divider.",
    "Keeps one toolbar tab stop with arrow keys inside, shows what is on at the caret, and moves whole groups into More when the bar is narrow.",
    "Opens a block menu when you type /, filtered as you type and run from the keyboard: headings, lists, to-do, quote, code, table, image, three callouts and a divider. :shortcode: turns into an emoji, with a list as you type.",
    "Puts marks, link and Ask AI over a selection. Ask AI rewrites, shortens, translates or changes the tone through your callback, and shows the answer as a word diff to accept or discard.",
    "Moves blocks by their gutter handle or with Alt+Shift+arrows, and offers turn into, duplicate and delete on the handle's menu. Every move is read out.",
    "Follows Markdown as you type: # for a heading, - or 1. for a list, [ ] for a to-do, > for a quote, ``` for code, --- for a divider. Callouts are GitHub alerts (> [!NOTE], [!TIP], [!WARNING]) in and out."
  ],
  "states": [
    {
      "state": "First render",
      "moves": "The document paints as it is",
      "timing": "none"
    },
    {
      "state": "A menu, the bubble or the link panel opens",
      "moves": "It fades in",
      "timing": "120ms, ease out"
    },
    {
      "state": "Ask AI is working",
      "moves": "The text it will replace stays tinted; Stop aborts the request",
      "timing": "none"
    },
    {
      "state": "The answer arrives",
      "moves": "A word diff with Accept, Discard and Try again; focus moves to Accept",
      "timing": "120ms fade"
    },
    {
      "state": "@, [[ or : typed",
      "moves": "A list of people, links or emoji opens under the caret, filtered as you type",
      "timing": "120ms fade"
    },
    {
      "state": "Autosave",
      "moves": "Save State goes Saving, then Saved with the time; a failure keeps the edits and offers Retry",
      "timing": "Save State's own"
    },
    {
      "state": "A ref your lookup does not know",
      "moves": "An unresolved chip: muted, dashed hairline, opens nothing, saves as written",
      "timing": "none"
    },
    {
      "state": "Dragging a block",
      "moves": "The block dims and a line shows where it lands",
      "timing": "120ms"
    },
    {
      "state": "Toolbar states",
      "moves": "A pressed tool tints at once",
      "timing": "none"
    },
    {
      "state": "Narrow",
      "moves": "Groups move into More, a whole group at a time",
      "timing": "none"
    },
    {
      "state": "Read only",
      "moves": "No toolbar, the text stays selectable; a code block with a view shows its first view, no tabs",
      "timing": "none"
    },
    {
      "state": "A code view tab is picked",
      "moves": "The view and the source swap at once; nothing is saved",
      "timing": "none"
    },
    {
      "state": "A code view throws",
      "moves": "Its message shows in place of the view; the next edit tries again",
      "timing": "none"
    },
    {
      "state": "Caret enters a link",
      "moves": "The link bar fades in above it and the link is read out once",
      "timing": "120ms fade"
    },
    {
      "state": "Pointer rests on a link",
      "moves": "After 450ms the link bar shows; it goes 250ms after the pointer leaves",
      "timing": "120ms fade"
    },
    {
      "state": "A link that may not open",
      "moves": "Its address is struck through and Open is off",
      "timing": "none"
    },
    {
      "state": "Reduced motion",
      "moves": "Menus appear and go at once",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "media-library",
      "title": "Media Library",
      "note": "The image picker the toolbar opens."
    },
    {
      "slug": "prompt-editor",
      "title": "Prompt Editor",
      "note": "The same Tiptap stack, for prompts with variables."
    },
    {
      "slug": "writing-assistant",
      "title": "Writing Assistant",
      "note": "Rewrite, shorten or translate the selection, shown as a word diff."
    },
    {
      "slug": "save-state",
      "title": "Save State",
      "note": "Put it in footerStart to say when the document was saved."
    },
    {
      "slug": "post-editor",
      "title": "Post Editor",
      "note": "A CMS writing page."
    }
  ],
  "notes": [
    {
      "title": "Links and app actions",
      "paragraphs": [
        "People who write are always in the editor, so a click on a link only places the caret. ⌘-click (Ctrl-click) opens it. Hover a link or put the caret in it and one small bar shows just above it: Open with the site it goes to, or Open link for a path in your app, with quiet Edit and Remove icons beside it. It stays away while you type and comes back when you pause. From the keyboard, Alt+Enter moves to Open and Escape gives the text back. Every open goes through onOpenLink after the same check that lets a link in, so a javascript: link never opens. bubbleActions puts your own buttons in the selection bubble."
      ]
    },
    {
      "title": "Custom extensions",
      "paragraphs": [
        "extensions adds your own Tiptap extensions after the built-in ones. They take part in Markdown the way the built-ins do. Names decide clashes: an extension with the name of a built-in (image, link, codeBlock) replaces it, inside StarterKit too. removeExtensions leaves built-ins out by name with nothing in their place; the toolbar does not follow on its own, so leave its button out with exclude."
      ]
    },
    {
      "title": "Ref format",
      "paragraphs": [
        "Refs and mentions save as shortcodes unless you give serialize and parse. Then your format is the Markdown: serialize writes a chip picked from the list, parse.pattern finds one in the text, and parse.toItem turns the match into an item. A chip read from Markdown always saves as it was written, byte for byte. An id your lookup does not know (toItem returns null) stays a chip marked unresolved. Each editor keeps its own format."
      ]
    },
    {
      "title": "Accessibility",
      "paragraphs": [
        "The toolbar is one tab stop with arrow keys inside and pressed states read out. The / , @, [[ and : lists are listboxes driven from the editor. Block moves, Ask AI and uploads are announced politely. Checkboxes in to-do rows are named after their row."
      ]
    }
  ],
  "whenToUse": [
    "Writing a document, an article, a wiki page or a long comment with headings, lists, links, code, images and tables, stored as Markdown, HTML or JSON."
  ],
  "whenNotToUse": [
    "A prompt with {{variables}} and a token count: use Prompt Editor.",
    "A short message to send: use Chat Composer."
  ]
};

export default meta;
