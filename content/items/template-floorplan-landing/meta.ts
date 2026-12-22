import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-floorplan-landing",
  title: "Floorplan Landing",
  description:
    "A landing page for a house rented by the week, set like an architect's sheet. A serif masthead sits beside an ink floor plan that tips up into a model with its walls raised, with a numbered pin to pick each room. A section through the house follows the sun through the glass and the tide up the bank for any hour of three seasons, and the stay form books a week and confirms it.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A holiday house, cabin or apartment rented by the week", "A guesthouse or small hotel with a few rooms", "An architecture practice showing one project", "Any place whose plan is the selling point"],
  examples: [{ title: "Floorplan Landing", controls: [], registry: ["template-floorplan-landing"] }],
  registry: ["template-floorplan-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "Follow the page, or force warm paper (light) or peat and slate (dark)." },
        { name: "defaultRoom", type: "\"hearth\" | \"north\" | \"bunks\" | \"snug\" | \"deck\"", default: "\"hearth\"", description: "The room picked first." },
        { name: "onRequest", type: "(request: StayRequest) => void", description: "Called when the stay form is sent: week, guests, dog, name, email and the total in pounds." },
        { name: "Rooms and weeks", type: "ROOMS, WEEKS", description: "Rooms (name, area, ceiling, light, a sentence, their rectangle and pin on the sheet) in floorplan-landing-plan.tsx; weeks, prices and the dog fee in floorplan-landing.tsx. A made-up house; replace them with yours." },
      ],
    },
  ],
  handles: [
    "Uses the Site Header's pill variant: a bordered bar that narrows into a floating pill once the page scrolls.",
    "Draws the house as an ink floor plan in SVG: hatched earth walls, timber partitions, glazing, door swings, furniture, deck boards, dimension chains in millimetres, grid bubbles, a north point and a scale bar.",
    "Plan or Model: the model tips the sheet up in CSS 3D and raises the walls as stacked layers, with the picked room's tag standing above it. Reduced motion switches at once.",
    "Each room has a numbered pin on the drawing; the pins are a radio group (Tab reaches the picked one, arrow keys move and pick), and a click anywhere in a room picks it too. The room tints on the plan, and its name, sentence, floor, ceiling and light under the drawing are read out politely.",
    "A section through the hearth room: pick Midsummer, Equinox or Midwinter and drag the hour, or jump to high or low water. The sun climbs its arc, its light falls through the south glass onto the floor, and the water rises and falls on a twelve and a half hour tide. A sentence under the drawing says what it shows, its sun height, light depth and tide rolling to their new values.",
    "The stay form: four weeks as radio cards (a taken one is disabled), a guest stepper from one to four, a dog switch with its fee, name and email with errors in words that take the focus, a running total, and a confirmation that takes the focus and can go back to the form.",
  ],
  states: [
    { state: "Plan to model", moves: "The sheet tilts back and turns, the walls rise layer by layer and the room tag stands up", timing: "900 ms, ease out" },
    { state: "Hour or season change", moves: "The sun glides along its arc and the sentence's numbers roll", timing: "280 ms" },
    { state: "Form with problems", moves: "Each problem is written under its field and the first one takes the focus", timing: "none" },
    { state: "Request sent", moves: "The form gives way to the confirmation, which takes the focus", timing: "none" },
    { state: "Reduced motion", moves: "The model, the sun and the numbers change at once", timing: "none" },
  ],
  worksWith: [
    { slug: "site-header", title: "Site Header", note: "The pill variant floats over the sheet once the page scrolls." },
    { slug: "slider", title: "Slider", note: "The hour of the light and tide study." },
    { slug: "animated-number", title: "Animated Number", note: "The numbers in the section's sentence." },
    { slug: "form-field", title: "Form Field", note: "Name and email in the stay form, with their errors." },
    { slug: "segmented-control", title: "Segmented Control", note: "Plan or Model, and the season." },
  ],
  notes: [
    {
      title: "Type",
      paragraphs: ["Headlines use the system's serif (Iowan Old Style, Charter, then Georgia), so no web font is downloaded or licensed. Swap --fp-serif on the root for your own face."],
    },
    {
      title: "Focus targets",
      paragraphs: ["Sending the form moves the focus to the confirmation's heading; Change the request brings the form back and focuses the chosen week. A form with problems focuses its first invalid field."],
    },
  ],
  whenToUse: ["Selling or letting a place whose layout and light are the reason to come."],
  whenNotToUse: ["A software product: use [Platform Landing](/docs/template-platform-landing) or another product landing page."],
};

export default meta;
