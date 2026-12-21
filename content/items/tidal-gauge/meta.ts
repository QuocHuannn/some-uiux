import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tidal-gauge",
  title: "Tidal Gauge",
  description:
    "How full something is, drawn as a round glass vessel of liquid. The surface drifts in two slow waves, the level glides to each new value and the liquid sloshes towards the side it moved, a bigger change sloshing harder. A tick ring frames the glass and the reading sits in a small pill in the middle. The liquid is a theme token, so it follows the palette in light and dark.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "A tank, a reservoir or a supply that literally fills and drains",
    "A savings goal, a fundraiser or a daily intake shown as one friendly vessel",
    "A single hero metric on a dashboard for people rather than operators",
  ],
  examples: [{ title: "Tidal Gauge", controls: ["Liquid", "Accent Chart 3 Chart 4"], registry: ["tidal-gauge", "button", "segmented-control"] }],
  registry: ["tidal-gauge"],
  props: [
    {
      rows: [
        { name: "value", type: "number", description: "The reading, held between 0 and max. Not a number counts as 0." },
        { name: "max", type: "number", default: "100", description: "The full vessel." },
        { name: "label", type: "string", description: "Accessible name, such as \"Rain tank\"." },
        { name: "color", type: "string", default: '"var(--chart-1)"', description: "Liquid colour, any CSS colour. The back wave, the glass tint and the rim are mixed from it." },
        { name: "size", type: "number", default: "192", description: "Width and height in px. The reading scales with it." },
        { name: "format", type: "(value, fraction) => string", default: '"62%"', description: "The text in the middle, also used as aria-valuetext." },
        { name: "showValue", type: "boolean", default: "true", description: "Hide the pill for a purely pictorial vessel; the value is still announced." },
        { name: "flowing", type: "boolean", default: "true", description: "Let the surface drift. false leaves a still surface; the slosh on change still plays." },
        { name: "className / style / …", type: "HTMLAttributes", description: "Passed to the outer element." },
      ],
    },
  ],
  handles: [
    "Renders role meter (a level, not task progress) with aria-valuenow, aria-valuemin, aria-valuemax and aria-valuetext from format.",
    "The level is one transform on the liquid, eased on the kit glide curve, so a new value mid-glide continues from where the surface is.",
    "The slosh is a damped tilt in the direction of the change; its size grows with the change and is capped, and a new change cancels the old one.",
    "The liquid layer overscans the glass on every side, so a tilt never shows an empty corner.",
    "The waves are two SVG tiles sliding by half their width, so the loop is seamless; they pause off screen and in hidden tabs.",
  ],
  states: [
    { state: "Rest", moves: "Two waves drift in opposite directions", timing: "9s and 5.5s loops" },
    { state: "Value change", moves: "Level glides; liquid tilts and settles", timing: "900ms glide; 1300ms slosh" },
    { state: "Empty / full", moves: "Surface at the bottom or above the glass", timing: "—" },
    { state: "Off screen or hidden tab", moves: "Waves paused", timing: "—" },
    { state: "Reduced motion", moves: "Still surface, level jumps, no slosh", timing: "0ms" },
  ],
  worksWith: [
    { slug: "gauge", title: "Gauge", note: "Use Gauge when the reading has zones and thresholds." },
    { slug: "segmented-control", title: "Segmented Control", note: "Switch between tanks or periods above the vessel." },
  ],
  notes: [
    {
      title: "Style",
      paragraphs: [
        "A friendly, expressive vessel, not an instrument. It reads at a glance but is imprecise between ticks; put the exact figure in text beside it, as the example does with litres.",
      ],
    },
    {
      title: "Tidal Gauge or Gauge",
      paragraphs: [
        "Gauge is the neutral meter: an arc with thresholds, zone words and ticks where zones begin, made to sit in rows on a status page. Tidal Gauge has no zones and shows one fill level as a liquid, for a single quantity that fills and drains.",
      ],
    },
  ],
  whenToUse: ["One fill level that people relate to as an amount of something: water, savings, a goal, a supply."],
  whenNotToUse: [
    "Dense data UI and rows of metrics: several moving vessels compete for attention; use Gauge or a bar.",
    "Readings with warning and danger zones: use Gauge, which names the zone in words.",
    "Values that can go negative or past the maximum: the vessel can only be empty or full.",
  ],
};

export default meta;
