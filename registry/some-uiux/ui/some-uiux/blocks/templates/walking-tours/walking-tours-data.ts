/** @registry part-of="template-walking-tours" */
/* Everything the page says, as data: the operator, the walks with every stop on every day, and a made-up list of departures. */
import { addDaysIso, daysBetween, quote } from "./walking-tours-utils";

/** What stands beside the road at a stop; it decides the drawing. */
export type StopKind = "village" | "inn" | "farm" | "chapel" | "mill" | "pines" | "wood" | "ford" | "bridge" | "lake" | "gap" | "top" | "beach" | "light";

export interface Stop {
  /** Kilometres from the morning's door. */
  km: number;
  /** Metres above the sea. */
  ele: number;
  kind: StopKind;
  name: string;
  note?: string;
  /** Minutes spent here. */
  rest?: number;
  /** A road comes this far, so the van can take somebody on. */
  van?: boolean;
}
export interface WalkDay {
  /** First the door you leave by, last the door you arrive at. */
  stops: Stop[];
  text: string;
  /** Where the bed is. */
  sleep: { name: string; text: string };
  /** The way the road goes, in degrees from north. */
  bearing: number;
  /** All the climbing of the day in metres, when the ground rolls between the stops. Default: the sum of the rises from stop to stop. */
  climb?: number;
  /** Away from the sea: this day's strip is drawn without the operator's shore. */
  inland?: boolean;
}
export interface Walk {
  id: string;
  name: string;
  line: string;
  days: WalkDay[];
  /** Per person, two to a room. */
  price: number;
  /** Extra for a room of one's own, for the whole walk. */
  ownRoom: number;
  /** Where and how the walk begins, as a sentence. */
  meet: string;
}
export interface Departure {
  id: string;
  walk: string;
  /** ISO day of the first morning. */
  start: string;
  places: number;
  booked: number;
  /** Rooms of one's own still to be had. */
  ownRooms: number;
  guide: string;
}
export interface Terms {
  /** Share of the price that holds a place. */
  deposit: number;
  /** The rest is due this many days before the start. */
  balanceDays: number;
  /** A departure is sure to go with this many walkers. */
  runsWith: number;
  /** If it has not got there this many days before the start, everybody is paid back. */
  decideDays: number;
  /** No more bookings from this many days before the start. */
  closesDays: number;
  /** What is kept when somebody cancels at least `days` before the start: the deposit, or a share of the price. Highest `days` first. */
  cancel: { days: number; keep: "deposit" | number }[];
}
export interface Operator {
  name: string;
  headline: string;
  intro: string;
  /** "The roads", "The walks": what the list is called. */
  listTitle: string;
  phone: string;
  phoneHref: string;
  email: string;
  /** Two letters, for the phone field: "GB". */
  country: string;
  timeZone: string;
  locale: string;
  currency: string;
  /** For the sunset. */
  place: { lat: number; lon: number };
  /** When the group leaves the door each morning. */
  setOff: string;
  walks: Walk[];
  /** The walk the page opens on. */
  first?: string;
  terms: Terms;
  /** The sea on one side of every strip. */
  shore?: "left" | "right";
  guides: { name: string; text: string }[];
  included: string[];
  notIncluded: string[];
  questions: { q: string; a: string }[];
  address: string;
}
export interface Booking {
  reference: string;
  walk: string;
  departure: string;
  start: string;
  people: number;
  ownRooms: number;
  name: string;
  email: string;
  phone: string;
  note?: string;
  total: number;
  deposit: number;
  paid: number;
  /** The day the rest is due, when there is a rest. */
  dueBy?: string;
}

const s = (km: number, ele: number, kind: StopKind, name: string, note?: string, more?: { rest?: number; van?: boolean }): Stop => ({ km, ele, kind, name, note, ...more });
const van = { van: true };
const lunch = (rest = 45) => ({ rest, van: true });

