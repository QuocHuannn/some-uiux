/** @registry part-of="template-personal-site" */
import { SHORT_NOTES } from "./personal-site-notes";

/**
 * Text is written with a few marks: *emphasis*, **strong**, `code`, [words](address) and [^1] for a footnote. A block is a
 * paragraph unless it says otherwise.
 */
export type Block = string | { h: string } | { list: string[] } | { quote: string; by?: string } | { code: string; language?: string; filename?: string };

export type Kind = "piece" | "note" | "draft";
export interface Entry {
  slug: string;
  /** "2026-12-14". */
  day: string;
  kind: Kind;
  topics: string[];
  /** The first sentence. It is the title, and what stands in the introduction. */
  line: string;
  /** What comes after it. Leave it out and `getBody` is asked when somebody opens it. */
  body?: Block[];
  /** For the reading time, when the body is not here. */
  words?: number;
  /** Footnotes by number. */
  notes?: Record<number, string>;
  /** A draft: what it still needs. */
  missing?: string;
}

/** One way to introduce yourself: words of your own, and entries by their slug. */
export interface Telling {
  id: string;
  label: string;
  parts: (string | { open: string })[];
}

export interface Site {
  name: string;
  /** One line under the name, for search engines and the feed. */
  what: string;
  /** "https://…", without a slash at the end. */
  address: string;
  /** The address of the feed. */
  feed: string;
  email: string;
  locale: string;
  topics: { id: string; label: string }[];
  /** The first one is what a stranger sees. */
  tellings: Telling[];
  /** Newest first. */
  entries: Entry[];
  /** What a subscriber gets, and how often. Leave it out when there is no mail. */
  mail?: string;
  /** What happens to a letter. */
  letters: string;
  small: string;
}

