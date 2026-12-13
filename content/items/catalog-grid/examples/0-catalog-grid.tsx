"use client";

import { CatalogGrid, type CatalogItem } from "@/components/ui/some-uiux/blocks/catalog/catalog-grid";
import { SKETCHES } from "../sketches";

export const title = "Catalog Grid";
export const flush = true;

const text = (value: string, cls = "") => <span className={"px-1 text-[16px] leading-[22px] font-medium text-foreground " + cls}>{value}</span>;

const ITEMS: CatalogItem[] = [
  { id: "token-stream", title: "Token Stream", category: "Text Animation", thumb: text("Tasklane fits the $9 cap and your team.", "text-left") },
  { id: "shimmer-text", title: "Shimmer Text", category: "Text Animation", thumb: text("Reading three pricing pages...", "text-left") },
  { id: "gradient-text", title: "Gradient Text", category: "Text Animation", thumb: text("Agents at work", "text-center font-medium text-foreground/70") },
  { id: "decode-text", title: "Decode Text", category: "Text Animation", thumb: text("Agents at work", "text-center") },
  { id: "word-rotate", title: "Word Rotate", category: "Text Animation", thumb: text("Built for agents", "text-center") },
  { id: "number-ticker", title: "Number Ticker", category: "Text Animation", thumb: text("$48,210", "text-center") },
  { id: "typewriter", title: "Typewriter", category: "Text Animation", thumb: text("Summarize #support|", "text-center") },
  { id: "emoji-lens", title: "Emoji Lens", category: "Text Animation", thumb: text("Agents at work", "text-center"), pro: true },
  { id: "button", title: "Button", category: "Actions", thumb: SKETCHES["button"] },
  { id: "social-button", title: "Social Button", category: "Actions", thumb: SKETCHES["social-button"] },
  { id: "hold-button", title: "Hold Button", category: "Actions", thumb: SKETCHES["hold-button"], isNew: true },
  { id: "action-button", title: "Action Button", category: "Actions", thumb: SKETCHES["action-button"], isNew: true },
  { id: "dropdown", title: "Dropdown", category: "Overlays", thumb: SKETCHES["dropdown"] },
  { id: "menu", title: "Menu", category: "Overlays", thumb: SKETCHES["menu"] },
  { id: "context-menu", title: "Context Menu", category: "Overlays", thumb: SKETCHES["context-menu"] },
  { id: "segmented-control", title: "Segmented Control", category: "Actions", thumb: SKETCHES["segmented-control"], hint: "Pick a segment" },
  { id: "theme-toggle", title: "Theme Toggle", category: "Actions", thumb: SKETCHES["theme-toggle"] },
  { id: "toggle-group", title: "Toggle Group", category: "Actions", thumb: SKETCHES["toggle-group"] },
  { id: "user-menu", title: "User Menu", category: "Actions", thumb: SKETCHES["user-menu"] },
  { id: "input", title: "Input", category: "Forms", thumb: SKETCHES["input"] },
  { id: "textarea", title: "Textarea", category: "Forms", thumb: SKETCHES["textarea"] },
  { id: "select", title: "Select", category: "Forms", thumb: SKETCHES["select"] },
  { id: "combobox", title: "Combobox", category: "Forms", thumb: SKETCHES["combobox"] },
  { id: "checkbox", title: "Checkbox", category: "Forms", thumb: SKETCHES["checkbox"] },
  { id: "radio-group", title: "Radio Group", category: "Forms", thumb: SKETCHES["radio-group"] },
  { id: "switch", title: "Switch", category: "Forms", thumb: SKETCHES["switch"], hint: "Press to toggle" },
  { id: "slider", title: "Slider", category: "Forms", thumb: SKETCHES["slider"], hint: "Drag the handle" },
  { id: "file-drop", title: "File Drop", category: "Forms", thumb: SKETCHES["file-drop"] },
  { id: "calendar", title: "Calendar", category: "Forms", thumb: SKETCHES["calendar"] },
  { id: "time-slots", title: "Time Slots", category: "Forms", thumb: SKETCHES["time-slots"], isNew: true, hint: "Pick a slot, then confirm" },
  { id: "date-picker", title: "Date Picker", category: "Forms", thumb: SKETCHES["date-picker"] },
  { id: "date-range-picker", title: "Date Range Picker", category: "Forms", thumb: SKETCHES["date-range-picker"] },
  { id: "otp-input", title: "OTP Input", category: "Forms", thumb: SKETCHES["otp-input"] },
  { id: "password-field", title: "Password Field", category: "Forms", thumb: SKETCHES["password-field"] },
  { id: "password-strength", title: "Password Strength", category: "Forms", thumb: SKETCHES["password-strength"] },
  { id: "secret-field", title: "Secret Field", category: "Forms", thumb: SKETCHES["secret-field"], isNew: true },
  { id: "question-card", title: "Question Card", category: "Forms", thumb: SKETCHES["question-card"] },
  { id: "dialog", title: "Dialog", category: "Overlays", thumb: SKETCHES["dialog"] },
  { id: "sheet", title: "Sheet", category: "Overlays", thumb: SKETCHES["sheet"] },
  { id: "drawer", title: "Drawer", category: "Overlays", thumb: SKETCHES["drawer"] },
  { id: "floating-dock", title: "Floating Dock", category: "Overlays", thumb: SKETCHES["floating-dock"], proVariants: true },
  { id: "command-menu", title: "Command Menu", category: "Overlays", thumb: SKETCHES["command-menu"] },
  { id: "popover", title: "Popover", category: "Overlays", thumb: SKETCHES["popover"] },
  { id: "tooltip", title: "Tooltip", category: "Overlays", thumb: SKETCHES["tooltip"], isNew: true },
  { id: "hover-card", title: "Hover Card", category: "Overlays", thumb: SKETCHES["hover-card"] },
  { id: "toast", title: "Toast", category: "Overlays", thumb: SKETCHES["toast"] },
  { id: "tabs", title: "Tabs", category: "Navigation", thumb: SKETCHES["tabs"] },
  { id: "stepper", title: "Stepper", category: "Navigation", thumb: SKETCHES["stepper"] },
  { id: "breadcrumb", title: "Breadcrumb", category: "Navigation", thumb: SKETCHES["breadcrumb"] },
  { id: "pagination", title: "Pagination", category: "Navigation", thumb: SKETCHES["pagination"] },
  { id: "avatar", title: "Avatar", category: "Data display", thumb: SKETCHES["avatar"], isNew: true },
  { id: "heading-mark", title: "Heading Mark", category: "Data display", thumb: SKETCHES["heading-mark"], isNew: true },
  { id: "comment", title: "Comment", category: "Data display", thumb: SKETCHES["comment"], isNew: true },
  { id: "data-table", title: "Data Table", category: "Data display", thumb: SKETCHES["data-table"] },
  { id: "filter-chips", title: "Filter Chips", category: "Data display", thumb: SKETCHES["filter-chips"] },
  { id: "chart", title: "Chart", category: "Data display", thumb: SKETCHES["chart"], proVariants: true, hint: "Hover for values" },
  { id: "uptime-bar", title: "Uptime Bar", category: "Data display", thumb: SKETCHES["uptime-bar"] },
  { id: "heatmap", title: "Heatmap", category: "Data display", thumb: SKETCHES["heatmap"] },
  { id: "timeline-scrubber", title: "Timeline Scrubber", category: "Data display", thumb: SKETCHES["timeline-scrubber"] },
  { id: "animated-number", title: "Animated Number", category: "Data display", thumb: SKETCHES["animated-number"] },
  { id: "sortable", title: "Sortable", category: "Data display", thumb: SKETCHES["sortable"] },
  { id: "carousel", title: "Carousel", category: "Data display", thumb: SKETCHES["carousel"] },
  { id: "empty", title: "Empty", category: "Data display", thumb: SKETCHES["empty"] },
  { id: "badge", title: "Badge", category: "Data display", thumb: SKETCHES["badge"] },
  { id: "tag", title: "Tag", category: "Data display", thumb: SKETCHES["tag"] },
  { id: "card", title: "Card", category: "Data display", thumb: SKETCHES["card"] },
  { id: "kbd", title: "Kbd", category: "Data display", thumb: SKETCHES["kbd"] },
  { id: "priority-bars", title: "Priority Bars", category: "Data display", thumb: SKETCHES["priority-bars"] },
  { id: "code-block", title: "Code Block", category: "Data display", thumb: SKETCHES["code-block"] },
  { id: "separator", title: "Separator", category: "Data display", thumb: SKETCHES["separator"] },
  { id: "resizable-panels", title: "Resizable Panels", category: "Data display", thumb: SKETCHES["resizable-panels"] },
  { id: "alert", title: "Alert", category: "Data display", thumb: SKETCHES["alert"] },
  { id: "progress", title: "Progress", category: "Feedback", thumb: SKETCHES["progress"] },
  { id: "accordion", title: "Accordion", category: "Feedback", thumb: SKETCHES["accordion"] },
  { id: "skeleton", title: "Skeleton", category: "Feedback", thumb: SKETCHES["skeleton"] },
  { id: "spinner", title: "Spinner", category: "Feedback", thumb: SKETCHES["spinner"] },
  { id: "status-dot", title: "Status Dot", category: "Feedback", thumb: SKETCHES["status-dot"] },
  { id: "save-state", title: "Save State", category: "Feedback", thumb: SKETCHES["save-state"], isNew: true },
  { id: "shine-border", title: "Shine Border", category: "Effects", thumb: SKETCHES["shine-border"] },
  { id: "custom-cursor", title: "Custom Cursor", category: "Effects", thumb: SKETCHES["custom-cursor"] },
  { id: "parallax-card", title: "Parallax Card", category: "Effects", thumb: SKETCHES["parallax-card"] },
  { id: "fan-stack", title: "Fan Stack", category: "Effects", thumb: SKETCHES["fan-stack"] },
  { id: "marquee", title: "Marquee", category: "Effects", thumb: SKETCHES["marquee"], isNew: true },
];

const CATEGORIES = ["Actions", "Forms", "Overlays", "Navigation", "Data display", "Feedback", "Effects", "Text Animation"];

export default function CatalogGridExample() {
  return (
    <div className="px-8 pt-[39px] pb-[42px]">
      <CatalogGrid items={ITEMS} categories={CATEGORIES} tiers={false} onSelect={() => {}} />
      <p className="mt-6 font-mono text-[11px] text-muted-foreground">Pick a tab or a card</p>
    </div>
  );
}