const GOOSE: Walk = {
  id: "goose",
  name: "The Goose Road",
  line: "Low lanes and river meadows. Geese did it in tar shoes; boots will do.",
  price: 465,
  ownRoom: 75,
  meet: "We meet at the pump in Pant Glas at 08:45. The 07:40 bus from the station gets there in time.",
  days: [
    {
      bearing: 82,
      climb: 150,
      text: "A morning to find out how your boots feel. The lane follows the Nant all day and crosses it four times, three of them dry.",
      stops: [
        s(0, 96, "village", "Pant Glas", "Bags go in the van here."),
        s(2.6, 104, "farm", "Maes y Gwyddau", "“Goose field”. The flocks were gathered here before they left."),
        s(4.9, 88, "ford", "Pwll Tar", "The geese were driven through soft tar, then sand. When it set, they had shoes.", { rest: 15 }),
        s(6.8, 140, "chapel", "Capel Soar", "Lunch on the wall, or inside if it rains. Mair has the key.", lunch()),
        s(9.1, 112, "wood", "Coed Derw", "Oak wood with bluebells until the middle of May."),
        s(11.2, 90, "inn", "Tafarn yr Afon", undefined, van),
      ],
      sleep: { name: "Tafarn yr Afon", text: "Five rooms over the bar. Supper at seven, and the river is loud, so sleep with the window shut or don’t mind it." },
    },
    {
      bearing: 96,
      climb: 290,
      text: "The one climb of the walk comes before lunch and is over in half an hour. After it the road runs along a ridge with England at the end.",
      stops: [
        s(0, 90, "inn", "Tafarn yr Afon"),
        s(3.1, 92, "bridge", "Pont y Felin", "There was a gate here once, and a toll on every head that went through."),
        s(4.4, 118, "mill", "Melin Fach", "Still grinds on Wednesdays. The flour goes in tonight’s bread.", { rest: 20, van: true }),
        s(6.9, 264, "top", "Cefn Hir", "Lunch with the whole valley you just walked laid out behind you.", { rest: 45 }),
        s(10.2, 210, "pines", "Three Pines Farm", "The story goes that pines by a gate meant grass and a bed for the night.", van),
        s(13.4, 128, "village", "Llanfair-y-coed", undefined, van),
      ],
      sleep: { name: "Glanrhyd", text: "Eirlys has run it since 1988. Two baths, both enormous." },
    },
    {
      bearing: 74,
      climb: 130,
      text: "Down through orchards to the market square, where the geese changed hands and you can sit down for good.",
      stops: [
        s(0, 128, "village", "Llanfair-y-coed"),
        s(2.8, 166, "farm", "Cae Gof", "“Smith’s field”. He made cues, the small iron shoes for cattle. There is one in the wall."),
        s(5.2, 104, "wood", "Perllan Isaf", "Perry pears. The press is open in October.", { rest: 20, van: true }),
        s(7.6, 82, "bridge", "Pont y Ffin", "“Border bridge”. Wales stops in the middle of it.", van),
        s(9.8, 78, "village", "Market Aston", "Lunch in the square, then the 15:12 train.", van),
      ],
      sleep: { name: "Home", text: "The train is twelve minutes on foot from the square. We book you a room for the night if you would rather stay." },
    },
  ],
};

