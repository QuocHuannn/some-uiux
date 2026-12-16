import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sheet-stack",
  title: "Sheet Stack",
  description:
    "Drill-down sheets that pile up instead of replacing each other. Each level opens on top of the last while the ones below shrink back, dim and peek out above it, so the way back stays in sight. On narrow screens they rise from the bottom and close with a pull or a flick; on wide ones they are centred dialogs. Back names the level it returns to, and focus always lands where it should.",
  section: "Components",
  category: "Overlays",
  usedFor: ["Drilling into settings, filter groups or account details a step at a time", "Picking an item, then its options, then one option's choices", "Mobile-first flows that also need to work as dialogs on desktop"],
  examples: [{ title: "Sheet Stack", controls: ["Shape", "Fit width Bottom Centred"], registry: ["sheet-stack", "button", "segmented-control"] }],
  registry: ["sheet-stack"],
  props: [
    {
      title: "SheetStack",
      rows: [
        { name: "children", type: "ReactNode", description: "Page content, triggers and every StackedSheet, each declared once." },
        { name: "stack / defaultStack / onStackChange", type: "string[]", default: "- / [] / -", description: "Open ids, bottom first. Pass stack to own it, or defaultStack for the first render." },
        { name: "mode", type: "\"auto\" | \"sheet\" | \"dialog\"", default: "\"auto\"", description: "auto: bottom sheets below the breakpoint, centred dialogs from it." },
        { name: "breakpoint", type: "number", default: "600", description: "Switch point in px for auto: measured on the container when contained, on the window otherwise." },
        { name: "contained", type: "boolean", default: "false", description: "Cover only the closest positioned parent and keep page scroll unlocked (previews, panes, embedded tools)." },
      ],
    },
    {
      title: "StackedSheet",
      rows: [
        { name: "id / title", type: "string", description: "Required. The id push and the trigger use; the title is the heading and the dialog's name." },
        { name: "description", type: "string", description: "Subtitle text, also used as the dialog's aria-describedby." },
        { name: "children / footer", type: "ReactNode", description: "The scrolling body, and a row pinned under it for the main action." },
        { name: "backLabel", type: "string", default: "title", description: "Name used for this level on the Back button of the next one." },
        { name: "dismissible", type: "boolean", default: "true", description: "Pull down or flick to close this level." },
        { name: "className / ref", type: "string / Ref<HTMLDivElement>", description: "On the panel." },
      ],
    },
    {
      title: "StackedSheetTrigger and useSheetStack",
      rows: [
        { name: "StackedSheetTrigger sheet", type: "string", description: "Pushes that sheet when pressed, and is where focus lands again when it closes. Takes every button attribute; preventDefault in onClick skips the push." },
        { name: "useSheetStack()", type: "{ stack, push, pop, popTo, close }", description: "Stack controls for any button, in a sheet or on the page. Pushing an id that is already open goes back to that level." },
      ],
    },
  ],
  handles: [
    "Every level under the top one shrinks by 6% per step, rises 12px (sheets) or 16px (dialogs) so its edge shows, and darkens; only the top level is modal and the rest are inert",
    "A downward pull on the top level's header drags it along (upward pulls meet resistance) and brings the next level forward; letting go beyond 30% of its height or with a quick flick dismisses it, anything less settles it back. Put data-su-no-drag on header content that needs its own gestures",
    "Focus follows the stack: into each level as it appears (its Back or Close button), and back to the trigger that opened a level once that level is gone, wherever the trigger sits",
    "Escape closes only the top level, the scrim closes the top level, Back pops one, and Close becomes Close all once more than one level is open",
    "The more levels are open, the less height a new one may take, keeping room for the edges below; long content scrolls within the level while its footer stays put",
    "While any level is up the page underneath cannot scroll; contained stacks leave page scroll alone",
  ],
  states: [
    { state: "Level opens", moves: "Rises from the bottom (sheet) or grows from 96% (dialog); the ones below step back", timing: "410ms glide / 180ms" },
    { state: "Level closes", moves: "Drops off the bottom or shrinks away; the one below steps forward", timing: "280ms / 180ms" },
    { state: "Pull", moves: "Top level follows the hand; the next one eases forward", timing: "none" },
    { state: "Reduced motion", moves: "No travel, no depth scale; levels fade and the dim marks the ones below", timing: "160ms" },
  ],
  worksWith: [
    { slug: "sheet", title: "Sheet", note: "A single panel from any edge on the native dialog element." },
    { slug: "responsive-dialog", title: "Responsive Dialog", note: "One dialog that becomes a drawer on phones." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every level is a dialog: its title names it and its description describes it. aria-modal goes on the top level alone, while the page and the levels under it are inert. Tab and Shift+Tab cycle inside the top level. Back is named \"Back to …\" with the level it returns to; Close reads \"Close all\" when it closes several.",
        "The grabber and the drag are extras: every way out also works by keyboard (Escape, Back, Close).",
      ],
    },
  ],
  whenToUse: ["Two to four levels of drill-down where the parent should stay in view.", "Flows that should rise from the bottom edge on a phone and sit centred on a laptop."],
  whenNotToUse: ["One level with no nesting: use [Sheet](/docs/sheet) or [Responsive Dialog](/docs/responsive-dialog).", "Deep navigation or anything people bookmark: use pages."],
};

export default meta;
