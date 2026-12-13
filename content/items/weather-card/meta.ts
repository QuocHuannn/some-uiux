import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "weather-card",
  title: "Weather Card",
  description: "A five-day forecast in one small card. The sky behind it changes with the weather (clear, cloudy, rain or storm), the day name morphs only where it differs, changed temperature digits pop into place, the icons move gently, and a pill slides along the row of days. Switches between Celsius and Fahrenheit without new data.",
  section: "Blocks",
  category: "Content",
  usedFor: ["A weather widget in a dashboard, sidebar or start page", "A local five-day outlook where the sky reads at a glance", "Flipping between °C and °F without fetching again"],
  examples: [
    { title: "Weather Card", controls: ["Place", "Unit", "Motion"], registry: ["weather-card"] },
    { title: "Cities and atmospheric states", controls: [], registry: ["weather-card"] },
  ],
  registry: ["weather-card"],
  props: [
    {
      rows: [
        { name: "place", type: "string", description: "The location named at the top of the card." },
        { name: "days", type: "WeatherForecastDay[]", default: "a sample week", description: "{ day, shortDay, icon, sky, condition, temp, high, low }, temperatures in Celsius. icon is sun, cloud, rain or bolt; sky is clear, cloudy, rain or storm." },
        { name: "value / defaultValue / onValueChange", type: "number / number / (index: number) => void", default: "- / 0 / -", description: "The selected day, controlled or as a starting point, and the change callback." },
        { name: "unit", type: "\"C\" | \"F\"", default: "\"C\"", description: "The unit shown. The data stays in Celsius and is converted on the fly." },
        { name: "paused", type: "boolean", default: "false", description: "Stops the sky and icon loops. They also stop on their own while the card is off screen." },
        { name: "className", type: "string", description: "Goes on the card, which is 300px wide and never wider than its container." },
      ],
    },
  ],
  handles: [
    "Cross-fades four sky layers (clear, cloudy, rain, storm), with drifting glows, slanted rain and an occasional lightning flash.",
    "Keeps the shared start and end of the day name in place (the \"day\" in Monday and Tuesday) and fades only the part that changes.",
    "Pops in only the temperature digits that changed, in tabular figures, so the big number never shifts sideways.",
    "Animates its outline icons (a turning sun, a floating cloud, falling drops, a flickering bolt) and slides a measured pill under the selected day.",
    "Works controlled or uncontrolled, with full arrow, Home and End keys, and pauses off screen and under reduced motion.",
  ],
  states: [
    { state: "Change sky", moves: "The gradients, glows, rain and flash cross-fade", timing: "760ms, ease in out" },
    { state: "Change day", moves: "The changing part of the day name fades while the rest glides into place", timing: "180ms fade, 280ms glide" },
    { state: "Temperature change", moves: "Changed digits rise in one after another", timing: "410ms on the spring, 45ms apart" },
    { state: "Day pill", moves: "Slides to the chosen day; it does not slide on first paint", timing: "280ms, ease out" },
    { state: "Reduced motion", moves: "Loops stop, rain and lightning hide, changes land at once", timing: "0ms" },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The day row is a tablist linked to the forecast panel. One tab sits in the Tab order and the arrow keys, Home and End move between days.",
        "Each tab's accessible name carries the full day, the condition and the temperature; the sky layers and icons are hidden from assistive technology.",
        "The split digits and morphing words are read as one clean string, such as \"23 degrees Celsius\".",
      ],
    },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "For a unit or city switch beside the card." },
    { slug: "now-playing", title: "Now Playing", note: "Another small card for a widget grid." },
  ],
  whenToUse: [
    "A compact five-day forecast in a dashboard, a start page or a side panel.",
    "When the sky and temperature should read at a glance and a unit switch is useful.",
  ],
  whenNotToUse: [
    "Weeks of climate data or hourly rain: use [Chart](/docs/chart).",
    "An atmospheric background behind a hero: use [Aurora](/docs/aurora).",
  ],
};

export default meta;