const WOOL: Walk = {
  id: "wool",
  name: "The Wool Road",
  line: "Green tracks from one shearing barn to the next. Up most mornings, down most afternoons.",
  price: 690,
  ownRoom: 110,
  meet: "We meet outside the wool shop in Rhyd Wen at 08:45. There is a car park behind it, free for the week.",
  days: [
    {
      bearing: 160,
      climb: 420,
      text: "Out of town by the fulling mill and up on to the first common. Soft underfoot from the second gate on.",
      stops: [
        s(0, 142, "village", "Rhyd Wen", "Bags go in the van here."),
        s(2.2, 150, "mill", "Pandy", "Cloth was beaten here by hammers you could hear in the next valley."),
        s(5.8, 338, "top", "Esgair Wen", "First sight of the high ground. We stop to look at it.", { rest: 15 }),
        s(8.4, 286, "farm", "Hafod Uchaf", "Lunch in the shearing barn. Owen’s dogs will ask for yours.", lunch()),
        s(11.6, 246, "wood", "Coed y Garth", "Larch, and very dark in winter."),
        s(14.3, 176, "inn", "The Fleece", undefined, van),
      ],
      sleep: { name: "The Fleece, Nantmel Isaf", text: "Seven rooms, a drying room that works, and a landlord who walked this with a mule." },
    },
    {
      bearing: 188,
      climb: 610,
      text: "The longest climb of the walk, taken slowly on a track made for ponies with wool on both sides.",
      stops: [
        s(0, 176, "inn", "The Fleece"),
        s(3.6, 240, "ford", "Rhyd y Defaid", "Knee deep after rain. There is a footbridge that nobody admits to using.", van),
        s(6.4, 452, "gap", "Bwlch y Gwynt", "“The gap of the wind”. Hats in pockets.", { rest: 15 }),
        s(9.2, 388, "lake", "Llyn Du", "Lunch out of the wind behind the boathouse. A swim if you are like that.", { rest: 50 }),
        s(12.8, 262, "farm", "Blaen Cwm", "Tea, and a look at the sheep pens.", { rest: 20, van: true }),
        s(16.1, 208, "village", "Cwm Derw", undefined, van),
      ],
      sleep: { name: "Y Ffatri", text: "A small wool mill made into nine bedrooms. The looms are still downstairs." },
    },
    {
      bearing: 142,
      climb: 280,
      text: "An easy one after yesterday. Half of it is the bed of a railway that carried wool for eleven years and then stopped.",
      stops: [
        s(0, 208, "village", "Cwm Derw"),
        s(4.2, 226, "bridge", "Pont Goch", "Red brick, eleven arches, one owl.", van),
        s(6.6, 232, "village", "Aberbedw Fach", "Lunch at the station café, which kept the clock.", lunch(55)),
        s(9.9, 318, "pines", "Tair Pinwydden", "“Three pines”. Planted, they say, so that drovers could see from the hill which farm would have them.", van),
        s(13.2, 196, "inn", "The Ram", undefined, van),
      ],
      sleep: { name: "The Ram", text: "Low beams. The rooms at the back look straight up the hill you will climb tomorrow." },
    },
    {
      bearing: 124,
      climb: 440,
      text: "Over the last hill and down to the river, where the fleeces were washed, weighed and argued about.",
      stops: [
        s(0, 196, "inn", "The Ram"),
        s(3.8, 412, "top", "Moel Ddu", "On a clear day you can see where you started.", { rest: 20 }),
        s(7.1, 298, "chapel", "Capel y Mynydd", "Lunch in the porch. Services twice a year.", lunch(40)),
        s(11.4, 168, "wood", "Coed Cwm"),
        s(14.6, 112, "village", "Tre’r Afon", "Trains at 16:20 and 18:20. The tea shop shuts at five.", van),
      ],
      sleep: { name: "Home", text: "Two trains to choose from. If you left a car in Rhyd Wen, the van goes back there at half past four." },
    },
  ],
};