const PIECES: Entry[] = [
  {
    slug: "timetable",
    day: "2026-11-23",
    kind: "piece",
    topics: ["timetables"],
    line: "I write the bus timetable for a town of 61,000 people.",
    body: [
      "Most of them have never thought about it, which is how I know when it’s going well. The ones who have thought about it have my phone number.",
      "There are 23 routes, 212 stops and 58 buses. There are 104 drivers, and every one of them needs a proper break, in a place with a kettle.[^1] Everything else on the page is me, trying to make those four numbers agree.",
      { h: "What I actually do all day" },
      "I look at yesterday. Each bus tells us where it was every ten seconds, so by nine o’clock I have a picture of the whole network drawn on top of what I’d promised. Where the two lines come apart, something happened: a wheelchair, a wedding, a delivery van outside the chemist’s.",
      "Once is a story. I leave stories alone. When it happens on eleven Tuesdays out of twelve it’s a fact, and then it’s mine.",
      "Then I move something. Usually two minutes, usually on one trip. You’d think that would be easy. But the bus that arrives two minutes later is also the bus that leaves for the hospital, and its driver is the driver who has to be back by one. Pull a thread at Quay Street and somebody’s lunch moves on the other side of town.",
      { h: "One trip, on one Tuesday" },
      "Take the 7:42 from Mill Road. I’ve been thinking about it for most of nine years.",
      "It leaves full of people who start at eight. At the chemist’s, four of them get off and a woman gets on with a shopping trolley, and she’s always there, and she always has to look for her pass. That’s 20 seconds. I love those 20 seconds. They’re the most dependable thing in my whole network.",
      "Then the lights at the bridge. If the bus gets there by 7:49:30 it goes straight over. If it gets there at 7:49:40 it stands for 95 seconds, and so does everybody behind it. So the entire trip, for 60 people, hangs on whether somebody at the chemist’s says “after you”.",
      "I tried leaving a minute earlier. The people who used to run for it stopped making it, and waited twelve minutes for the next one, and wrote to me. I tried leaving a minute later. We missed the lights every single day, but we missed them *calmly*. I tried asking the council to hold the green for ten seconds. They said it would take a study. That was in 2019, and I’m told the study is going well.",
      "What worked in the end was moving the stop. Twenty metres, to the far side of the crossing, so that the bus goes through the lights first and stops afterwards. It cost a pole, a sign and one very long evening in a church hall. The 7:42 has been on time for three years now, and nobody has ever mentioned it.",
      { quote: "I liked it better on the other side. There was a wall to lean on.", by: "the only letter we got about it" },
      "She’s right about the wall. I put in for a bench. That one’s on me.",
      { h: "Who gets the bad minute" },
      "Here’s the part of the job that doesn’t fit on the sheet. There’s never enough. There’s always one bus too few, or one driver, or one minute, so all day long I’m deciding who gets the bad one.",
      "Should 40 people on their way to work wait three minutes more, or should four people on their way to the clinic wait 30? The sums say the first is worse: 120 minutes against 120. No, wait. They say it’s exactly the same. I did that one with a pencil in my first year, and I sat looking at it until it got dark.",
      "Because it isn’t the same. Three minutes is a song. Thirty is a cold morning with a bad hip. So I stopped adding up minutes, and started to ask what each one is *for*. It’s slower. You have to go and stand at the stop. But you can’t find it in the data, because the people who gave up on the bus aren’t in the data. They’re at home.",
      { h: "What people think I do" },
      "They think I decide how fast the buses go. I don’t. The town decides that. I only decide how honest we are about it.",
      "I can print that it takes 19 minutes from the station to the college, because on a good day it does. Or I can print 23, because on most days it does.[^2] The bus is exactly as fast either way. But in the first case 40 people a day feel cheated, and in the second they get four minutes to buy a coffee. The timetable is the only part of the bus I can make faster by writing a bigger number.",
      { h: "Why I like it" },
      "My father drove one of these buses. When I was seven I asked him who told him when to go. He pointed at the sheet of paper clipped next to the wheel, and I thought: *somebody writes that*.",
      "It took me 24 years to become somebody. It’s still the best sheet of paper I know.",
    ],
    notes: {
      1: "The law sets the least a driver has to get. Our own agreement with them is kinder, and I’d plan by it even if it weren’t signed.",
      2: "Which days are “most days” is a whole argument of its own. I plan for nine days out of ten. The tenth is for fog, football and geese.",
    },
  },
  {
    slug: "four-minutes",
    day: "2026-09-07",
    kind: "piece",
    topics: ["timetables", "passengers"],
    line: "Once I made every bus four minutes late on purpose, and nobody complained.",
    body: [
      "It was the summer of 2024 and I had a theory I couldn’t prove at my desk. The theory was that people don’t mind waiting. They mind *not knowing*.",
      "So for two weeks in August we printed the timetable as usual, and quietly ran everything four minutes behind it. All of it, by exactly four minutes. At every stop we’d hung a small sign: “This summer we’re running four minutes late.”",
      "That was the entire experiment. My boss gave me the two weeks, and asked not to be told how it was going.",
      { h: "What happened" },
      "In a normal August fortnight we get about thirty letters about late buses. In those two weeks we got six. Two were from people who thought it was funny. One was from a man who’d started leaving home four minutes later and wanted to know if we could keep it.",
      "And one, my favourite, said:",
      { quote: "I have been using your buses for eleven years and this is the first time they have been on time.", by: "a letter, unsigned, in very neat capitals" },
      { h: "What I got wrong" },
      "I’d forgotten the station. A train doesn’t read signs. On the first Monday, 31 people stood on the platform and watched the 8:04 leave, and every one of them was right to be furious.[^1] We put the station buses back on time that same afternoon.",
      "So it isn’t true that nobody complained. It’s true of everybody who didn’t have a train to catch. I keep the sentence at the top because it’s the better opening, and this paragraph because it’s the better fact.",
      { h: "What I do differently now" },
      "I stopped hiding the bad news. If the 9 is seven minutes late every Tuesday because of the market, the timetable says so. It looks terrible. People love it.",
    ],
    notes: { 1: "I rang nine of them. Seven had missed something that mattered. It’s the most useful afternoon I’ve ever spent on the phone, and I hope I never have another." },
  },
  {
    slug: "map",
    day: "2026-06-29",
    kind: "piece",
    topics: ["maps"],
    line: "I think a map of a bus network should be allowed to lie.",
    body: [
      "Not about whether the bus goes there. About everything else.",
      "On our map the river is made of straight lines. The hill is gone. The distance between the library and the baths is the same as between the baths and the quarry, though one takes a minute and the other takes nine. A geographer once called it “a drawing of a town that hasn’t been built yet”. I’ve put that on the wall.",
      "The thing is, a map answers a question, and you have to know which one. A walker asks *where am I?* A passenger asks *which one do I get on, and where do I get off?* For the second question the bend in the river is noise, and noise at a bus stop, in the rain, with a child on your arm, is unkind.",
      { h: "The lies I allow myself" },
      { list: ["Every line is straight, or turns once.", "Stops are the same distance apart, however far you’d walk.", "The town centre is three times as big as it is, because that’s where people change.", "North is up, more or less, near the edges."] },
      { h: "The one I don’t" },
      "Two stops that are close enough to walk between have to *look* close. For years ours didn’t. On paper, Mill Road and the hospital were at opposite ends of the sheet, and people took two buses, 25 minutes, to get from one to the other.",
      "They’re 300 metres apart. There’s a footpath, with a hedge. Someone in every town knows a path like that, and it’s never on the map.",
      "Ours has a dotted line there now. It’s the only place where the map tells you not to take the bus, and it’s the part I’m proudest of.",
    ],
  },
  {
    slug: "night-bus",
    day: "2026-03-12",
    kind: "piece",
    topics: ["night", "home"],
    line: "My father drove the night bus, and I still can’t fall asleep on one.",
    body: [
      "He came to this town from Lagos by way of Plovdiv, where he’d studied engines and met my mother. The engines here were different. He drove what there was, and what there was, was nights.",
      "When my mother had the early shift at the bakery, there were two hours that nobody could cover. So I went along. I was six. I had the seat behind his, a blanket that smelled of the depot, and one rule: *don’t talk to the driver while the bus is moving.* It’s on a sign. He pointed at the sign.",
      "I was supposed to sleep. I never did. I knew that if I fell asleep, nobody would be watching the road with him.",
      "So I learnt the night bus the way other children learn a song. The long left at the brewery. The place where the lamps change from orange to white. The man with the cello case that never had a cello in it.[^1] The moment, at about twenty to one, when the last passenger got off and my father’s shoulders came down, and he said, without turning round, “Well, boss. Home?”",
      "He’s seventy-four now. When he takes the bus he sits behind the driver, and he’s asleep before the brewery.",
      "I sit next to him and watch the road.",
    ],
    notes: { 1: "Sandwiches. He was a baker, going the other way. He and my mother must have crossed at the depot hundreds of times. They worked it out at my wedding." },
  },
  {
    slug: "delete-a-stop",
    day: "2025-12-15",
    kind: "piece",
    topics: ["code", "timetables"],
    line: "The best line of code I ever wrote takes away a bus stop.",
    body: [
      "Here it is.",
      { code: "stops = [s for s in stops if worth_keeping(s, trips)]", language: "python" },
      "A stop costs time. Not much: the bus brakes, the doors open, the doors close. Call it 24 seconds. But everybody on board pays those 24 seconds, every time, and nobody ever sends you a bill for them.",
      "So I wrote down both sides.",
      {
        filename: "stops.py",
        language: "python",
        code: `STOP_SECONDS = 24
WALK_SPEED = 1.1  # metres a second, with shopping

def worth_keeping(stop, trips):
    """Does this stop save its own people more time than it costs the rest?"""
    if stop.nearest_other > 350:  # nobody should walk further than this
        return True
    saved = stop.boardings * stop.nearest_other / WALK_SPEED
    spent = sum(t.on_board for t in trips if t.calls_at(stop)) * STOP_SECONDS
    return saved > spent`,
      },
      "It said we could lose fourteen stops. Four of them were on the 3, which would get to the hospital a minute and a half sooner, and no one would have to walk more than 350 metres.",
      { h: "Then I went to look at them" },
      "One was outside a block of flats for people over seventy. In my code, they walked at 1.1 metres a second. I stood there for a morning with a stopwatch. It was 0.6, and there’s a kerb.",
      "One had four passengers a day. All four were the same woman.",
      "One was a mistake. The bus had never stopped there. Somebody had typed it in twice in 2009, and for sixteen years a stop that didn’t exist had been making the 3 look late.",
      "We took away six. The function has a new argument, and it’s the best line I ever wrote for a second reason: it made me go outside.",
      { code: "def worth_keeping(stop, trips, seen_by_a_person):", language: "python" },
    ],
  },
  {
    slug: "slack",
    day: "2025-05-06",
    kind: "piece",
    topics: ["timetables", "code"],
    line: "I plan the slack in the middle of the route, where nobody thanks you for it.",
    body: [
      "Every timetable has some air in it. Six minutes, say, on a route of an hour. The question is where to put it.",
      "The obvious place is the end. The bus comes in late, waits less, and leaves on time. Drivers like it, and the numbers look wonderful, because offices measure buses at the end of the line.",
      "Nobody lives at the end of the line, though. People live along it.",
      "You can see it with a toy. Twelve stops. At each one the bus loses up to three minutes, or wins one back, or neither. A bus may wait, but it may not leave early.",
      {
        filename: "slack.py",
        language: "python",
        code: `import random

def ride(slack, stops=12):
    late, seen = 0, 0
    for stop in range(stops):
        late += random.choice([-1, 0, 0, 1, 3])
        late = max(0, late - slack.get(stop, 0))
        seen += late
    return seen / stops

def average(slack, days=10_000):
    random.seed(9)
    return sum(ride(slack) for _ in range(days)) / days

print("at the end    ", round(average({11: 6}), 1))
print("in the middle ", round(average({3: 2, 7: 2, 11: 2}), 1))`,
      },
      { code: "at the end     4.0\nin the middle  2.6", language: "text" },
      "Same six minutes, same luck. At the average stop, people wait 2.6 minutes instead of 4.0. That’s a third less waiting for a change nobody will ever notice, except that they’ll have a slightly better feeling about buses and not know why.[^1]",
      "The price is that the bus sometimes stands still at Quay Street with its doors open, and somebody inside sighs. I’ve been that somebody. I looked at my watch, and I thought: *who planned this?*",
    ],
    notes: { 1: "I once tried to explain this at a party. After the third stop somebody turned the music up." },
  },
  {
    slug: "shouts",
    day: "2026-07-20",
    kind: "note",
    topics: ["passengers"],
    line: "I collect what people shout when they miss the bus.",
    body: [
      "Drivers bring them to me, and I write them down in a green notebook. A few from this year:",
      { list: ["“I can SEE you!”", "“Fine. FINE.”", "“I had it! Tell them I had it!”", "“Your mother would have waited.”", "“Goodbye, Brian.” (The driver’s name is not Brian.)", "Nothing at all. Only a very slow wave."] },
      "Send me yours. I don’t need to know where you were going.",
    ],
  },
  {
    slug: "average",
    day: "2026-02-03",
    kind: "note",
    topics: ["code", "timetables"],
    line: "I’ve stopped believing in the word “average”.",
    body: [
      "Five buses, minutes late: 3, 4, 4, 5 and 34. The average is ten. Not one of those buses was ten minutes late, and not one passenger waited ten minutes.",
      "Four were a bit late and one was a disaster. Those are two different problems, with two different people to ring. “Ten” rings nobody.",
      "So my reports have no averages any more. They have the usual one, which is 4, and the worst one, which is 34, with its name next to it.",
    ],
  },
  {
    slug: "loaf",
    day: "2025-10-21",
    kind: "note",
    topics: ["home"],
    line: "I’ve baked the same loaf every Sunday for nine years, and it still surprises me.",
    body: ["Same flour, same oven, same tin. Some weeks it’s a cushion and some weeks it’s a step.", "I used to think I’d get to the bottom of it. I know the temperature of the kitchen, I’ve got a chart. Now I think it’s good for a person like me to own one thing that arrives when it likes."],
  },
  {
    slug: "reservoir",
    day: "2026-08-31",
    kind: "note",
    topics: ["home"],
    line: "I swim in the reservoir until October, and I get there on the 16.",
    body: ["It’s 21 minutes, and I don’t look at my phone, because I know exactly where we are. On the way back I sit on a towel, so as not to be a letter to the depot.", "There’s a heron. I’m told it isn’t always the same heron. I don’t want to hear about it."],
  },
  {
    slug: "rain",
    day: "2026-12-06",
    kind: "draft",
    topics: ["passengers", "timetables"],
    line: "One day I’ll finish the piece about rain.",
    missing: "The numbers for last winter, and an ending that isn’t about my shoes.",
    body: [
      "What I have so far: when it rains, more people take the bus, and each of them takes longer to get on. Umbrella down, step, stamp, sorry, card, sorry. It ought to add up to a mess.",
      "But on the wettest days of 2025 the buses were *less* late than on the dry ones. I’ve checked it three ways. The cars stay at home? People wait closer to the door? The drivers are gentler?",
      "I had a lovely theory about this until I found out that one of the three rain gauges was under a tree.",
      "To be continued, when it stops.",
    ],
  },
  {
    slug: "departure-board",
    day: "2026-05-18",
    kind: "draft",
    topics: ["code", "maps"],
    line: "I’m building a departure board for my mother’s kitchen, and it’s going badly.",
    missing: "A case. My mother’s opinion. A way to say “leave now” that doesn’t sound like me.",
    body: [
      "It’s an old e-reader screen, a small computer and the live feed from the depot. It shows one number: how many minutes until she has to put on her shoes.",
      "That last part is the trouble. The bus is easy. The shoes are different every day.",
      { filename: "shoes.py", language: "python", code: `def minutes_until_shoes(bus_in, walk=7, shoes=2, weather="dry"):
    if weather == "ice":
        walk, shoes = 11, 4  # the boots
    return max(0, bus_in - walk - shoes)` },
      "Version three says “plenty of time” above ten minutes. She has asked me who’s calling it plenty.",
    ],
  },
];

