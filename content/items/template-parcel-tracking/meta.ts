import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-parcel-tracking",
  title: "Parcel Tracking",
  description:
    "The tracking page of a regional courier, where the whole company is one drawing cut open from customs to your doorstep and the white box is yours. The page stops at the room that has it. In the van, every brown box is a door, so the ones left before yours are the wait; each bay of the depot's shelf is a delivery day. Choose another day, a neighbour or a collection point and a dashed box shows where the parcel would go before anything is sent. Customs is paid line by line, a missed delivery says who rang and when they come back, a delivered parcel says who has it, and a number that is wrong is told apart from one that has not been scanned yet.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["The tracking page of a courier or a shop with its own vans", "Changing a delivery from the link in a text message", "Paying tax and duty on a parcel that is held", "Saying where a parcel is when it was not handed to you"],
  examples: [
    { title: "Parcel Tracking", controls: [], registry: ["template-parcel-tracking"] },
    { title: "Held at customs", controls: [], registry: ["template-parcel-tracking"] },
    { title: "By hand", controls: [], registry: ["template-parcel-tracking"] },
  ],
  registry: ["template-parcel-tracking"],
  props: [
    {
      rows: [
        { name: "courier", type: "Courier", default: "a made-up courier in Donegal", description: "The company and its rules: the letters of its numbers, `van` (minutes per door, and how many doors away a change is too late), `delivery` days, holidays and hours, collection `points` with hours and the largest parcel they take (`depot` marks the one the vans leave from), `customs` rates in hundredths of a percent, and `livery` for the colours of the van and the land around it. Money is in minor units." },
        { name: "api", type: "CourierApi", default: "a demo depot in the browser", description: "`find`, `verify`, `change`, `release` and `report`, all promises. `find` answers null for a number that was never scanned and rejects when it could not ask. The others return the parcel as it now stands; reject with an Error and its message is shown while the form stays as it was." },
        { name: "defaultParcel", type: "Parcel", description: "Opens on a parcel you already have, as from a link in a text." },
        { name: "defaultNumber", type: "string", description: "Or looks this number up as the page opens." },
        { name: "defaultTrusted", type: "boolean", default: "false", description: "The link is proof enough. Otherwise the end of the postal code is asked for before anything can be changed, and before the address, the neighbour or the code for the counter is shown." },
        { name: "now", type: "Date", default: "the demo's Tuesday, or the visitor's clock with your own api", description: "Where the clock starts. It runs on from there." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "parcel-tracking-data.ts", description: "COURIER, its types, six demo parcels and createDemoCourier. parcel-tracking-utils.ts holds the rules without React; section-drawing.tsx the drawing." },
      ],
    },
  ],
  handles: [
    "Answers in one sentence at the top: how many doors come before yours, who has it, or what it is waiting for. The hour is a window worked out from the doors left.",
    "Shows where it is and where it is going at once: a white box and a dashed one, in the same drawing.",
    "Tells three kinds of wrong number apart: one with a digit that is off (the check digit says so before anything is sent), one from another courier, and a good one that has not been scanned yet, with what to do about each.",
    "Picks the number out of a whole pasted text message.",
    "Only offers what can be done: days the vans drive and the parcel is kept for, points that have room for it, and nothing once the driver is too close. What is off the table says why.",
    "Says when a parcel can be collected from the van's round and the shop's own hours, so a shop that has closed by then offers the next day. One that is already on the depot's shelf can be fetched there in half an hour.",
    "Closes an open form when the van gets too close, says why, and lets the depot refuse a change the page did not know was late.",
    "Works out customs from the goods, the postage, the duty and your fee, and shows each line with what it is a part of.",
    "Asks for the end of the postal code before anything is changed, because anybody can read a number off a card.",
    "Takes a report when something is wrong, asks for the one check that solves most of them first, and names a date for the answer.",
  ],
  states: [
    { state: "A choice is looked at", moves: "The drawing slides to where the parcel would go and the dashed box travels there", timing: "900ms" },
    { state: "A door is done", moves: "Its box leaves the van and the count goes down; read again every half minute", timing: "500ms" },
    { state: "Out of customs", moves: "The white box moves from the cage to its bay in the depot", timing: "900ms" },
    { state: "On the road", moves: "The wheels turn, only while the drawing is on screen", timing: "loop" },
    { state: "Too late, refused, offline", moves: "A sentence under the button says what happened; nothing typed is lost", timing: "at once" },
    { state: "Reduced motion", moves: "The van stands still and boxes change place at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "card-input", title: "Card Input", note: "Installed with it. Pays customs." },
    { slug: "radio-group", title: "Radio Group", note: "Installed with it. Days and collection points." },
    { slug: "phone-input", title: "Phone Input", note: "Installed with it. The number to ring back." },
    { slug: "store-locator", title: "Store Locator", note: "When there are more collection points than fit in a list." },
    { slug: "delivery-tracker", title: "Delivery Tracker", note: "One order as a card, with a courier to message." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawing has one text alternative, the same answer as the heading, and can be scrolled with the arrow keys. Nothing in it has to be pressed.",
        "An answer moves focus to its heading, an error to the field or to the sentence that explains it.",
      ],
    },
    {
      title: "Your own courier",
      paragraphs: [
        "Never send the postal code, the full address or the code for the counter with an answer to `find`: check the postal code on your server in `verify`, remember that it was right, and send the rest with the `find` that follows. The demo keeps it all in the browser because it has nothing else.",
        "The customs rates are examples, and which ones apply depends on the goods and where they come from. The card fields are a demo too; put your payment provider's own fields in their place.",
        "`van.perStop` decides the window people plan their day around. Take it from last month's rounds, not from what the rounds should be.",
        "Headings use Trebuchet, which most systems have; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["You run the vans, or the courier gives you its scans.", "People should be able to change a delivery without ringing."],
  whenNotToUse: ["One order inside your own app: use [Delivery Tracker](/docs/delivery-tracker).", "Orders and returns of a shop: start from [Storefront](/docs/template-storefront)."],
};

export default meta;