const CATTLE: Walk = {
  id: "cattle",
  name: "The Cattle Road",
  line: "The whole way over, from the hill farms to the first English market. Two long days in the middle.",
  price: 1090,
  ownRoom: 180,
  meet: "We meet in the yard of the Talbot at Pontgwartheg at 08:30, for tea first. The last train the evening before gets in at 20:51.",
  days: [
    {
      bearing: 68,
      climb: 480,
      text: "Out of the yard where the cattle were shod and straight up on to the common, the way they went.",
      stops: [
        s(0, 168, "village", "Pontgwartheg", "Bags go in the van here."),
        s(3.4, 296, "farm", "Cae Pedoli", "“Shoeing field”. Two iron shoes to a foot, since a cow’s foot is split."),
        s(6.8, 418, "top", "Esgair Hir", "The last roofs for a while.", { rest: 15 }),
        s(9.6, 362, "pines", "Three Pines", "Lunch. These are the ones on our sign.", lunch()),
        s(13.1, 330, "ford", "Rhyd-y-gwartheg", "“Cattle ford”. Stones in summer, sandals in April."),
        s(16.8, 228, "inn", "Tafarn y Porthmyn", undefined, van),
      ],
      sleep: { name: "Tafarn y Porthmyn", text: "“The Drovers’ Arms”. Six rooms, one long table, cawl on the first night." },
    },
    {
      bearing: 84,
      climb: 560,
      text: "A long, open day with nothing on it but sheep and weather. The road is wide because the herds came through several hundred at a time.",
      stops: [
        s(0, 228, "inn", "Tafarn y Porthmyn"),
        s(4.1, 386, "gap", "Bwlch Du", "Drovers sent their dogs home ahead of them. They came back over this gap on their own."),
        s(8.2, 442, "top", "Cefn Llwyd", "Coffee, sitting on the ruts.", { rest: 15 }),
        s(12.0, 356, "farm", "Hafod Las", "Lunch in the lee of the barn.", lunch()),
        s(16.4, 398, "lake", "Llyn y Gwaith", "They let the cattle drink here and waited for the slow ones.", { rest: 10, van: true }),
        s(20.6, 252, "village", "Abergarw", undefined, van),
      ],
      sleep: { name: "The Garw", text: "A fishing hotel with proper baths and a boot room that smells of every year since 1920." },
    },
    {
      bearing: 71,
      climb: 450,
      text: "The river for company until lunch, then up through oak to a farm that has taken people in since there were drovers to take.",
      stops: [
        s(0, 252, "village", "Abergarw"),
        s(5.2, 214, "bridge", "Pont ar Garw", "A toll bridge once. Drovers went a long way round to miss one.", van),
        s(8.8, 206, "chapel", "Capel Garw", "Lunch among some very good lettering.", lunch(40)),
        s(12.6, 344, "wood", "Coed y Porthmon", "The steepest hour of the walk."),
        s(15.3, 408, "top", "Pen y Bryn", undefined, { rest: 10 }),
        s(18.1, 312, "farm", "Fferm y Pinwydd", undefined, van),
      ],
      sleep: { name: "Fferm y Pinwydd", text: "Four rooms in the house, three in the stable. Lamb from the field you came in by." },
    },
    {
      bearing: 92,
      climb: 690,
      text: "The big one: over the watershed and down the other side. We start with the kettle at seven and nobody hurries.",
      stops: [
        s(0, 312, "farm", "Fferm y Pinwydd"),
        s(4.6, 508, "gap", "Bwlch y Ddau Gwm", "“The gap of two valleys”. Rain behind you runs to the Irish Sea, rain in front of you to the Severn."),
        s(8.9, 474, "lake", "Llynnoedd Bach", "Four small lakes, one of them sometimes dry.", { rest: 20 }),
        s(12.4, 392, "chapel", "Capel Pen y Cwm", "Lunch. Nobody lives within three miles of it, and it has a car park.", lunch()),
        s(17.2, 436, "top", "Cefn Cardis", undefined, { rest: 10 }),
        s(19.6, 340, "bridge", "Pont Newydd", "New in 1811.", van),
        s(23.4, 236, "village", "Tre’r Porth", undefined, van),
      ],
      sleep: { name: "The Black Bull", text: "Built with cattle money. We have the whole first floor, and dinner is late on purpose." },
    },
    {
      bearing: 78,
      climb: 360,
      text: "Half the length of yesterday and most of it downhill. There is time to sit in a churchyard.",
      stops: [
        s(0, 236, "village", "Tre’r Porth"),
        s(3.9, 358, "pines", "Pinwydd Bach", "Two pines now. There was a storm in 2014.", van),
        s(7.2, 288, "village", "Cwm Bugail", "Lunch at the shop, which has four chairs.", lunch(60)),
        s(11.0, 306, "wood", "Coed Ffin", "“Border wood”."),
        s(15.7, 164, "inn", "The Radnor", undefined, van),
      ],
      sleep: { name: "The Radnor", text: "Walled garden, eight rooms, and the last Welsh breakfast." },
    },
    {
      bearing: 88,
      climb: 420,
      text: "Over one more hill and into England by lunch, down the street that is so wide because it was full of bullocks.",
      stops: [
        s(0, 164, "inn", "The Radnor"),
        s(4.4, 372, "top", "Cefn Ffin", "“Border ridge”. A bank, a ditch, and a bench.", { rest: 20 }),
        s(8.1, 214, "farm", "Upper House", "Elevenses, if it is still eleven.", { rest: 20, van: true }),
        s(11.6, 142, "bridge", "Teme Bridge", undefined, van),
        s(13.9, 138, "village", "Kingsbeast", "The market square. We have a table from two until everybody is in. Trains hourly.", van),
      ],
      sleep: { name: "Home", text: "Lunch is on us. A drover, David Jones, opened a bank at Llandovery in 1799 with a black ox on its notes. Before that, people carried the money home." },
    },
  ],
};

