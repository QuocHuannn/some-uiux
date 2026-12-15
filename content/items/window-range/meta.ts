import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "window-range",
  title: "Window Range",
  description:
    "A frame laid over an area chart for picking a stretch of time. Pull a handle to make the frame wider or narrower within its limits, grab the middle to slide it, or throw it and watch it coast to a stop; a tap beside it moves it under the finger. Data outside the frame fades back so the chosen stretch stands out, the date labels above tick over to their new values, swapping the series reshapes the curve smoothly, and an optional pulse marks a reading that is still coming in.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "A billing or metering period chosen over the consumption curve itself",
    "Picking an incident window over request rates or error counts before drilling in",
    "A compact selector that feeds totals, a table or a larger chart elsewhere on the page",
  ],
  examples: [
    { title: "Window Range", controls: ["Meter", "Electricity Water", "Live", "On Off", "State", "Default Disabled"], registry: ["window-range"] },
    { title: "Density and limits", controls: ["Data", "Hours Weeks Months Flat", "Height", "Compact Default Tall"], registry: ["window-range"] },
  ],
  registry: ["window-range"],
  props: [
    {
      rows: [
        { name: "data", type: "readonly number[]", description: "Values to plot, evenly spaced from min (first) to max (last). Passing a different array animates the curve into its new shape. Required." },
        { name: "value / defaultValue", type: "[number, number]", default: "final 25% of the domain", description: "Selection as [start, end] in domain units, snapped to the grid and kept inside the span limits. A new value from the parent animates the frame." },
        { name: "onValueChange", type: "(value) => void", description: "Fires for each new selection: while dragging, while coasting and per key press. Handy for live totals." },
        { name: "onValueCommit", type: "(value) => void", description: "Fires once movement has stopped after any interaction. Load the data for the period here." },
        { name: "min / max", type: "number", default: "0 / data.length − 1", description: "Domain bounds. Daily data usually means min 0 with a formatValue that maps the index to a date." },
        { name: "step", type: "number", default: "1", description: "Grid both ends snap to, measured from min." },
        { name: "largeStep", type: "number", default: "(max − min) / 10", description: "Jump for PageUp, PageDown and Shift+arrow, for a handle or the whole frame." },
        { name: "minSpan / maxSpan", type: "number", default: "one step / the full domain", description: "Narrowest and widest selection (end − start). Dragging a handle beyond them stretches and snaps back." },
        { name: "formatValue", type: "(value) => string", default: "en-US, step decimals", description: "Text for the left and right labels and for aria-valuetext, e.g. \"4 Mar\"." },
        { name: "formatSpan", type: "(span) => string", description: "Text for the centre label, given end − start (e.g. span => `${span + 1} days`). Without it the centre label is not shown." },
        { name: "ticks", type: "{ value, label }[]", description: "Axis captions under the plot (month starts, week numbers…). Captions that would overlap the previous one are skipped; the first and last are pulled inside the box." },
        { name: "label", type: "string", default: "\"Date range\"", description: "Accessible name of the group; the sliders are called \"<label>, start\", \"<label>, window\" and \"<label>, end\"." },
        { name: "live", type: "boolean", default: "false", description: "Adds a pulsing marker on the newest reading for a feed that is still updating. The pulse stops while offscreen." },
        { name: "height", type: "number", default: "112", description: "Plot height in px, clamped to 64–240." },
        { name: "disabled", type: "boolean", description: "Fades the control; pointer and keyboard do nothing." },
        { name: "id / className", type: "string", description: "Applied to the root element." },
      ],
    },
  ],
  handles: [
    "Handles track the pointer exactly, respect minSpan/maxSpan, and stretch elastically when pulled beyond a limit or off the chart, springing back on release",
    "Throws keep their momentum: the stopping point is estimated like a scrolling list, rounded to the grid, and reached by a spring that starts at the release speed; the value updates as it travels and the commit fires when it rests",
    "Catching a coasting frame freezes it on the spot",
    "Tapping beside the frame slides it so the tap is in its centre, and continuing the drag carries it along",
    "Labels roll only the digits and words that changed, in the direction of travel, and switch instantly while a hand or a coast is moving the frame",
    "Preset buttons or any parent-driven value animate the frame to the new period",
    "A new series, even one with a different length, reshapes the curve from what is currently drawn",
    "A key press with nowhere to go gives the frame a small push so the press registers",
    "Handles from a flat line to several hundred points; at narrow widths overlapping captions drop out",
    "Touch: horizontal drags move the frame and vertical swipes keep scrolling; each handle is a 24px target extending 12px outward",
  ],
  states: [
    { state: "Idle", moves: "Faded curve outside the frame, full color inside", timing: "still" },
    { state: "Resize / slide", moves: "Frame and reveal track the pointer exactly; labels switch without rolling", timing: "every frame" },
    { state: "Beyond a limit", moves: "The frame stretches up to 18px against growing resistance and springs back on release", timing: "critically damped, ~200ms" },
    { state: "Coasting", moves: "The frame slows from the throw speed onto a grid value, softly bumping an end", timing: "coast spring, 0.5–1s" },
    { state: "Animated move", moves: "Keys, taps and parent values move the frame on a softer spring; labels roll", timing: "~400ms, labels 280ms" },
    { state: "Series change", moves: "Line and fill reshape from the previous curve", timing: "morph spring, ~450ms" },
    { state: "Live", moves: "Marker on the newest reading with an expanding ring", timing: "1s loop, paused offscreen" },
    { state: "Disabled", moves: "50% opacity; no input accepted", timing: "still" },
    { state: "Reduced motion", moves: "Frame jumps to each value; no coast, stretch, roll, reshape or pulse; keys and labels still work", timing: "0ms" },
  ],
  worksWith: [
    { slug: "brush-chart", title: "Brush chart", note: "For zooming a long, detailed chart rather than picking a period." },
    { slug: "date-range-picker", title: "Date Range Picker", note: "Next to it, for typing or clicking exact dates." },
    { slug: "segmented-control", title: "Segmented Control", note: "Shortcut periods (week, month, quarter) that set the value." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Focus order: start handle, frame, end handle. Arrow keys move a focused handle one grid step, or slide the whole frame when the frame is focused. PageUp, PageDown or Shift+arrow use the large step. Home and End send the frame to the beginning or end of the domain, or a handle as far as the span limits let it go.",
        "A pointer press focuses the part it hit without drawing an outline, so the keyboard picks up from there; keyboard focus shows the kit's focus ring.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The root is role=\"group\" containing three role=\"slider\" elements. A handle's aria-valuetext is its formatted date and its min/max already account for the span limits. The frame announces its whole period, for example \"4 Mar to 31 Mar\", and its value range is every start position it can reach.",
        "The plot, the frame and the rolling labels are aria-hidden; the sliders expose every value. The time axis always runs left to right, on right-to-left pages too.",
      ],
    },
  ],
  whenToUse: [
    "Picking a period while the shape of the data is visible: metering, usage, incidents, up to a few hundred points.",
    "A small control whose selection drives totals, a table or a larger chart nearby.",
  ],
  whenNotToUse: [
    "Exact dates from a calendar, or ranges that span years: use [Date Range Picker](/docs/date-range-picker).",
    "Zooming a large detailed chart with events in place: use [Brush chart](/docs/brush-chart).",
    "A numeric range with no series to show: use [Slider](/docs/slider) or [Lens Range](/docs/lens-range).",
  ],
};

export default meta;