export const RUMEN: Site = {
  name: "Rumen Adeyemi",
  what: "Rumen Adeyemi writes the bus timetable for a town of 61,000 people, and writes about it here.",
  address: "https://rumen.example",
  feed: "https://rumen.example/feed.xml",
  email: "rumen@rumen.example",
  locale: "en-GB",
  topics: [
    { id: "timetables", label: "Timetables" },
    { id: "passengers", label: "Passengers" },
    { id: "maps", label: "Maps" },
    { id: "code", label: "Code" },
    { id: "night", label: "Night" },
    { id: "home", label: "Home" },
  ],
  tellings: [
    {
      id: "anyone",
      label: "Somebody new",
      parts: ["I’m Rumen.", { open: "timetable" }, { open: "four-minutes" }, { open: "map" }, { open: "night-bus" }, { open: "shouts" }, { open: "rain" }],
    },
    {
      id: "colleague",
      label: "A colleague",
      parts: ["Rumen Adeyemi, 23 routes, nine years.", { open: "slack" }, { open: "delete-a-stop" }, { open: "average" }, { open: "four-minutes" }, "Ring me about any of it."],
    },
    {
      id: "friend",
      label: "An old friend",
      parts: ["Still here, still counting.", { open: "loaf" }, { open: "reservoir" }, { open: "departure-board" }, { open: "night-bus" }, "Come over. The 14 stops outside."],
    },
  ],
  entries: [...PIECES, ...SHORT_NOTES].sort((a, b) => b.day.localeCompare(a.day)),
  mail: "One mail for each longer piece, so about six a year. Notes don’t get a mail.",
  letters: "I read everything and answer most of it, usually on a Sunday while the bread is in.",
  small: "Rumen, his town and its buses are made up. The code runs, and the numbers under it are what it prints.",
};