const PONY: Walk = {
  id: "pony",
  name: "The Pony Road",
  line: "Five high days along the ridges the ponies ran. For people who like to arrive tired.",
  price: 940,
  ownRoom: 150,
  meet: "We meet at the bunkhouse in Blaenau Isaf at 08:30. If you come the night before, the beds are £24.",
  days: [
    {
      bearing: 14,
      climb: 780,
      text: "Straight on to the ridge, and then you stay on it.",
      stops: [
        s(0, 210, "village", "Blaenau Isaf", "Bags go in the van here."),
        s(4.8, 562, "top", "Esgair Goch", "The climb of the day, done by half past eleven.", { rest: 15 }),
        s(9.6, 498, "lake", "Llyn Merlod", "“Ponies’ lake”. Lunch, and probably ponies.", { rest: 40 }),
        s(14.7, 540, "gap", "Bwlch Merlod"),
        s(19.2, 268, "inn", "Tafarn y Mynydd", undefined, van),
      ],
      sleep: { name: "Tafarn y Mynydd", text: "Bunks and three doubles. The stove is lit from September to June." },
    },
    {
      bearing: 32,
      climb: 920,
      text: "The longest day we walk. There is one road across it, and the van will be standing on it.",
      stops: [
        s(0, 268, "inn", "Tafarn y Mynydd"),
        s(5.6, 604, "top", "Pen y Garreg", undefined, { rest: 10 }),
        s(10.4, 548, "gap", "Bwlch y Ffordd", "The one road. Lunch out of the back of the van.", lunch(40)),
        s(15.9, 642, "top", "Carn Uchaf", "The highest ground on any of our walks.", { rest: 15 }),
        s(20.2, 430, "ford", "Nant yr Eira"),
        s(24.3, 246, "village", "Llanwyddan", undefined, van),
      ],
      sleep: { name: "The Wynne", text: "Hot water, enough of it, and a cook who knows what day you have had." },
    },
    {
      bearing: 351,
      climb: 650,
      text: "A valley morning for the knees, then up by the peat road to a farm above the trees.",
      stops: [
        s(0, 246, "village", "Llanwyddan"),
        s(5.9, 198, "mill", "Melin Eira", "Coffee at the sawmill.", { rest: 20, van: true }),
        s(10.8, 224, "chapel", "Capel Eira", "Lunch.", lunch(40)),
        s(16.2, 486, "wood", "Coed Mawr"),
        s(20.1, 418, "farm", "Hafod y Merlod", undefined, van),
      ],
      sleep: { name: "Hafod y Merlod", text: "They still break ponies here. Rooms in the long barn, supper in the kitchen." },
    },
    {
      bearing: 22,
      climb: 840,
      text: "Two tops and a lake between them. If the cloud is down we go round, and nobody minds.",
      stops: [
        s(0, 418, "farm", "Hafod y Merlod"),
        s(4.4, 590, "top", "Foel Fach", undefined, { rest: 10 }),
        s(9.3, 452, "lake", "Llyn Cau Bach", "Lunch on the flat rocks.", { rest: 45, van: true }),
        s(13.8, 608, "top", "Foel Fawr", undefined, { rest: 10 }),
        s(18.6, 330, "pines", "Pinwydd y Bwlch", undefined, van),
        s(21.7, 236, "inn", "The Colt", undefined, van),
      ],
      sleep: { name: "The Colt", text: "The horse fair was in the back field. They have six rooms and one very long menu." },
    },
    {
      bearing: 40,
      climb: 380,
      text: "Down off the hill to the railway, with the ridge you walked all the way along the sky.",
      stops: [
        s(0, 236, "inn", "The Colt"),
        s(4.9, 402, "gap", "Bwlch Olaf", "“The last gap”.", { rest: 15 }),
        s(9.7, 250, "farm", "Tŷ Mawr", "Lunch at a table, with cloths.", lunch(60)),
        s(14.2, 176, "bridge", "Pont y Rheilffordd", undefined, van),
        s(16.8, 158, "village", "Caersalem", "Trains at 16:44 and 18:44.", van),
      ],
      sleep: { name: "Home", text: "There is a pub on the platform. We have missed trains there." },
    },
  ],
};

