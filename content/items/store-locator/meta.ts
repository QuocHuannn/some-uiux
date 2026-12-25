import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "store-locator",
  title: "Store Locator",
  description: "Find the nearest shop. Search by name, street or town, or press Near me, and the list sorts by distance next to a map that carries the same numbers. Each shop says whether it is open on its own clock and opens to its week, phone and directions. On a phone the list and the map take turns.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Find us pages for shops, pharmacies, workshops and libraries",
    "Choosing a pick-up point at checkout",
    "Which branch is open right now"
  ],
  examples: [
    {
      title: "Store Locator",
      controls: [],
      registry: [
        "store-locator"
      ]
    },
    {
      title: "Late-night pharmacy",
      controls: [
        "Location answer in this demo",
        "Location on Refused No signal"
      ],
      registry: [
        "store-locator"
      ]
    }
  ],
  registry: [
    "store-locator"
  ],
  props: [
    {
      title: "StoreLocator",
      rows: [
        {
          name: "stores",
          type: "StoreLocation[]",
          default: "required",
          description: "{ id, name, address, lat, lng, hours, holidays?, timeZone?, phone?, services?, note? }. Keep the array stable between renders."
        },
        {
          name: "timeZone / label",
          type: "string",
          default: "required",
          description: "Zone of shops that do not name their own; the name of the locator for screen readers."
        },
        {
          name: "geocode",
          type: "(query) => Promise<{ lat, lng, label? } | null>",
          description: "Lets the search take towns and postcodes. Null means there is no such place. Without it the search looks through the shops only."
        },
        {
          name: "locate",
          type: "() => Promise<{ lat, lng }>",
          default: "the browser",
          description: "What Near me asks. Reject with { code: 1 } when the person said no."
        },
        {
          name: "services",
          type: "string[]",
          default: "all the shops name",
          description: "Filters beside Open now."
        },
        {
          name: "directions",
          type: "(store) => string",
          default: "an OpenStreetMap route",
          description: "The Directions link."
        },
        {
          name: "onSelect / renderExtra",
          type: "(store) => void / (store) => ReactNode",
          description: "The picked shop; extra lines or a button in it, such as Collect here."
        },
        {
          name: "unit / locale / hourCycle",
          type: "\"km\" | \"mi\" / string / 12 | 24",
          default: "\"km\" / \"en-US\" / 24",
          description: "How distances and times read."
        },
        {
          name: "mapStyle / workerUrl / selectZoom",
          type: "as on MapView",
          default: "- / - / 13",
          description: "Your own tiles and the zoom when a shop is picked."
        },
        {
          name: "now / messages / className",
          type: "Date / Partial<StoreLocatorMessages> / string",
          description: "A fixed moment for a preview; every string."
        }
      ]
    },
    {
      title: "Helpers in store-locator-utils.ts",
      rows: [
        {
          name: "distanceKm / distanceText / matchesQuery",
          type: "functions",
          description: "Distance over the globe, the way people say it, and a search that ignores accents."
        }
      ]
    }
  ],
  handles: [
    "Asks for a location only when Near me is pressed. It stays in the page and is never put in a link.",
    "Location refused: says so, moves to the search field, and everything else keeps working. No signal gets its own answer.",
    "Shops keep their numbers in the list and on the map. Pick in either and the other follows, and the list scrolls inside itself only.",
    "The map frames every match as you type or filter, and your starting point with the nearest shop once there is one.",
    "Nothing left: names the reason and offers the way out, whether that is showing closed shops, clearing the filters or looking the text up as a town.",
    "A town that is also a street, such as Haarlem, finds the shops on that street and can still be looked up as a place.",
    "A slow answer to an old search is dropped.",
    "On a phone the map loads only when somebody opens it."
  ],
  states: [
    {
      state: "Locating, looking up",
      moves: "The button that was pressed shows a spinner and keeps its place",
      timing: "until answered"
    },
    {
      state: "Shop picked",
      moves: "The row opens, its number fills and the map flies there",
      timing: "900ms, a jump with reduced motion"
    },
    {
      state: "Nothing open, no match, not found",
      moves: "A line that says why, with one button",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "map-view",
      title: "Map View",
      note: "The map underneath, with its own tiles and theming."
    },
    {
      slug: "opening-hours",
      title: "Opening Hours",
      note: "The week and the open or closed line."
    },
    {
      slug: "address-input",
      title: "Address Input",
      note: "When the person types an address to deliver to."
    }
  ],
  notes: [
    {
      title: "Map tiles",
      paragraphs: [
        "The map comes from Map View with its default tiles, which are free and need no key but are meant for small sites. Bring your own style for a busy shop. The list works without the map."
      ]
    },
    {
      title: "Distances",
      paragraphs: [
        "Straight lines, not travel time. Say so if there is a river in between."
      ]
    }
  ],
  whenToUse: [
    "Two or more places people travel to.",
    "Opening hours that differ per place."
  ],
  whenNotToUse: [
    "One address: show [Opening Hours](/docs/opening-hours) and a link to directions.",
    "Hundreds of places in view: cluster them on a [Map View](/docs/map-view) of your own."
  ]
};

export default meta;
