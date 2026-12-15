import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "choice-cards",
  title: "Choice Cards",
  description: "Options as a grid of cards you pick one or several of: an icon, a title with a badge, supporting text and a price or note, with a radio or check in the corner. Native radios and checkboxes inside, with a most-and-least count for several.",
  section: "Components",
  category: "Forms",
  usedFor: ["Picking a plan or a tier", "Onboarding questions: what will you build, how big is your team", "A deploy region or a model size", "Several features or integrations to turn on at once"],
  examples: [
    { title: "Choice Cards", controls: [], registry: ["choice-cards"] },
    { title: "Gliding selection and prices", controls: ["Ring", "Glides Static"], registry: ["choice-cards"] },
  ],
  registry: ["choice-cards"],
  props: [
    {
      rows: [
        { name: "options", type: "ChoiceCardOption[]", description: "value, label, description, icon, badge, meta (a price or a note), disabled, disabledReason (shown in place of the description while disabled)." },
        { name: "type", type: "\"single\" | \"multiple\"", default: "\"single\"", description: "Radios for one choice, checkboxes for several." },
        { name: "value / defaultValue / onValueChange", type: "string | string[]", description: "One value, or an array in the options' order." },
        { name: "min / max", type: "number", description: "multiple only. Past max the boxes of the other cards fade and a pick is refused with a note; min keeps the last ones ticked. A count shows beside the legend." },
        { name: "columns", type: "\"auto\" | 1 | 2 | 3 | 4", default: "\"auto\"", description: "auto fits as many 13rem columns (10rem for tiles) as there is room for; a number applies from 640px, with one column on phones (two for tiles and for 4)." },
        { name: "layout", type: "\"row\" | \"tile\"", default: "\"row\"", description: "Icon beside the text, or on top for onboarding-style tiles." },
        { name: "indicator", type: "boolean", default: "true", description: "The radio or check in the corner." },
        { name: "metaPosition", type: "\"inline\" | \"footer\"", default: "\"inline\"", description: "inline: meta on the right of the title row. footer: meta large under the text, on one line across a row of cards even when a description wraps, for prices." },
        { name: "glide", type: "boolean", default: "false", description: "One choice only: a single selection ring glides from card to card on the glide spring, so the eye follows the change. A resize puts it in place at once." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "Card padding and type." },
        { name: "legend / description / aria-label", type: "ReactNode / ReactNode / string", description: "Names and describes the group (a fieldset and legend)." },
        { name: "error", type: "ReactNode", description: "A red message under the cards, read with the group." },
        { name: "name / required / disabled", type: "string / boolean / boolean", description: "Native form behaviour: radios share the name, required asks for one, disabled turns off the whole group." }
      ]
    }
  ],
  handles: [
    "The whole card is the hit area: a <label> around a visually hidden native radio or checkbox, so forms submit it and screen readers hear a radio or checkbox with its title and description.",
    "One choice: Tab enters on the chosen card and the arrow keys move and select, skipping disabled cards. Several: each card is a Tab stop and Space toggles it.",
    "With max reached the boxes of the unticked cards fade, a further pick is refused and the reason is shown and announced; min refuses unticking the last ones.",
    "Keeps the value in the options' order, whatever order the cards were ticked in.",
    "Fills columns to the width it has, and drops to one column on phones when a count is set.",
    "With glide, one ring travels between cards (across rows and columns too) and retargets mid-flight when the arrow keys move faster than it lands.",
    "A disabled card can say why (disabledReason) in place of its description, and its price fades with it."
  ],
  states: [
    { state: "Unchecked", moves: "Hairline ring, card fill; hover tints the fill", timing: "none" },
    { state: "Checked", moves: "Primary ring and a light primary tint; the corner radio or check fills; the icon square tints", timing: "120ms, ease out" },
    { state: "Keyboard focus", moves: "A focus outline around the card, apart from the checked ring", timing: "none" },
    { state: "Checked, glide", moves: "One ring glides to the new card while its fill tints", timing: "glide spring (410ms); 120ms tint" },
    { state: "At max", moves: "The boxes of unticked cards fade and their cursor shows not-allowed; the count turns to full ink", timing: "120ms, ease out" },
    { state: "Disabled", moves: "Dimmed to 50%, not reachable by keyboard", timing: "none" },
    { state: "Reduced motion", moves: "Colours change without the fade; the gliding ring jumps", timing: "none" }
  ],
  worksWith: [
    { slug: "radio-group", title: "Radio Group", note: "Alternative: a short vertical list of plain choices." },
    { slug: "checkbox", title: "Checkbox", note: "Alternative: many small yes-or-no options in a list." },
    { slug: "segmented-control", title: "Segmented Control", note: "Alternative: two to four short options in one row." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The group is a fieldset named by its legend, described by its description, error and count. Each card's description is tied to its input with aria-describedby. The focus outline sits outside the card and differs from the checked ring, so focus and selection never look the same. Refusals past max or min go to a polite live region."
      ]
    }
  ],
  whenToUse: ["A few options that need a description, an icon or a price to choose well."],
  whenNotToUse: ["More than about eight options: use a [Combobox](/docs/combobox).", "Plain short choices: a [Radio Group](/docs/radio-group) or [Segmented Control](/docs/segmented-control) takes less room."]
};

export default meta;