export const OPERATOR: Operator = {
  name: "Three Pines",
  headline: "The old droving roads, timed to your legs.",
  intro: "Four guided walks over the middle of Wales, with your bag in the van and a bed at the end of each strip. Say how you walk, and the hours move to where you would be.",
  listTitle: "Four roads",
  phone: "01555 700 183",
  phoneHref: "tel:+441555700183",
  email: "walk@threepines.example",
  country: "GB",
  timeZone: "Europe/London",
  locale: "en-GB",
  currency: "GBP",
  place: { lat: 52.2, lon: -3.6 },
  setOff: "09:00",
  walks: [GOOSE, WOOL, CATTLE, PONY],
  first: "cattle",
  terms: {
    deposit: 0.2,
    balanceDays: 56,
    runsWith: 4,
    decideDays: 42,
    closesDays: 3,
    cancel: [
      { days: 56, keep: "deposit" },
      { days: 28, keep: 0.5 },
      { days: 0, keep: 1 },
    ],
  },
  guides: [
    { name: "Nia Prosser", text: "Grew up on the farm at the third strip of the Cattle Road. Walks at the back, where the talking is." },
    { name: "Tobias Adeyemi", text: "Mountain leader, retired geography teacher. Will tell you what the rock is." },
    { name: "Gwil Rees", text: "Drives the van, books the beds and knows which dogs are all right." },
  ],
  included: ["Every bed, breakfast, packed lunch and supper", "Your bag carried from door to door, up to 15 kg", "A guide in front, and one behind when there are more than six of you", "The van, any day you want less of the road"],
  notIncluded: ["Trains to the start and from the end", "Drinks at supper", "Insurance, which you need"],
  questions: [
    { q: "How do you work out my hours?", a: "Your time over 10 flat kilometres, plus one kilometre for every 120 metres we climb, plus the stops on the strip. Wind, mud and good company are not in it, so leave yourself half an hour." },
    { q: "What if I turn out slower than the others?", a: "The strip is your day, not a race. One guide walks at the back, and the van waits at the stops with a road, so you can ride the end of any day." },
    { q: "I am coming on my own. Do I pay for a double?", a: "Only if you want a room of your own. Otherwise we put you with another walker of the same sex, and if nobody else books, you have the room to yourself and pay nothing extra." },
    { q: "Can I bring a dog?", a: "On the Goose Road, yes, one per departure and on a lead. On the others there are lambs, and two of the inns say no." },
    { q: "What happens if too few people book?", a: "Four walkers and we go. If there are fewer than four six weeks before the start we ring you, and you get everything back or a place on another date." },
  ],
  address: "The Old Smithy, Pontgwartheg",
};

const RUIVA: Walk = {
  id: "ruiva",
  name: "Ponta Ruiva",
  line: "Four days on the cliff path, lighthouse to lighthouse, with a swim at every lunch.",
  price: 780,
  ownRoom: 160,
  meet: "We meet at the bakery in Vila das Conchas at 07:15. It opens at six, for the boats and for us.",
  days: [
    {
      bearing: 12,
      climb: 260,
      text: "Sand for the first hour, which is as hard as any hill. After that the path is rock and firm.",
      stops: [
        s(0, 14, "village", "Vila das Conchas", "Bags go in the jeep here."),
        s(3.8, 6, "beach", "Praia do Junco", "Walk where it is wet."),
        s(7.4, 62, "light", "Farol Velho", "Out since 1978. Storks on the lamp.", { rest: 15, van: true }),
        s(10.6, 8, "beach", "Praia da Lapa", "Lunch and a swim. An hour and a half, no arguing.", { rest: 90, van: true }),
        s(15.2, 48, "village", "Porto da Lapa", undefined, van),
      ],
      sleep: { name: "Casa da Lapa", text: "Six rooms on the harbour. Dona Fátima cooks what came in." },
    },
    {
      bearing: 4,
      climb: 410,
      text: "The best of the cliffs. Keep to the inside of the path, and look where you stop, not while you walk.",
      stops: [
        s(0, 48, "village", "Porto da Lapa"),
        s(4.1, 96, "top", "Miradouro", "The red cliffs start here.", { rest: 10 }),
        s(7.9, 12, "ford", "Ribeira da Areia", "Shoes off at high tide."),
        s(9.2, 10, "beach", "Praia da Areia", "Lunch in the shade of the boat shed.", { rest: 100, van: true }),
        s(14.0, 104, "top", "Alto da Ruiva", undefined, { rest: 10 }),
        s(18.3, 72, "farm", "Monte Velho", undefined, van),
      ],
      sleep: { name: "Monte Velho", text: "A farm with cork oaks and a tank to swim in. Dinner outside unless it blows." },
    },
    {
      bearing: 24,
      climb: 180,
      inland: true,
      text: "Inland under the cork oaks, because the cliff has moved and the path has not caught up.",
      stops: [
        s(0, 72, "farm", "Monte Velho"),
        s(4.6, 118, "wood", "Sobral", "The number painted on a tree is the last digit of the year it was stripped."),
        s(8.3, 64, "mill", "Azenha", "Lunch at the water mill. Figs in September.", { rest: 75, van: true }),
        s(13.7, 22, "village", "Zambujal", undefined, van),
      ],
      sleep: { name: "Pensão Zambujal", text: "Blue doors, tiled floors, a roof to hang your things on." },
    },
    {
      bearing: 346,
      climb: 210,
      text: "One long beach, one last headland, and the light that still works.",
      stops: [
        s(0, 22, "village", "Zambujal"),
        s(3.2, 5, "beach", "Praia Grande", "Four kilometres without a turn."),
        s(7.6, 6, "ford", "Boca do Rio", "We wait for the tide if we have to, and there is a café to do it in.", { rest: 40, van: true }),
        s(11.9, 74, "light", "Ponta Ruiva", "The keeper lets us up at noon. Lunch at the foot of it.", { rest: 60, van: true }),
        s(14.1, 30, "village", "Vila da Ponta", "The coach to the city leaves at 17:30.", van),
      ],
      sleep: { name: "Home", text: "Or one more night. Say so by lunch and we will ring ahead." },
    },
  ],
};

