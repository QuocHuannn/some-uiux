/** @registry part-of="template-forum" */
/* A made-up forum about a made-up moped. The mechanics are the ordinary ones of a two-stroke with points. */
import type { Forum, Post } from "./forum-utils";

/** The demo stands still at this moment. With your own forum the page reads the clock. */
export const DEMO_NOW = "2027-05-08T16:20:00Z";
/** Whose phone it is in the demo. */
export const DEMO_ME = "ines";
/** What the demo reader had already read. */
export const DEMO_SEEN: Record<string, string> = { "hot-new": "2027-05-07T18:30:00Z", colour: "2027-05-05T20:00:00Z" };

export const PILVI: Forum = {
  name: "Pilvi 50",
  about: "one Finnish moped, built in Rauma from 1971 to 1984",
  locale: "en-GB",
  timeZone: "Europe/Helsinki",
  parts: [
    { id: "plug", name: "Spark plug", the: "the spark plug" },
    { id: "condenser", name: "Condenser", the: "the condenser" },
    { id: "points", name: "Points", the: "the points" },
    { id: "coil", name: "Coil", the: "the coil" },
    { id: "carb", name: "Carburettor", the: "the carburettor" },
    { id: "air", name: "Air filter", the: "the air filter" },
    { id: "cap", name: "Fuel cap", the: "the fuel cap" },
    { id: "tap", name: "Fuel tap", the: "the fuel tap" },
    { id: "exhaust", name: "Exhaust", the: "the exhaust" },
    { id: "seals", name: "Crank seals", the: "the crank seals" },
    { id: "clutch", name: "Clutch", the: "the clutch" },
    { id: "chain", name: "Chain", the: "the chain" },
    { id: "front", name: "Front brake", the: "the front brake" },
    { id: "rear", name: "Rear brake", the: "the rear brake" },
    { id: "light", name: "Headlight", the: "the headlight" },
  ],
  people: [
    { id: "ines", name: "Inês Carvalho", place: "Braga", machine: "1979, red" },
    { id: "paavo", name: "Paavo Kettunen", place: "Rauma", machine: "Built them, 1976 to 1981" },
    { id: "mirek", name: "Mirek Dvorský", place: "Olomouc", machine: "1974, twice" },
    { id: "femi", name: "Femi Adewale", place: "Leeds", machine: "1982, mostly blue" },
    { id: "sunniva", name: "Sunniva Aas", place: "Bodø", machine: "1977, red" },
    { id: "harjit", name: "Harjit Sohal", place: "Coventry", machine: "1973 and a box of another" },
    { id: "clio", name: "Clio Baptiste", place: "Ghent", machine: "1980, green" },
    { id: "yuki", name: "Yuki Arai", place: "Nagano", machine: "1976, red" },
    { id: "nia", name: "Nia Protheroe", place: "Swansea", machine: "1978, her mother’s", mod: true },
    { id: "kev", name: "kickstart_kev", place: "Joined on Thursday" },
  ],
  words: [
    ["dies", "die", "died", "dying", "stops", "stalls", "cuts", "quits"],
    ["hot", "heat", "warm", "overheated"],
    ["petrol", "fuel", "gas"],
    ["leaks", "drips", "puddle", "floor"],
    ["slow", "slower", "sluggish", "power"],
    ["weak", "thin", "feeble"],
    ["light", "headlight", "lamp", "bulb"],
    ["noise", "noisy", "squeals", "squeaks", "squeaky", "whistle", "rattle"],
    ["hill", "uphill", "climb"],
    ["carburettor", "carburetor", "carb"],
    ["exhaust", "muffler", "silencer"],
    ["dim", "glows", "candle"],
  ],
  examples: ["dies when hot", "no spark", "slow uphill", "petrol on the floor", "squeals"],
  reasons: ["It could hurt someone", "It’s selling something", "It’s unkind", "It’s in the wrong thread"],
  askHint: "Three things get you an answer the same evening: what it does, when it does it, and what you have already tried.",
  machineHint: "Year, and anything that isn’t original",
  threads: [
    {
      id: "hot-new",
      title: "Dies when it’s hot, and I’ve already changed the condenser",
      guess: "carb",
      followers: ["ines", "femi"],
      posts: [
        { id: "hn1", by: "ines", at: "2027-05-06T19:12:00Z", body: "1979, starts first kick from cold. After about eight kilometres it dies as if somebody turned the key. Twenty minutes later it starts again and I get three kilometres.\n\nI’ve read the old threads, so the condenser is new, the points are clean and set to 0.4, and the plug is new too. It made no difference at all. The spark is there when it’s cold. I haven’t managed to check it at the side of the road." },
        { id: "hn2", by: "femi", at: "2027-05-06T20:40:00Z", body: "Before anything else, loosen the fuel cap when it dies and listen. If it breathes in, that’s your answer and it’s free.", thanks: ["ines"] },
        { id: "hn3", by: "ines", at: "2027-05-07T18:05:00Z", body: "No breath in. Rode with the cap loose today and it still died, at the same bakery.", quotes: [{ post: "hn2", text: "loosen the fuel cap when it dies and listen" }] },
        { id: "hn4", by: "mirek", at: "2027-05-08T07:31:00Z", body: "Same bakery is good news. It means heat, not dirt: dirt doesn’t keep appointments. Carry a spare plug, and when it dies put it in the rubber cap, hold it by the rubber against the cylinder and kick. Leave the old one in its hole, so no petrol comes out to meet the spark. If there’s a spark when it’s cold and none when it’s hot, it’s something electrical that gets warm.", thanks: ["femi"] },
      ],
    },
    {
      id: "smell",
      title: "The whole hallway smells of petrol",
      guess: "cap",
      posts: [
        { id: "sm1", by: "clio", at: "2027-05-07T09:20:00Z", body: "It lives in the hall because I have no shed. Nothing is wet and there’s no puddle, but the neighbours have started to mention it. Fuel tap is off. Is that just how they are?" },
        { id: "sm2", by: "harjit", at: "2027-05-07T11:02:00Z", body: "No, not with the tap off. Get it out of the house tonight, into a yard if you can: if you can smell petrol it’s in the air, and a hall has a light switch. Open the windows. Then wrap a strip of newspaper round the tap, and another round the bottom of the carburettor. Whichever is stained in the morning is the one.", thanks: ["clio", "nia"] },
        { id: "sm3", by: "kev", at: "2027-05-07T22:47:00Z", body: "easy way to find a fuel leak is a lighter. go round the joints slowly, small flame wont hurt it. done it loads", reports: [{ by: "harjit", why: "It could hurt someone" }, { by: "clio", why: "It could hurt someone" }] },
      ],
    },
    {
      id: "colour",
      title: "What red was the 1974, really?",
      talk: true,
      followers: ["ines"],
      posts: [
        { id: "co1", by: "mirek", at: "2027-05-02T15:10:00Z", body: "I have two of them and they’re two different reds. One is a tomato and one is a brick. The tin under both seats says the same number." },
        { id: "co2", by: "yuki", at: "2027-05-03T02:15:00Z", body: "Mine is a 1976 and under the tank badge, where no sun has been, it is much closer to your tomato." },
        { id: "co3", by: "paavo", at: "2027-05-05T17:44:00Z", body: "We bought the paint in drums and the last drum of the year was always a bit darker, because it had stood. If yours is a brick, it was built in November.", thanks: ["mirek", "yuki", "ines", "sunniva"] },
        { id: "co4", by: "mirek", at: "2027-05-06T06:20:00Z", body: "Frame number says 22 November. I’m leaving it exactly as it is." },
      ],
    },
    {
      id: "hot-condenser",
      title: "Runs for ten minutes, dies, starts again once it’s cold",
      answer: { post: "hc3", part: "condenser" },
      posts: [
        { id: "hc1", by: "sunniva", at: "2026-08-14T16:00:00Z", body: "Every time, ten minutes. It gets hot, coughs twice and stops. I sit on a wall for half an hour, it starts, and off we go for another ten. The plug looks fine." },
        { id: "hc2", by: "harjit", at: "2026-08-14T18:22:00Z", body: "Look at the points in the dark while somebody kicks it. A fat yellow spark across them when it’s warm means the condenser has given up." },
        { id: "hc3", by: "mirek", at: "2026-08-15T06:05:00Z", body: "Condenser. They work cold and leak when they get hot, and yours sits behind a flywheel next to the engine. Fit a new one outside, under the tank, where there’s air. The wire is long enough if you go round the frame.", thanks: ["sunniva", "femi", "clio", "yuki"] },
        { id: "hc4", by: "sunniva", at: "2026-08-19T19:41:00Z", body: "Fitted it under the tank. Forty kilometres yesterday, no wall." },
      ],
    },
    {
      id: "hot-hill",
      title: "Stops dead on the second hill, never on the first",
      answer: { post: "hh2", part: "condenser" },
      posts: [
        { id: "hh1", by: "yuki", at: "2026-09-21T10:30:00Z", body: "The road home has two hills. It climbs the first one well. On the second it dies in the same bend, and it’s very hot by then. If I wait, it climbs." },
        { id: "hh2", by: "paavo", at: "2026-09-21T16:12:00Z", body: "The engine is at its hottest at the top of the first hill, and the condenser is the part that minds. We changed them under guarantee every summer. Change it and leave everything else alone.", thanks: ["yuki", "ines"] },
        { id: "hh3", by: "yuki", at: "2026-10-03T09:55:00Z", body: "Changed it and left everything else alone. Both hills." },
      ],
    },
    {
      id: "hot-cap",
      title: "Dies after fifteen minutes, but only with a full tank",
      answer: { post: "ha3", part: "cap" },
      posts: [
        { id: "ha1", by: "femi", at: "2026-06-27T13:18:00Z", body: "I’d put money on heat, except that with a quarter of a tank it runs all afternoon. Fill it up and it dies before the ring road." },
        { id: "ha2", by: "clio", at: "2026-06-27T14:50:00Z", body: "Did you wash the tank, or change the cap?" },
        { id: "ha3", by: "mirek", at: "2026-06-27T17:33:00Z", body: "The hole in the fuel cap is blocked. No air in, so no fuel out, and the fuller the tank the less air there is to begin with. Take the cap apart and push a guitar string through it.", thanks: ["femi", "ines", "harjit"] },
        { id: "ha4", by: "femi", at: "2026-06-28T08:09:00Z", body: "It was paint. I’d painted it shut. Top E string, for the record." },
      ],
    },
    {
      id: "hot-coil",
      title: "Won’t start again at the petrol station",
      answer: { post: "hp4", part: "coil" },
      posts: [
        { id: "hp1", by: "clio", at: "2025-07-09T17:25:00Z", body: "Rides fine for an hour. I stop, fill it up, and while it’s hot it won’t start for as long as people are watching. At home, cold, it starts first kick." },
        { id: "hp2", by: "femi", at: "2025-07-09T19:00:00Z", body: "Fuel cap? It was mine." },
        { id: "hp3", by: "clio", at: "2025-07-10T16:48:00Z", body: "Cap is clear, I can blow through it. Condenser is from last year.", quotes: [{ post: "hp2", text: "Fuel cap? It was mine." }] },
        { id: "hp4", by: "harjit", at: "2025-07-10T20:14:00Z", body: "Then try the coil. When you ride, air goes past it. When you stop, the heat from the cylinder rises straight into it. At home, take it off, warm it with a hairdryer for five minutes in the kitchen, well away from the petrol, then put it back and see if you still get a spark.", thanks: ["clio", "sunniva"] },
        { id: "hp5", by: "clio", at: "2025-07-12T11:30:00Z", body: "Warm from the kitchen: no spark. Cold again: spark. New coil is in and I’ve been to three petrol stations to make sure." },
      ],
    },
    {
      id: "hot-seals",
      title: "Whistles, races, then gets so hot it stops",
      answer: { post: "hs2", part: "seals" },
      posts: [
        { id: "hs1", by: "harjit", at: "2025-09-02T18:06:00Z", body: "When I let go of the throttle it keeps racing for a few seconds. There’s a thin whistle from low down, and on Sunday it got hot enough to stop by itself." },
        { id: "hs2", by: "paavo", at: "2025-09-03T05:58:00Z", body: "It’s breathing where it shouldn’t. The rubber seals on the crank are forty years old and hard as buttons. Air without fuel gets in, the engine runs hot. Don’t ride it until they’re changed, or you’ll be asking about a piston.", thanks: ["harjit", "mirek"] },
        { id: "hs3", by: "harjit", at: "2025-09-20T15:15:00Z", body: "Hard as buttons is exactly right. Both changed. It idles like a sewing machine now." },
      ],
    },
    {
      id: "no-spark-years",
      title: "No spark after nine years in a barn",
      answer: { post: "ns2", part: "points" },
      posts: [
        { id: "ns1", by: "nia", at: "2026-03-28T14:00:00Z", body: "It was my mother’s and it hasn’t moved since 2017. Everything turns. There’s no spark at all, with two different plugs." },
        { id: "ns2", by: "mirek", at: "2026-03-28T16:31:00Z", body: "Nine years of damp grows a skin on the points, and you can’t see it. Fold a bit of clean card, soak it in contact cleaner, close the points on it and pull. Do that until the card comes out white, and let it dry before you kick.", thanks: ["nia", "clio", "femi"] },
        { id: "ns3", by: "nia", at: "2026-03-29T10:20:00Z", body: "Four pulls and there it was, blue and loud. I may have cried a bit in a barn." },
      ],
    },
    {
      id: "orange-spark",
      title: "The spark is orange, not blue",
      answer: { post: "os3", part: "coil" },
      posts: [
        { id: "os1", by: "yuki", at: "2025-11-11T08:45:00Z", body: "There is a spark, but it is thin and orange, and it only starts if I kick very hard. Points and condenser are new." },
        { id: "os2", by: "femi", at: "2025-11-11T12:10:00Z", body: "How old is the lead from the coil to the plug?" },
        { id: "os3", by: "mirek", at: "2025-11-11T17:02:00Z", body: "Cut a centimetre off the lead and screw the cap back on, that costs nothing. If it’s still orange it’s the coil, and if the points and condenser are new I’d bet on that already.", thanks: ["yuki"] },
        { id: "os4", by: "yuki", at: "2025-11-24T09:30:00Z", body: "Still orange with a shorter lead. New coil: blue, and my knee is grateful." },
      ],
    },
    {
      id: "one-cough",
      title: "Kick, one cough, nothing. Kick, one cough, nothing",
      answer: { post: "oc2", part: "plug" },
      posts: [
        { id: "oc1", by: "clio", at: "2026-11-02T17:40:00Z", body: "It used to start on the second kick. Now it coughs once and that’s all I get, and the plug comes out black and wet every time." },
        { id: "oc2", by: "harjit", at: "2026-11-02T18:15:00Z", body: "Once a plug has been wet and black a few times it’s finished, even if it sparks nicely in the open. Try a new one before you clean the old one a fifth time.", thanks: ["clio", "ines"] },
        { id: "oc3", by: "clio", at: "2026-11-03T17:22:00Z", body: "Second kick again. I’d cleaned the old one six times." },
      ],
    },
    {
      id: "bogs",
      title: "Coughs and goes slow the moment I open the throttle",
      answer: { post: "bo2", part: "carb" },
      posts: [
        { id: "bo1", by: "ines", at: "2026-04-18T10:05:00Z", body: "It idles happily. When I open the throttle it coughs, slows down, and only goes if I open it very, very slowly." },
        { id: "bo2", by: "femi", at: "2026-04-18T11:47:00Z", body: "Main jet. There’s something in it the size of a poppy seed. Fuel tap off, take it outside, then take the bowl off, unscrew the jet, look at the sky through it. Blow it out, don’t poke it with wire: the hole is the measurement.", thanks: ["ines", "yuki", "nia"] },
        { id: "bo3", by: "ines", at: "2026-04-18T15:36:00Z", body: "It was half a poppy seed. Thank you!" },
      ],
    },
    {
      id: "puddle",
      title: "A puddle under it every morning",
      answer: { post: "pu3", part: "carb" },
      posts: [
        { id: "pu1", by: "sunniva", at: "2026-05-23T07:15:00Z", body: "About an egg cup of petrol on the floor under the engine, every morning. During the day, nothing." },
        { id: "pu2", by: "nia", at: "2026-05-23T08:02:00Z", body: "First thing: turn the fuel tap off when you park, and keep it away from anything with a flame. A boiler counts." },
        { id: "pu3", by: "harjit", at: "2026-05-23T09:40:00Z", body: "The needle in the float bowl isn’t closing. There’s a grain of rust sitting on its seat. Clean both with a cotton bud, and put a filter in the line or it’ll be back by June.", thanks: ["sunniva", "clio"] },
        { id: "pu4", by: "sunniva", at: "2026-05-24T18:50:00Z", body: "Dry floor. The filter has already caught three grains." },
      ],
    },
    {
      id: "slow-winter",
      title: "Slower every month. Now it’s 31 downhill",
      answer: { post: "sw2", part: "exhaust" },
      posts: [
        { id: "sw1", by: "femi", at: "2026-02-08T13:22:00Z", body: "It used to do 45. No bang, no smoke, it’s just been getting slower since the autumn, and it’s quieter too." },
        { id: "sw2", by: "paavo", at: "2026-02-08T15:39:00Z", body: "Quieter is the clue. The exhaust is full of soot. Pull out the baffle and scrape it, and look into the port on the cylinder while you’re there: turn the piston down and use a wooden stick, never a screwdriver.", thanks: ["femi", "harjit"] },
        { id: "sw3", by: "femi", at: "2026-02-15T12:01:00Z", body: "I took out enough soot to draw a portrait with. 46." },
      ],
    },
    {
      id: "slow-hill",
      title: "No power uphill since I oiled the filter",
      answer: { post: "sh2", part: "air" },
      posts: [
        { id: "sh1", by: "nia", at: "2026-07-05T16:44:00Z", body: "I serviced it like the book says, and now it’s worse. Fine on the flat, no power at all uphill, and a lot of blue smoke." },
        { id: "sh2", by: "mirek", at: "2026-07-05T18:20:00Z", body: "How much oil is on the air filter? It wants to be damp, not dripping. Squeeze it out in kitchen paper until the paper stops changing colour.", thanks: ["nia", "sunniva"] },
        { id: "sh3", by: "nia", at: "2026-07-06T17:03:00Z", body: "It took nine sheets. She climbs again." },
      ],
    },
    {
      id: "half-tank",
      title: "Runs out with half a tank left",
      answer: { post: "ht2", part: "tap" },
      posts: [
        { id: "ht1", by: "yuki", at: "2026-08-30T06:12:00Z", body: "It stops as if it were empty. On reserve it runs again. But the tank is half full, I can see it." },
        { id: "ht2", by: "clio", at: "2026-08-30T08:45:00Z", body: "The tap has two pipes standing in the tank, a tall one and a short one, and the tall one is blocked. Drain it into a can, outside, unscrew the tap, and there’s a little sieve that will be brown.", thanks: ["yuki"] },
        { id: "ht3", by: "yuki", at: "2026-09-06T05:33:00Z", body: "Very brown. Clean now, and reserve is a reserve again." },
      ],
    },
    {
      id: "revs",
      title: "Revs up, doesn’t go anywhere",
      answer: { post: "re2", part: "clutch" },
      posts: [
        { id: "re1", by: "mirek", at: "2025-05-17T11:11:00Z", body: "My second one. The engine screams and the bicycles overtake me. In first gear it’s fine, in second it slips." },
        { id: "re2", by: "paavo", at: "2025-05-17T14:26:00Z", body: "The cable has no play, so the clutch is never quite closed. You want two millimetres of nothing at the lever before you feel anything. If it still slips after that, the plates are worn.", thanks: ["mirek"] },
        { id: "re3", by: "mirek", at: "2025-05-18T07:50:00Z", body: "Two millimetres of nothing. I’ll have that on a T-shirt." },
      ],
    },
    {
      id: "chain-off",
      title: "The chain jumps off when I brake hard",
      answer: { post: "ch2", part: "chain" },
      posts: [
        { id: "ch1", by: "harjit", at: "2025-08-04T17:09:00Z", body: "Third time this week. It’s tight when I leave and hanging when I get there." },
        { id: "ch2", by: "sunniva", at: "2025-08-04T19:55:00Z", body: "Leave it at home until it’s fixed: a chain that comes off can lock the wheel. Turn the wheel slowly, engine off, and feel the chain all the way round. If it’s tight in one place and loose in another, it’s stretched, and tightening it for the tight place leaves the rest hanging. New chain, and look at the teeth: if they lean like waves, new sprocket too.", thanks: ["harjit", "clio"] },
        { id: "ch3", by: "harjit", at: "2025-08-09T10:37:00Z", body: "Like waves. New chain, new sprocket, hasn’t moved." },
      ],
    },
    {
      id: "squeal",
      title: "Squeals like a pig when it rains",
      answer: { post: "sq3", part: "rear" },
      posts: [
        { id: "sq1", by: "clio", at: "2026-10-11T07:32:00Z", body: "The rear brake, only in the wet, and only at the traffic lights where everybody is." },
        { id: "sq2", by: "femi", at: "2026-10-11T08:20:00Z", body: "If you open the drum, don’t blow the dust out. Old shoes can have asbestos in them. Wipe it with a wet rag and tie the rag up in a bag.", thanks: ["clio", "nia", "harjit"] },
        { id: "sq3", by: "harjit", at: "2026-10-11T18:04:00Z", body: "And don’t file the old shoes to quieten them, for the same reason. Fit a new pair sold as asbestos-free, with the ends already bevelled: it’s the sharp front edge that grabs and sings. Then try the brake on an empty road before you need it.", quotes: [{ post: "sq2", text: "If you open the drum, don’t blow the dust out." }], thanks: ["clio"] },
        { id: "sq4", by: "clio", at: "2026-10-18T09:14:00Z", body: "New shoes, and it’s rained all week. Not a sound. I almost miss the attention." },
      ],
    },
    {
      id: "lever",
      title: "The front brake lever touches the handlebar",
      answer: { post: "le2", part: "front" },
      posts: [
        { id: "le1", by: "ines", at: "2026-06-13T12:28:00Z", body: "The adjuster is all the way out and I still have to pull it to the grip. It worked last week." },
        { id: "le2", by: "nia", at: "2026-06-13T12:51:00Z", body: "Please don’t ride it. Pull the rubber back at the lever and look at the cable: they go one strand at a time, right at the nipple. If you see whiskers it’s about to let go.", thanks: ["ines", "sunniva", "paavo"] },
        { id: "le3", by: "ines", at: "2026-06-13T14:07:00Z", body: "Whiskers. Two strands left out of nineteen. New cable, and thank you." },
      ],
    },
    {
      id: "candle",
      title: "The headlight glows like a candle",
      answer: { post: "ca2", part: "light" },
      posts: [
        { id: "ca1", by: "sunniva", at: "2025-10-19T15:45:00Z", body: "It’s dark at four here now and my light is a birthday cake. New bulb, same candle." },
        { id: "ca2", by: "clio", at: "2025-10-19T17:21:00Z", body: "Then it’s the way back. The current goes home through the lamp shell, and there’s rust or paint where the shell meets the bracket. Scrape it bright, both sides, and add a bit of wire from the bulb holder to the frame.", thanks: ["sunniva", "yuki"] },
        { id: "ca3", by: "sunniva", at: "2025-10-20T14:58:00Z", body: "I can see elk now. Before they could only see me." },
      ],
    },
  ],
};

/** Replies the demo receives while somebody reads the thread. */
export const DEMO_COMING: Record<string, { after: number; post: Post }[]> = {
  "hot-new": [
    { after: 9, post: { id: "hn5", by: "paavo", at: "2027-05-08T16:20:09Z", body: "From 1978 on we moved the coil under the tank, right above the cylinder, to save eleven centimetres of wire. It was not our best idea. Take it off, warm it with a hairdryer for five minutes indoors, away from the tank, and put it back. If the spark has gone, you’ve found it, and you haven’t had to ride to the bakery." } },
    { after: 24, post: { id: "hn6", by: "clio", at: "2027-05-08T16:20:24Z", body: "Mine was the coil as well, and that was also after a new condenser. Mount the new one on the front of the frame, there’s a hole there already." } },
  ],
};
