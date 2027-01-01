import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "data-grid",
  title: "Data Grid",
  description:
    "An editable, spreadsheet-style grid: typed cells you edit in place, cell and range selection, keyboard navigation like a spreadsheet, copy / cut / paste that can add rows, undo and redo, and virtualised rows and columns that stay smooth at 10,000 rows and more. Column menus resize, pin, hide, reorder and sort; the toolbar adds filters, multi-sort, row heights and find.",
  section: "Components",
  category: "Data display",
  usedFor: ["Eval datasets and golden sets", "Prompt and model catalogues", "Labelling and review sheets", "Bulk-editing records", "Imports pasted from a spreadsheet"],
  examples: [
    { title: "Eval cases", controls: ["Read-only", "Right to left", "Reset data"], registry: ["data-grid"] },
    { title: "10,000 rows", controls: [], registry: ["data-grid"] },
    { title: "Read-only, compact", controls: [], registry: ["data-grid"] },
    { title: "Reorder, validate, act", controls: ["Reset data"], registry: ["data-grid"] },
    { title: "Arrange the columns", controls: ["Reset columns"], registry: ["data-grid"] },
  ],
  registry: ["data-grid"],
  props: [
    {
      title: "useDataGrid(options)",
      rows: [
        { name: "data / columns / getRowId", type: "T[] / ColumnDef[] / (row) => string", description: "Rows and TanStack Table v9 column definitions (build them with createColumnHelper<DataGridFeatures, T>()). A stable row id keeps focus, selection and undo on the right row through sorts and edits." },
        { name: "onDataChange", type: "(data, details) => void", description: "Every change as the next array, plus details: reason (edit, paste, update-cells, add-rows, delete-rows, undo, redo) and the changed cells. Keep data in state and pass it back: the grid is controlled." },
        { name: "createRow", type: "(details) => T | null | Promise<T | null>", description: "Turns on the Add row footer and Shift+Enter (insert below), and lets a paste grow the grid. Return null to refuse; a rejection shows its message as a toast." },
        { name: "enableRowDeletion / enablePaste / enableSearch / enableUndoRedo", type: "boolean", default: "false / false / false / true", description: "Delete rows (context menu, ⌘/Ctrl+Backspace, actions column), paste from the clipboard (off unless you turn it on), find with ⌘/Ctrl+F, and the undo history (maxHistory entries)." },
        { name: "enableColumnSelection", type: "boolean", default: "false", description: "A press on a column header selects the whole column (Shift extends from the current column) before its menu opens." },
        { name: "enableColumnDrag", type: "boolean", default: "false", description: "Drag a column header to move the column (press and hold on touch); a line marks where it lands, the grid scrolls at its edges, and Escape cancels. Pinned columns move within their side. Without it, headers still move columns from their menu and with Shift+←/→. onColumnMove(columnId, position) reports each move." },
        { name: "enableCut", type: "boolean", default: "true", description: "false turns cutting off everywhere: the ⌘/Ctrl+X shortcut, the context menu item and table.cutSelectedCells()." },
        { name: "initialState.cellErrors / state.cellErrors + onCellErrorsChange", type: "CellError[]", description: "Invalid cells, each { rowId, columnId, message }: a red tint and ring, an alert icon, aria-invalid and the message as the cell's description (and its tooltip). Set them from your validation with table.setCellErrors(errors | updater); [] clears them. The grid adds one itself for a pasted number it cannot read, and drops it once that cell changes." },
        { name: "readOnly", type: "boolean", default: "false", description: "Everything can be selected, copied, sorted and filtered; nothing can be edited, pasted, added or deleted." },
        { name: "dir", type: "\"ltr\" | \"rtl\"", default: "\"ltr\"", description: "Arrow keys, Home / End, pinning sides and column moves follow the direction." },
        { name: "initialState", type: "Partial<TableState>", description: "Any table state to start from, e.g. columnPinning { start, end }, sorting, rowHeight (short, medium, tall, extra-tall)." },
        { name: "uploadFiles / deleteFiles", type: "({ files | fileIds, rowId, columnId }) => Promise", description: "For file columns: store uploads and return { id, name, size, type, url }; without them files stay in the page as object URLs." },
        { name: "onClipboardNotice / messages", type: "(notice) => void / Partial<DataGridMessages>", description: "Replace the toast after copy / paste, and the text of the screen-reader announcements." },
        { name: "returns", type: "{ table, ...gridProps }", description: "Spread gridProps on <DataGrid> with table; pass table to the toolbar menus." },
      ],
    },
    {
      title: "DataGrid",
      rows: [
        { name: "height", type: "px", default: "600", description: "The grid scrolls inside this height (and sideways inside its own width), never the page." },
        { name: "stretchColumns", type: "boolean", default: "false", description: "Columns grow to fill the width. Turns off column virtualisation." },
        { name: "actionBar", type: "ReactNode", description: "Shown while rows or a cell range are selected (bulk actions)." },
        { name: "contextMenuItems", type: "(rowIds) => { label?, start?, end? } | undefined", description: "Your own rows in the cell context menu. Gets the selected row ids in grid order; start rows go before Copy, end rows after Delete rows, label heads the menu. Each row is { id, label, icon?, description?, shortcut?, disabled?, danger?, onSelect }." },
        { name: "contextMenuHiddenItems", type: "(\"copy\" | \"cut\" | \"paste\" | \"clear\" | \"deleteRows\")[]", description: "Built-in context menu rows to hide; their shortcuts keep working. Paste shows when enablePaste is on." },
        { name: "aria-label / aria-labelledby", type: "string", default: "\"Data grid\"", description: "Name of the grid." },
      ],
    },
    {
      title: "Column meta",
      rows: [
        { name: "label / icon", type: "string / icon component", description: "Name used by menus, announcements and the header; the header shows the variant icon by default." },
        { name: "variant: \"text\" | \"long-text\" | \"url\" | \"date\"", type: "-", description: "Inline text; text edited in a larger panel (with a preview of its first lines); a link opened with ⌘/Ctrl+Enter (javascript:, data:, vbscript: and file: refused); a calendar, stored as YYYY-MM-DD." },
        { name: "variant: \"number\"", type: "{ min?, max?, step?, format?: Intl.NumberFormatOptions }", description: "Right keyboard on phones, formatted display (currency, compact, fixed digits)." },
        { name: "variant: \"select\" | \"multi-select\"", type: "{ options: { value, label }[] }", description: "A listbox (type to jump), or chips with a search field; Backspace removes the last chip." },
        { name: "variant: \"boolean\"", type: "{ control?: \"checkbox\" | \"switch\" }", description: "Space or Enter toggles the focused cell; a click toggles only a focused cell, so drag-selecting never flips values." },
        { name: "variant: \"file\"", type: "{ maxFileSize?, maxFiles?, accept?, multiple? }", description: "Drop files on the cell or open the upload panel; sizes and types are checked first." },
        { name: "editor / parseValue / formatValue / emptyValue", type: "component / (text) => value / (value) => text / unknown", description: "Your own cell editor and how a custom value is pasted, copied and cleared." },
        { name: "getDataGridSelectColumn / getDataGridActionsColumn", type: "(options) => ColumnDef", description: "A checkbox column (with row numbers or read-only numbers) and a ⋯ menu column ({ actions: (ctx) => MenuItem[], onAction })." },
        { name: "getFilterFn<T>()", type: "FilterFn", description: "The filter function the filter menu's operators need; set it as each column's filterFn." },
      ],
    },
    {
      title: "Toolbar parts",
      rows: [
        { name: "DataGridFilterMenu", type: "{ table, disabled? }", description: "Filters joined with AND, typed per column (contains, between, is any of, before, is empty …). ⌘/Ctrl+Shift+F." },
        { name: "DataGridSortMenu", type: "{ table, disabled? }", description: "Several sorts in order, each with a direction; reorder with the arrow buttons. ⌘/Ctrl+Shift+S." },
        { name: "DataGridRowHeightMenu / DataGridViewMenu", type: "{ table, disabled? }", description: "Row height (short to extra tall, more lines of text) and column visibility." },
        { name: "DataGridKeyboardShortcuts", type: "{ table, open?, onOpenChange? }", description: "A searchable dialog of every shortcut, opened with ⌘/Ctrl+/ or from your own button." },
        { name: "DataGridSkeleton / DataGridSkeletonToolbar / DataGridSkeletonGrid", type: "-", description: "Placeholder while the data loads." },
      ],
    },
  ],
  handles: [
    "Prints every row of a grid of up to 500, over as many pages as it takes; of a longer grid, the rows that are on screen.",
    "Edits every cell type in place: typing on a focused cell starts editing with that character (an IME composition, such as Vietnamese Telex or Japanese, is never cut short), Enter or F2 opens the editor, Enter or Tab commits and moves on, Escape restores the value.",
    "Selects like a spreadsheet: click, Shift+click and drag a range, ⌘/Ctrl+click to add cells, ⌘/Ctrl+A for everything, a header press for a whole column (with `enableColumnSelection`), and the checkbox column for rows (Space on it from the keyboard, Shift+click for a run). The range gets a tint and an outline on its outer edges.",
    "Copies the selection as tab-separated text and pastes from any spreadsheet: values are parsed by column type, and a paste longer than the grid asks whether to add the missing rows.",
    "Keeps an undo history of edits, pastes, clears, added and deleted rows (⌘/Ctrl+Z, ⌘/Ctrl+Shift+Z).",
    "Draws only the rows and columns in view, so 10,000 rows (and far more) scroll smoothly; while scrolling fast, light previews stand in for cells.",
    "Resizes columns by drag or by keyboard on the header, fits a column to its content on a double click, pins columns to either side, hides and reorders them. After a column is hidden, focus goes to the header next to it; checked rows stay whole however the columns move.",
    "Finds text across the grid with match counts and Enter / Shift+Enter between matches.",
    "Scopes its shortcuts (⌘/Ctrl+F, ⌘/Ctrl+Z, the filter and sort menus, ⌘/Ctrl+/) to the grid you are working in, its toolbar and its popups; elsewhere on the page the browser's own Find and undo work.",
    "Says when filters leave no rows (\"No rows match the filters.\") instead of showing an empty frame.",
  ],
  states: [
    { state: "First render", moves: "The grid and the rows in view; nothing animates", timing: "none" },
    { state: "Editing", moves: "The cell gets a focus ring; list, date and long-text editors open next to it", timing: "none" },
    { state: "Fast scroll", moves: "Previews stand in for cells until scrolling settles", timing: "none" },
    { state: "Copy / paste / undo", moves: "A short toast; the change is announced to screen readers", timing: "toast 3s" },
    { state: "Read-only", moves: "Same grid; editors never open", timing: "none" },
    { state: "Loading", moves: "DataGridSkeleton in place of the grid", timing: "skeleton sweep, still with reduced motion" },
  ],
  worksWith: [
    { slug: "data-table", title: "Data Table", note: "A read-mostly table with paging, chips and bulk actions." },
    { slug: "dataset-manager", title: "Dataset Manager", note: "Eval datasets with versions, uploads and rows from traces." },
    { slug: "menu", title: "Menu", note: "The column, row-action and context menus." },
    { slug: "toast", title: "Toast", note: "Copy, paste and undo notices." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The grid follows the ARIA grid pattern: role=grid with aria-rowcount, aria-colcount and aria-multiselectable; header cells are columnheader with aria-sort; cells are gridcell with aria-selected and aria-readonly. One cell holds focus at a time (roving tabindex), so the grid is a single Tab stop: Tab moves on to the next control after it (its Add row footer first, when it has one), Shift+Tab to the control before it, and arrow keys move between cells. The row checkboxes take focus themselves, so Space selects a row.",
        "Selection, edits, pastes, sorts and undo are announced in a polite live region. Editors are labelled with their column name; the select editor is a listbox and the multi-select editor a combobox with aria-activedescendant. ⌘/Ctrl+/ lists every shortcut.",
      ],
    },
    {
      title: "Keyboard",
      paragraphs: [
        "Arrows move one cell; Home / End to the first or last column, ⌘/Ctrl+Home / End to the first or last cell; PageUp / PageDown one screen. Shift with any of them extends the selection. Tab / Shift+Tab leave the grid; inside an open editor Tab saves and moves to the next cell.",
        "Enter or F2 edits, Escape cancels (while an IME is composing, Enter and Escape go to the IME, never to the cell), Delete or Backspace clears the selection, Space toggles a checkbox cell or the row checkbox, Shift+Enter inserts a row below. ⌘/Ctrl+C / X / V copy, cut and paste; ⌘/Ctrl+Z undoes; ⌘/Ctrl+F finds. On a focused header, Alt+←/→ resizes and Shift+←/→ moves the column.",
      ],
    },
  ],
  whenToUse: [
    "People edit many records at once, the way they would in a spreadsheet: eval cases, labels, prices, catalogues.",
    "Data arrives from spreadsheets and should be pasted in, with rows added as needed.",
    "Thousands of rows that must stay editable and fast.",
  ],
  whenNotToUse: [
    "Reading, filtering and acting on rows without editing cells: use [Data Table](/docs/data-table), a real <table> that is lighter and simpler.",
    "One record at a time with validation and help text: use a form.",
    "Eval datasets with versions and uploads: use [Dataset Manager](/docs/dataset-manager).",
  ],
};

export default meta;