const SAL: Walk = {
  id: "sal",
  name: "The Salt Pans",
  line: "Three flat days behind the dunes, with more birds than people.",
  price: 520,
  ownRoom: 95,
  meet: "We meet at the salt store in Salir das Dunas at 07:15. The first ferry is at 06:50.",
  days: [
    {
      bearing: 12,
      text: "Boardwalk and firm mud. Bring the binoculars, and somebody else’s if they are better.",
      stops: [
        s(0, 4, "village", "Salir das Dunas", "Bags go in the jeep here."),
        s(4.0, 3, "lake", "Marinha Velha", "Flamingos, if you keep your voice down."),
        s(7.2, 9, "mill", "Moinho de Maré", "A mill that ran on the tide. Lunch in its shadow.", { rest: 75, van: true }),
        s(11.4, 6, "village", "Fuzeira", undefined, van),
      ],
      sleep: { name: "Casa do Sal", text: "Five rooms and a cook who salts everything exactly right." },
    },
    {
      bearing: 26,
      text: "The island day: a boat out, the whole beach, a boat back.",
      stops: [
        s(0, 6, "village", "Fuzeira"),
        s(3.6, 3, "beach", "Ilha da Fuzeira", "A swim before it gets hot.", { rest: 45 }),
        s(8.8, 7, "light", "Farol da Barra", "Lunch at the keeper’s old kitchen.", { rest: 75, van: true }),
        s(12.6, 5, "village", "Olhos d’Água", undefined, van),
      ],
      sleep: { name: "Pensão da Ria", text: "Right on the water. You will hear the boats go out at four, and then sleep again." },
    },
    {
      bearing: 48,
      text: "Pines all morning, which means shade, and then the market, which means lunch.",
      stops: [
        s(0, 5, "village", "Olhos d’Água"),
        s(5.1, 28, "pines", "Pinhal da Ria", undefined, { rest: 15 }),
        s(9.6, 8, "village", "Tavares", "An early lunch in the market hall. Trains every hour.", van),
      ],
      sleep: { name: "Home", text: "The station is behind the market. Buy salt first." },
    },
  ],
};

/** A second operator: another country, the sea on one side of every strip, early starts and long lunches. */
export const COAST: Operator = {
  name: "Maré Baixa",
  headline: "Walk early, swim at lunch, arrive before the heat does.",
  intro: "Two walks on the south-west coast, eight people at most. We set off at half past seven. Say how you walk and see where you would be when the sun is highest.",
  listTitle: "Two walks",
  phone: "+351 555 014 226",
  phoneHref: "tel:+351555014226",
  email: "ola@marebaixa.example",
  country: "PT",
  timeZone: "Europe/Lisbon",
  locale: "en-GB",
  currency: "EUR",
  place: { lat: 37.6, lon: -8.7 },
  setOff: "07:30",
  shore: "left",
  walks: [RUIVA, SAL],
  first: "ruiva",
  terms: {
    deposit: 0.25,
    balanceDays: 30,
    runsWith: 3,
    decideDays: 21,
    closesDays: 5,
    cancel: [
      { days: 30, keep: "deposit" },
      { days: 14, keep: 0.5 },
      { days: 0, keep: 1 },
    ],
  },
  guides: [
    { name: "Inês Carriço", text: "Marine biologist until the funding stopped. Knows the tides without looking." },
    { name: "Duarte Lourenço", text: "Fished this coast for twenty years. Walks it slower, and stops for coffee." },
  ],
  included: ["Every bed, breakfast and dinner, and lunch on the beach", "Your bag carried by jeep", "One guide, eight walkers at most"],
  notIncluded: ["The coach from the city and back", "Wine, though it is cheap", "Insurance, which you need"],
  questions: [
    { q: "How hot does it get?", a: "In June and September about 26 degrees at three in the afternoon. We are usually in by then. In July and August we do not walk." },
    { q: "Do I have to swim?", a: "No. The lunch is just as long if you sit in the shade." },
    { q: "I am afraid of heights.", a: "The second day of Ponta Ruiva runs along cliffs. The path is wide, but it is there. The Salt Pans have nothing higher than a dune." },
  ],
  address: "Rua do Forno 8, Vila das Conchas",
};

