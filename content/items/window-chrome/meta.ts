import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "window-chrome",
  title: "Window Chrome",
  description: "A desktop-style window frame for previews, artifacts and tool panes: a title bar with window controls, document tabs, a toolbar and a status bar. Minimize folds the body, Maximize lifts it over the page, and Close carries an unsaved dot. Put several in a WindowDesk and they drag, resize and come to the front, by pointer or keyboard.",
  section: "Components",
  category: "Overlays",
  usedFor: ["An artifact or generated file shown beside a chat", "Previews of a page, a document or a terminal session", "Several tool panes on one workspace (run log, eval, notes)", "Screenshots of your own app framed as a window"],
  examples: [
    { title: "Window Chrome", controls: ["Controls", "Dots Icons None", "Tinted"], registry: ["window-chrome", "button", "dialog"] },
    { title: "Desk", controls: [], registry: ["window-chrome"] },
    { title: "States", controls: [], registry: ["window-chrome"] },
  ],
  registry: ["window-chrome"],
  props: [
    {
      title: "WindowChrome",
      rows: [
        { name: "title", type: "ReactNode", description: "In the title bar; also names the window (a group with the role description \"window\")." },
        { name: "label", type: "string", description: "Plain name for the control labels (\"Close Notes\") when title is not a string." },
        { name: "icon / toolbar / footer", type: "ReactNode", description: "An icon before the title; actions at the end of the title bar; a status bar under the body." },
        { name: "children", type: "ReactNode | (tab) => ReactNode", description: "The body. With tabs, a function gets the open tab's value." },
        { name: "controls", type: "\"dots\" | \"icons\" | \"none\"", default: "\"dots\"", description: "Round controls before a centred title, icon buttons at the end, or none." },
        { name: "tinted", type: "boolean", default: "true", description: "Colours the dots from the theme (destructive, chart-4, chart-3). Windows behind the front one are neutral until hovered." },
        { name: "onClose", type: "() => void", description: "Shows Close. Confirming unsaved work is yours to do (see the first example)." },
        { name: "dirty", type: "boolean", default: "false", description: "A dot sits on Close and its label says \"unsaved changes\"." },
        { name: "collapsible / collapsed / defaultCollapsed / onCollapsedChange", type: "boolean", default: "true / – / false", description: "Minimize folds the body away, leaving the title bar. The body stays mounted, so its state survives." },
        { name: "expandable / expanded / defaultExpanded / onExpandedChange", type: "boolean", default: "true / – / false", description: "Maximize lifts the window over the page with a backdrop and locks the page scroll (or fills the desk). Escape, the backdrop, the same control or focus leaving the window restores it." },
        { name: "tabs / tab / defaultTab / onTabChange", type: "{ value, label }[] / string", description: "Document tabs under the title bar in the kit Tabs underline look, with the tablist keyboard model." },
        { name: "active", type: "boolean", default: "true", description: "Outside a desk: draw it as the front window. Inside a desk the desk decides." },
        { name: "defaultPosition / defaultSize / minSize", type: "{ x, y } / { width, height }", default: "24,24 / 320×220 / 220×140", description: "In a WindowDesk: where it starts and how small a resize may go. Always kept inside the desk." },
        { name: "resizable", type: "boolean", default: "true", description: "In a WindowDesk: the corner grip." },
        { name: "className / bodyClassName", type: "string", description: "The frame (a height, a max width) and the body (padding). A height you set gives way while it is minimized or maximized." },
      ],
    },
    {
      title: "WindowDesk",
      rows: [
        { name: "children", type: "ReactNode", description: "WindowChrome elements; they are placed absolutely inside it." },
        { name: "className", type: "string", default: "\"h-80\"", description: "Size the desk; it clips the windows." },
        { name: "aria-label", type: "string", default: "\"Windows\"", description: "Names the desk group." },
      ],
    },
  ],
  handles: [
    "Close, Minimize and Maximize as real buttons named with the window (\"Minimize Run log\"), with their glyphs shown on hover, keyboard focus and touch.",
    "Minimize folds the body with grid rows and keeps it mounted and inert; Maximize lifts the window over the page with a backdrop, and Escape, the backdrop or Restore brings it back with its state.",
    "An unsaved dot on Close, document tabs with arrow keys, Home and End, a toolbar and a status bar.",
    "In a desk: drag by the title bar (mouse, pen, touch), resize from the corner, a click or focus brings a window to the front, double-click on the title bar maximizes inside the desk.",
    "Keyboard move and resize: focus the title and use the arrow keys (Shift for 40px steps), Enter maximizes; focus the grip and the arrows resize.",
    "Keeps every window inside the desk, also when the desk shrinks (a phone, a closed sidebar). When the default layout does not fit the desk, windows not moved yet cascade 24px apart so every title bar shows.",
  ],
  states: [
    { state: "Minimize", moves: "The body folds to the title bar", timing: "120ms out, 180ms back, ease out" },
    { state: "Maximize", moves: "The window jumps to the page (or desk) bounds over a dimmed backdrop", timing: "none" },
    { state: "Control hover", moves: "Glyphs fade in on the three dots", timing: "120ms" },
    { state: "Drag", moves: "The window follows the pointer with a deeper shadow", timing: "live" },
    { state: "Behind another window", moves: "Neutral dots, muted title, lighter shadow", timing: "120ms" },
    { state: "Reduced motion", moves: "Fold and glyph fades are instant", timing: "none" },
  ],
  worksWith: [
    { slug: "dialog", title: "Dialog", note: "Ask before closing a window with unsaved changes." },
    { slug: "device-frame", title: "Device Frame", note: "Alternative: a phone or laptop around a product shot instead of an app window." },
    { slug: "resizable", title: "Resizable", note: "Alternative: panes that split one area instead of floating windows." },
    { slug: "export-dialog", title: "Export Dialog", note: "Save the artifact a window shows." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- Each window is a group with aria-roledescription \"window\", named by its title; the controls are a group named \"Window controls\".",
        "- Every control is a button with the window in its name; Minimize and Maximize change to Show and Restore when used. The unsaved state is in Close's name, not only in the dot.",
        "- A minimized body is inert, so Tab skips it. Maximize does not trap focus: Escape restores it from anywhere on the page, and when focus leaves the window (Tab past its end) it comes back down, so nothing focused hides under it. A click on the backdrop restores it and puts focus back on the control that lifted it. A modal dialog opened over it keeps it lifted.",
        "- In a desk the title is a button described as \"Arrow keys move the window, with Shift in larger steps. Enter maximizes it.\"; the grip is a button that resizes with the arrows.",
        "- Dots are 12px drawn inside 24px targets.",
      ],
    },
  ],
  whenToUse: ["Framing a generated artifact, preview or tool output as its own object that people can fold, enlarge or close.", "A small workspace of several panes people arrange themselves."],
  whenNotToUse: ["A modal question: use a [Dialog](/docs/dialog).", "Fixed panes side by side: use [Resizable](/docs/resizable).", "A marketing shot of a device: use [Device Frame](/docs/device-frame)."],
};

export default meta;
