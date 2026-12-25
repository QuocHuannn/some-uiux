import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-guesthouse",
  title: "Guesthouse",
  description:
    "The site of a small guesthouse, where the quilt is the calendar. Every room is a strip with a pattern of its own, every night a patch, and a patch that is missing is taken. Press a patch, or say when and with whom, and a thread runs round what works: one room, two rooms for a family, or a move halfway. The page knows the fewest nights, won't leave a lone night behind, says why a room is out and which dates would do, and adds up the whole price before it asks for anything. The stay can be changed and cancelled by the terms, and its time of arrival whenever the ferry is late.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A guesthouse, bed and breakfast or farm stay with two to eight rooms", "Holiday rooms that are all different and have rules of their own", "Taking bookings without a channel manager's calendar", "The page a booking mail links to, for changes"],
  examples: [
    { title: "Guesthouse", controls: [], registry: ["template-guesthouse"] },
    { title: "Three rooms in the hills", controls: [], registry: ["template-guesthouse"] },
    { title: "Two rooms, already booked", controls: [], registry: ["template-guesthouse"] },
  ],
  registry: ["template-guesthouse"],
  props: [
    {
      rows: [
        { name: "house", type: "House", default: "a made-up house with five rooms in Nova Scotia", description: "Everything on the page: `rooms` with rates, fewest nights, latest arrival and `quilt`, `seasons`, `closed` nights, `arrive` and `leave`, `dogFee`, `long` stays, `tax`, the `free` days for changes, and the texts. Money is in whole units of `currency`." },
        { name: "getTaken", type: "(from, to) => Promise<Taken[]>", default: "a made-up book", description: "Stays that other people have, by room, as the first night and the day of leaving. A rejection shows a message with Try again. Read again after every booking." },
        { name: "onBook", type: "(stay, card) => Promise<string>", description: "Books it and returns its number. Reject with an Error when the nights went or the card was turned down: the form stays, with your message." },
        { name: "onChange", type: "(stay) => Promise<void>", description: "Other nights, other rooms or another time of arrival. A rejection leaves the old stay standing and says so." },
        { name: "onCancel", type: "(stay) => Promise<void>", description: "Cancels it. What goes back to the card follows `house.free`." },
        { name: "defaultStay", type: "Stay", description: "Opens on a stay that is booked, as from the link in the mail." },
        { name: "defaultParty", type: "Partial<Party>", default: "two grown-ups", description: "Who is coming, before anybody says: `adults`, `children`, `dog`, `noStairs`." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "guesthouse-data.ts", description: "COUNTERPANE, its types and the demo book. guesthouse-utils.ts holds the rules, prices and dates without React; quilt.tsx the quilt and its eight patterns." },
      ],
    },
  ],
  handles: [
    "Picks nights straight off the quilt: the first press starts the shortest stay the room allows, a later patch makes it longer, another strip changes the room. Or takes dates from a date picker.",
    "Finds every way to sleep the party on those nights: one room, or two or three with a grown-up in each (press one of them and the other comes with it), and a change of room halfway when no room has all the nights.",
    "Keeps the house's rules: fewest nights by room and season, closed days, no lone night left between two stays, and a hole that is already there may be filled however short it is.",
    "Says why a room is out (who has which night, stairs, dogs, too small) and offers the nearest nights that do work, in one press.",
    "Shows the whole price before anything is asked: rooms by rate, weekend and season, a long stay, a dog, a town tax per person, what is due now and what is left for the house.",
    "Asks for the time of arrival and says what happens at the door then. A room above somebody's bedroom turns down a late one.",
    "Keeps the form when the nights went meanwhile or the card was turned down, and tells the two apart.",
    "Changes nights and rooms until the terms say so, with the old stay standing until the new one is confirmed; changes the time of arrival until late on the day itself, for people who are stuck on the way.",
    "Says what cancelling costs before it is pressed, and before the stay is booked if it is already inside those days.",
    "Works on the house's clock: tonight is for sale until the last person who could open the door goes to bed.",
  ],
  states: [
    { state: "Nights chosen", moves: "A white thread is sewn round the patches, one frame for each room", timing: "260ms" },
    { state: "Changing a stay", moves: "The nights you have are tacked with dots while the new ones are stitched", timing: "260ms" },
    { state: "Taken or closed", moves: "The patch is gone, and the backing with two tacks shows", timing: "at once" },
    { state: "Reading the book", moves: "All backing, breathing slowly", timing: "2s loop" },
    { state: "Booked", moves: "Your patches lie on their own, cut out of the quilt", timing: "260ms" },
    { state: "Reduced motion", moves: "The thread is there at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "date-range-picker", title: "Date Range Picker", note: "Installed with it. Dates for people who know them already." },
    { slug: "product-reviews", title: "Product Reviews", note: "Installed with it, as the guest book." },
    { slug: "add-to-calendar", title: "Add to Calendar", note: "Installed with it. The stay in the house's own time zone." },
    { slug: "card-input", title: "Card Input", note: "Installed with it. The card for the deposit." },
    { slug: "calendar", title: "Calendar", note: "One month for one thing, when there is only one room." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The quilt is one Tab stop. Arrow keys move by night and by room, in the direction they are drawn, and turn the page at its edge; Home and End go to its first and last night. Every patch is a button that says the room, the date and the price, or that it is taken.",
        "The answer to a press stands in a live region under the quilt, with the rooms as ordinary radio buttons. Booking, changing and cancelling move focus to the sentence that says what happened.",
      ],
    },
    {
      title: "Your own rooms",
      paragraphs: [
        "Give each room a pattern (`geese`, `pinwheel`, `cabin`, `star`, `petals`, `nine`, `diamond` or `steps`) and four cloths: the ground on weekdays and at the weekend, and the two that lie on it. Take the colours from the quilt that is really on the bed. A room without a photo shows its pattern large.",
        "The photos are in the docs site's `/demo/guesthouse/` folder; put your own paths in `photo`.",
      ],
    },
    {
      title: "Rules worth checking on your server",
      paragraphs: [
        "The page works from what `getTaken` said a moment ago. Run `trouble()` from guesthouse-utils.ts again where the booking is written, and reject with an Error when the nights went.",
        "A reference in a link is not a login. Send `defaultStay` only to somebody who has proved the stay is theirs.",
      ],
    },
  ],
  whenToUse: ["Up to about eight rooms that differ from each other.", "Rules such as fewest nights and lone nights matter to the house."],
  whenNotToUse: ["A hotel with forty rooms of one kind: ask for dates and list room types.", "Tables or appointments by the hour: start from [Restaurant](/docs/template-restaurant) or [Clinic Booking](/docs/template-clinic-booking)."],
};

export default meta;