/* ── The made-up departures ── */

/** A steady number from 0 to 1 for a text, so the demo fills the same places every time. */
function chance(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** The Saturday on or after a day. */
const saturday = (iso: string) => addDaysIso(iso, (6 - new Date(`${iso}T12:00:00Z`).getUTCDay() + 7) % 7);
const SEASON: Record<string, string[]> = {
  goose: ["03-27", "04-24", "05-08", "06-05", "09-04", "10-09"],
  wool: ["04-03", "05-01", "05-29", "06-26", "09-11", "10-16"],
  cattle: ["04-10", "05-15", "06-12", "08-28", "09-25", "10-23"],
  pony: ["05-22", "06-19", "07-10", "09-18"],
  ruiva: ["03-06", "04-10", "05-08", "06-05", "09-11", "10-09", "11-06"],
  sal: ["02-20", "03-20", "04-24", "10-02", "11-20"],
};

/** A year of departures from a day on: the soonest ones filling up, the far ones open. */
export function demoDepartures(o: Operator, today: string): Departure[] {
  const year = Number(today.slice(0, 4));
  const all = o.walks.flatMap((w) =>
    [year, year + 1].flatMap((y) =>
      (SEASON[w.id] ?? ["05-01", "09-01"]).map((md) => {
        const start = saturday(`${y}-${md}`);
        return { walk: w.id, start, id: `${w.id}-${start}` };
      }),
    ),
  );
  const seen = new Map<string, number>();
  return all
    .filter((d) => d.start > addDaysIso(today, o.terms.closesDays) && d.start < addDaysIso(today, 366))
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((d) => {
      const nth = seen.get(d.walk) ?? 0;
      seen.set(d.walk, nth + 1);
      const places = 8;
      const luck = chance(d.id);
      // Of each walk: the first almost gone, the second full, and the rest by luck. Past the day to decide only the ones that go are left.
      const decided = daysBetween(today, d.start) < o.terms.decideDays;
      const booked = nth === 0 ? places - 2 : nth === 1 ? places : Math.max(decided ? o.terms.runsWith : 0, Math.floor(luck * 6));
      return { ...d, places, booked, ownRooms: booked >= places ? 0 : nth === 0 ? 1 : 2 + Math.floor(luck * 2), guide: o.guides[Math.floor(luck * 10) % Math.min(2, o.guides.length)]?.name ?? "" };
    });
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
export const demoGetDepartures = async (o: Operator, today: string) => {
  await wait(500);
  return demoDepartures(o, today);
};
export const demoOnBook = async (o: Operator, b: Omit<Booking, "reference">): Promise<string> => {
  await wait(1100);
  const n = Math.floor(chance(`${b.departure}${b.name}${b.email}`) * 9000) + 1000;
  return `${o.name
    .split(" ")
    .map((x) => x[0])
    .join("")}-${n}`;
};
export const demoWait = () => wait(800);

/** A booking somebody made a while ago: two people on the first departure of a walk with places, the deposit paid. */
export function demoBooking(o: Operator, walkId: string, today: string): Booking {
  const w = o.walks.find((x) => x.id === walkId) ?? o.walks[0]!;
  const open = demoDepartures(o, today).filter((d) => d.walk === w.id && daysBetween(today, d.start) > o.terms.balanceDays);
  const d = open[0] ?? { id: "", start: addDaysIso(today, 90), places: 8, booked: 6, ownRooms: 1, walk: w.id, guide: "" };
  const { total, deposit } = quote(w, d, { people: 2, ownRooms: 0 }, o.terms, today);
  return {
    reference: "TP-4471",
    walk: w.id,
    departure: d.id,
    start: d.start,
    people: 2,
    ownRooms: 0,
    name: "Hanne Okafor",
    email: "hanne@post.example",
    phone: "+44 7700 900 412",
    total,
    deposit,
    paid: deposit,
    dueBy: addDaysIso(d.start, -o.terms.balanceDays),
  };
}

