import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-band",
  title: "Band",
  description:
    "The website of a working band where you hear the record from the place you would stand. The page is the floor plan of a room on the tour, seen from the lights, every room to the same scale and with one dot for each ticket sold. The cross is you: drag it towards the organ and the organ gets louder, walk to the back and the room takes over, and at a sold-out show you stand in the queue outside and hear the band through the wall. Shows sort by distance from your town with their ticket state, and tickets, records and shirts share one basket. The songs are played by a small synthesiser in the browser, so there is no audio file to host.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A band, duo or solo artist on tour", "A record release with something to listen to on the page", "A small venue or festival that sells its own tickets", "A merch table with sizes and stock"],
  examples: [
    { title: "Band", controls: [], registry: ["template-band"] },
    { title: "Two people in a kitchen", controls: [], registry: ["template-band"] },
    { title: "The night itself", controls: [], registry: ["template-band"] },
  ],
  registry: ["template-band"],
  props: [
    {
      rows: [
        { name: "band", type: "Band", default: "a made-up surf band from Brno", description: "Everything on the page. `members` say who plays which part and where they stand, `songs` is the record as text, `items` the merch with stock per variant, `tickets`, `post` and `towns` the rules of the basket and the list, `paper` the colour of the page. Money is in cents." },
        { name: "getShows", type: "(today) => Promise<Show[]>", default: "made-up dates from today on", description: "The tour. Each show has its room in metres, what is sold, and `cancelled`, `saleFrom` or `waiting` when they apply. Read again after every order. A rejection shows a message with Try again." },
        { name: "onOrder", type: "(order, card) => Promise<string>", default: "a made-up bank", description: "Charges the card and returns the order number. Reject with an Error to keep the basket and show its message." },
        { name: "onWait", type: "(show, email, count) => Promise<number>", description: "Joins the waiting list of a full show and returns the place on it." },
        { name: "defaultShow / defaultTown", type: "string / Town", default: "the first show with tickets / -", description: "Opens on a show, as from a poster, or sorts by distance from the start." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Songs", type: "music.ts", description: "`Song` is chords, beats and melodies written as text. `createPlayer` plays them and `scheduleStep` takes any audio context, so a song can be rendered offline." },
        { name: "Data", type: "band-data.ts", description: "BAND, its types, the songs, rooms and the demo tour. band-utils.ts holds distances, ticket states, the basket and the mix without React." },
      ],
    },
  ],
  handles: [
    "Sorts the tour by distance from a town or from where the browser says you are, and says so when nothing is close.",
    "Tells seven kinds of show apart: on sale, nearly gone, sold out, waiting list joined, not on sale yet, cancelled and over.",
    "Changes the sound with the place: level and side for each player, less treble towards the back, and the echo of each room.",
    "Keeps you out of walls, the stage, the bar and the pillars, wherever you drag.",
    "Puts tickets and merch in one basket, stops at the stock and the limit per person, and drops the postage when the parcel can wait at a show in the basket.",
    "Says what changed when tickets go while somebody is paying: the line is marked, nothing is charged, and nothing typed is lost.",
    "Runs a waiting list with a place in it, and lets people leave it.",
    "Plays the record even when the list of shows does not load, from wherever the slider was put.",
    "Goes on playing while you read: a small player follows at the foot of the page, and the record moves to the next song by itself.",
    "Explains itself when the browser gives no sound or no position.",
  ],
  states: [
    { state: "Show picked", moves: "Its room fades in with its crowd, and your cross goes to your place in it", timing: "380ms" },
    { state: "Playing", moves: "A lamp over each player follows their own level, the crowd nods on the beat, the record turns", timing: "live" },
    { state: "Moved", moves: "The mix follows the cross without a jump; the bars show how loud each player is there", timing: "80ms" },
    { state: "Sold out", moves: "The cross walks out to the queue and the sound goes dull", timing: "300ms" },
    { state: "Cancelled", moves: "The lights are on, the stage is empty and the music stops", timing: "at once" },
    { state: "Off screen", moves: "Lamps and crowd rest; the music goes on", timing: "at once" },
    { state: "Reduced motion", moves: "No nodding, no lamps, no turning; sound and positions are the same", timing: "0ms" },
  ],
  worksWith: [
    { slug: "responsive-dialog", title: "Responsive Dialog", note: "Installed with it. The basket: a dialog, or a drawer on a phone." },
    { slug: "add-to-calendar", title: "Add to Calendar", note: "Installed with it. For a show, a ticket or the moment sales open." },
    { slug: "card-input", title: "Card Input", note: "Installed with it. Card number, expiry and code, checked as they are typed." },
    { slug: "media-player", title: "Media Player", note: "If you would rather play recordings than notes." },
    { slug: "seat-map", title: "Seat Map", note: "For rooms with numbered seats." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The cross is two sliders on one spot: left and right on one, towards and away from the stage on the other. Their value is the same sentence that stands under the floor, such as \"4 m from the stage, organ on top\".",
        "Sound never starts by itself, and everything it tells is also there to see: the bars, the sentence, the state on each show. On a touch screen only the cross is dragged, so the page scrolls over the floor; a tap on the floor moves you there.",
      ],
    },
    {
      title: "Your own music",
      paragraphs: [
        "Write songs in the same text form, or keep the room and swap the source: give each player one recorded stem, connect it to that player's bus from `buildDesk`, and the position does the rest. Stems have to start on the same sample to stay together.",
        "Browsers only allow sound after a press. When the audio context does not start within a second and a half, the page says so.",
      ],
    },
    {
      title: "Selling for real",
      paragraphs: [
        "The demo keeps its own count. Return what is really left from `getShows`, and check again on the server when an order arrives: `ticketState` and `priced` in band-utils.ts run there too.",
        "The card fields are a demo and nothing is charged. Put your payment provider's hosted fields in their place, so card numbers never reach your code.",
      ],
    },
  ],
  whenToUse: ["People come to hear something and to find one date near them.", "Tickets and a few things to buy belong in one order."],
  whenNotToUse: ["A shop with many products: use [Storefront](/docs/template-storefront).", "A festival with a timetable: use [Conference](/docs/template-conference)."],
};

export default meta;
